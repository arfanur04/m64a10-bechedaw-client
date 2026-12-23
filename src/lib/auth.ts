import { betterAuth } from "better-auth";
import { mongodbAdapter } from "@better-auth/mongo-adapter";
import { jwt } from "better-auth/plugins";
import { APIError, createAuthMiddleware } from "better-auth/api";
import { MongoClient } from "mongodb";

declare global {
  // Cache the MongoClient across dev hot-reloads / serverless invocations.
  var _bechedawMongoClient: MongoClient | undefined;
}

const client = globalThis._bechedawMongoClient ?? new MongoClient(process.env.MONGODB_URI!);
if (process.env.NODE_ENV !== "production") globalThis._bechedawMongoClient = client;

/**
 * Use the database named in MONGODB_URI when present (the API server connects
 * with the same URI), falling back to "m64a10-bechedaw". Both apps must share one DB:
 * the API looks users up by _id in its `users` collection.
 */
function databaseNameFromUri(uri: string | undefined): string {
  if (!uri) return "m64a10-bechedaw";
  const afterScheme = uri.slice(uri.indexOf("://") + 3);
  const slash = afterScheme.indexOf("/");
  if (slash === -1) return "m64a10-bechedaw";
  const name = afterScheme.slice(slash + 1).split("?")[0];
  return name || "m64a10-bechedaw";
}
const db = client.db(databaseNameFromUri(process.env.MONGODB_URI));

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
