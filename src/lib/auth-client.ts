import { createAuthClient } from "better-auth/react";
import { jwtClient, inferAdditionalFields } from "better-auth/client/plugins";
import type { Auth } from "@/lib/auth";

export const authClient = createAuthClient({
  plugins: [jwtClient(), inferAdditionalFields<Auth>()],
});

export const { signIn, signUp, signOut, useSession } = authClient;

/** sessionStorage flag: show the welcome toast once after the Google OAuth redirect. */
export const GOOGLE_WELCOME_KEY = "bechedaw:pending-welcome";
