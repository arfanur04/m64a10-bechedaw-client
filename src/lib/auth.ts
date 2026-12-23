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
const db = client.db("bechedaw");

const hasGoogle = Boolean(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET);

export const auth = betterAuth({
  appName: "Bechedaw.com",
  baseURL: process.env.BETTER_AUTH_URL,
  secret: process.env.BETTER_AUTH_SECRET,
  trustedOrigins: [process.env.BETTER_AUTH_URL!, process.env.NEXT_PUBLIC_APP_URL!].filter(Boolean),
  database: mongodbAdapter(db, { client }),
  advanced: {
    database: {
      // Mongo ObjectId hex ids so the API server can look users up by _id.
      generateId: () => new ObjectId().toHexString(),
    },
  },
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
