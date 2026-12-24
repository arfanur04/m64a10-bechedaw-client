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
function userIdFilter(userId: unknown) {
  const id = String(userId);
  return /^[0-9a-fA-F]{24}$/.test(id) ? { _id: new ObjectId(id) } : { _id: id as never };
}

async function mirrorPasswordHash(account: { userId?: unknown; password?: unknown }) {
  const password = typeof account.password === "string" ? account.password : null;
  if (!password || account.userId === undefined || account.userId === null) return;
  await db.collection("users").updateOne(userIdFilter(account.userId), { $set: { password } });
}

/**
 * Plain-text passwords captured at sign-up (demo requirement): stashed by the
 * before-hook (which sees the submitted password) and written to the user doc
 * as `passwordText` once the user exists, so the admin dashboard can show it.
 * The hashed credential on the account document stays canonical for login.
 * Google sign-ups have no password and never get this field.
 */
const pendingPlaintextPasswords = new Map<string, string>();

async function mirrorPlaintextPassword(user: { id?: unknown; email?: unknown }) {
  if (!user?.email) return;
  const email = String(user.email).toLowerCase();
  const plaintext = pendingPlaintextPasswords.get(email);
  if (!plaintext) return;
  pendingPlaintextPasswords.delete(email);
  if (user.id === undefined || user.id === null) return;
  await db.collection("users").updateOne(userIdFilter(user.id), { $set: { passwordText: plaintext } });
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
    user: {
      create: { after: async (user) => mirrorPlaintextPassword(user) },
    },
    account: {
      create: { after: async (account) => mirrorPasswordHash(account) },
      update: { after: async (account) => mirrorPasswordHash(account) },
    },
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
          if (typeof body?.email === "string") {
            pendingPlaintextPasswords.set(body.email.toLowerCase(), password);
          }
        }
      }
    }),
  },
});

export type Auth = typeof auth;
export type SessionUser = Auth["$Infer"]["Session"]["user"];
