import { betterAuth } from "better-auth";
import { mongodbAdapter } from "@better-auth/mongo-adapter";
import { jwt } from "better-auth/plugins";
import { APIError, createAuthMiddleware } from "better-auth/api";
import { MongoClient, ObjectId } from "mongodb";

declare global {
  // Cache the MongoClient across dev hot-reloads / serverless invocations.
  var _bechedawMongoClient: MongoClient | undefined;
}

const client = globalThis._bechedawMongoClient ?? new MongoClient(process.env.MONGODB_URI!);
if (process.env.NODE_ENV !== "production") globalThis._bechedawMongoClient = client;

/**
 * Database name comes from MONGODB_DB (set in .env.local / .env.example);
 * the API server reads the same variable, so both apps share one DB — the
 * API looks users up by _id in its `users` collection.
 */
const db = client.db(process.env.MONGODB_DB ?? "m64a10-bechedaw");

/**
 * Better Auth stores credentials (hashed, never plaintext) on the `account`
 * document. Mirror that hash onto the `users` document as `password` so it is
 * visible alongside the profile in MongoDB Atlas. The account stays the
 * canonical credential; the API server ignores the extra field (not in its
 * schema), so it is never exposed over the API.
 */
async function mirrorPasswordHash(account: { userId?: unknown; password?: unknown }) {
  const password = typeof account.password === "string" ? account.password : null;
  if (!password || account.userId === undefined || account.userId === null) return;
  const userId = String(account.userId);
  const filter = /^[0-9a-fA-F]{24}$/.test(userId)
    ? { _id: new ObjectId(userId) }
    : { _id: userId as never };
  await db.collection("users").updateOne(filter, { $set: { password } });
}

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
  databaseHooks: {
    account: {
      create: { after: async (account) => mirrorPasswordHash(account) },
      update: { after: async (account) => mirrorPasswordHash(account) },
    },
  },
  plugins: [jwt()],
  hooks: {
    before: createAuthMiddleware(async (ctx) => {
      if (ctx.path === "/sign-up/email") {
        const password = (ctx.body as { password?: unknown } | undefined)?.password;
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
