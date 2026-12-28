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
  var _bechedawMongoClientPromise: Promise<MongoClient> | undefined;
  var _bechedawAuthPromise: Promise<Auth> | undefined;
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
    // 15s (not the driver default 30s, and not 5s which cold Atlas
    // primary discovery can exceed): two attempts fit in maxDuration=60.
    serverSelectionTimeoutMS: 15000,
  });
  // Fluid compute: close idle connections before the instance suspends, so
  // a resumed instance never reuses stale sockets. No-op off Vercel.
  attachDatabasePool(client);
  return client;
}

function discardCachedClient(client: MongoClient): void {
  if (globalThis._bechedawMongoClient === client) {
    globalThis._bechedawMongoClient = undefined;
    globalThis._bechedawMongoClientPromise = undefined;
  }
}

/** Start (or reuse) the explicit connect for `client`, caching its promise. */
function startConnect(client: MongoClient): Promise<MongoClient> {
  const promise = client.connect().catch((error: unknown) => {
    // A failed connect poisons this client's topology; discard it so the
    // next caller builds a fresh client instead of reusing it.
    discardCachedClient(client);
    console.error("[auth] MongoDB connect failed; cached client discarded", error);
    throw error;
  });
  // Mark handled in case nobody awaits before rejection; awaiters of the
  // returned promise still observe the failure.
  void promise.catch(() => undefined);
  globalThis._bechedawMongoClientPromise = promise;
  return promise;
}

function getMongoClient(): MongoClient {
  const cached = globalThis._bechedawMongoClient;
  if (cached && !clientTopologyDestroyed(cached)) return cached;
  const client = createMongoClient();
  globalThis._bechedawMongoClient = client;
  startConnect(client);
  return client;
}

/**
 * No database work at module load: constructing the adapter (inside
 * betterAuth()) synchronously captures db.collection() handles and fires
 * index creation, so it must only happen after a successful connect —
 * see getAuth() below. Entry points await getAuth(), never this module's
 * mere import.
 */

/**
 * Await a successful connection before any auth DB operation. Retries once
 * with a fresh client if connecting fails (a failed attempt can poison the
 * first client's topology); throws if the second attempt also fails.
 */
export async function ensureConnected(): Promise<void> {
  for (let attempt = 1; attempt <= 2; attempt++) {
    const client = getMongoClient();
    try {
      await (globalThis._bechedawMongoClientPromise ?? startConnect(client));
      return;
    } catch (error) {
      discardCachedClient(client);
      if (attempt === 2) throw error;
    }
  }
}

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

function buildAuth() {
  return betterAuth({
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
      // Collected on the register form; same `phone` field the API profile uses.
      phone: { type: "string", required: false, input: true },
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
}

export type Auth = ReturnType<typeof buildAuth>;
export type SessionUser = Auth["$Infer"]["Session"]["user"];

/**
 * Lazily construct the auth instance: connect to MongoDB first (with the
 * one-retry logic in ensureConnected), only then call betterAuth() — whose
 * adapter creation synchronously captures collection handles and fires
 * index creation. Constructing it at import time bound those to a possibly
 * dead client (MongoTopologyClosedError, not retried by the adapter).
 * The in-flight promise is cached; on failure it is cleared so the next
 * call retries from scratch.
 */
export function getAuth(): Promise<Auth> {
  if (!globalThis._bechedawAuthPromise) {
    const promise = (async () => {
      await ensureConnected();
      return buildAuth();
    })();
    globalThis._bechedawAuthPromise = promise;
    void promise.catch(() => {
      if (globalThis._bechedawAuthPromise === promise) globalThis._bechedawAuthPromise = undefined;
    });
  }
  return globalThis._bechedawAuthPromise;
}
