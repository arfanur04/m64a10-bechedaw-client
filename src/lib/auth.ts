import { betterAuth } from "better-auth";
import { mongodbAdapter } from "@better-auth/mongo-adapter";
import { jwt } from "better-auth/plugins";
import { APIError, createAuthMiddleware } from "better-auth/api";
import { MongoClient, type ClientSessionOptions, type CollectionOptions, type Db } from "mongodb";
import { attachDatabasePool } from "@vercel/functions";

declare global {
  // Cache the MongoClient across dev hot-reloads / serverless invocations,
  // in production too: one client (one small pool) per warm instance.
  var _bechedawMongoClient: MongoClient | undefined;
}

/**
 * Database name comes from MONGODB_DB (set in .env.local / .env.example);
 * the API server reads the same variable, so both apps share one DB — the
 * API looks users up by _id in its `users` collection.
 */
const DB_NAME = process.env.MONGODB_DB ?? "m64a10-bechedaw";

/**
 * Driver v7 failure mode behind "MongoTopologyClosedError: Topology is
 * closed" on Vercel: when the first connect fails, the driver closes the
 * topology but keeps it attached to the client, and auto-connect only
 * reconnects when topology is null — so every later operation on that warm
 * instance fails. The topology is internal (excluded from public types);
 * isDestroyed() is true once its state is CLOSED.
 */
function clientTopologyDestroyed(client: MongoClient): boolean {
  const topology = (client as unknown as { topology?: { isDestroyed?: () => boolean } }).topology;
  return topology?.isDestroyed?.() ?? false;
}

function createMongoClient(): MongoClient {
  const client = new MongoClient(process.env.MONGODB_URI!, {
    appName: "bechedaw-client",
    // Serverless sizing: each warm instance holds a tiny pool, released
    // quickly when idle (Vercel's MongoDB guidance suggests ~5s idle).
    maxPoolSize: 5,
    minPoolSize: 0,
    maxIdleTimeMS: 5000,
    serverSelectionTimeoutMS: 5000,
  });
  // Fluid compute: close idle connections before the instance suspends, so
  // a resumed instance never reuses stale sockets. No-op off Vercel.
  attachDatabasePool(client);
  // Connect explicitly at creation. A failed connect poisons this client's
  // topology, so discard it from the cache — the next getMongoClient()
  // builds a fresh one instead of reusing the closed client.
  void client.connect().catch((error: unknown) => {
    if (globalThis._bechedawMongoClient === client) globalThis._bechedawMongoClient = undefined;
    console.error("[auth] MongoDB connect failed; cached client discarded", error);
  });
  return client;
}

function getMongoClient(): MongoClient {
  const cached = globalThis._bechedawMongoClient;
  if (cached && !clientTopologyDestroyed(cached)) return cached;
  const client = createMongoClient();
  globalThis._bechedawMongoClient = client;
  return client;
}

// Start connecting at module load (the explicit connect lives in createMongoClient).
getMongoClient();

/**
 * Thin facades handed to the adapter: resolve the current cached client on
 * every call, so a discarded/replaced client is picked up immediately by
 * the already-constructed adapter. The adapter only calls db.collection(),
 * plus client.startSession() / client.db("admin") for transactions.
 */
const db = {
  collection: (name: string, options?: CollectionOptions) => getMongoClient().db(DB_NAME).collection(name, options),
} as unknown as Db;

const client = {
  db: (name?: string) => getMongoClient().db(name),
  startSession: (options?: ClientSessionOptions) => getMongoClient().startSession(options),
} as unknown as MongoClient;

const hasGoogle = Boolean(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET);

export const auth = betterAuth({
  appName: "Bechedaw.com",
  baseURL: process.env.BETTER_AUTH_URL,
  secret: process.env.BETTER_AUTH_SECRET,
  trustedOrigins: [process.env.BETTER_AUTH_URL!, process.env.NEXT_PUBLIC_APP_URL!].filter(Boolean),
  database: mongodbAdapter(db, { client }),
  // No custom generateId: the adapter's default generates real ObjectIds,
  // which is what the API server's Mongoose user lookups expect. (A custom
  // string id generator makes the adapter store _id as a string instead.)
  emailAndPassword: {
    enabled: true,
    minPasswordLength: 6,
    maxPasswordLength: 128,
    requireEmailVerification: false,
  },
  socialProviders: hasGoogle
    ? {
        google: {
          clientId: process.env.GOOGLE_CLIENT_ID!,
          clientSecret: process.env.GOOGLE_CLIENT_SECRET!,
        },
      }
    : undefined,
  user: {
    modelName: "users",
    additionalFields: {
      role: {
        type: ["admin", "user", "seller"],
        required: false,
        defaultValue: "user",
        input: false,
      },
      sellerStatus: {
        type: ["none", "pending", "approved", "rejected"],
        required: false,
        defaultValue: "none",
        input: false,
      },
      isBanned: { type: "boolean", required: false, defaultValue: false, input: false },
    },
  },
  session: {
    expiresIn: 60 * 60 * 24 * 7,
    updateAge: 60 * 60 * 24,
  },
  plugins: [jwt()],
  hooks: {
    before: createAuthMiddleware(async (ctx) => {
      if (ctx.path === "/sign-up/email") {
        const body = ctx.body as { email?: unknown; password?: unknown } | undefined;
        const password = body?.password;
        if (typeof password === "string") {
          if (password.length < 6 || !/[A-Z]/.test(password) || !/[a-z]/.test(password)) {
            throw new APIError("BAD_REQUEST", {
              message: "Password must be 6+ characters with an uppercase and a lowercase letter",
            });
          }
        }
      }
    }),
  },
});

export type Auth = typeof auth;
export type SessionUser = Auth["$Infer"]["Session"]["user"];
