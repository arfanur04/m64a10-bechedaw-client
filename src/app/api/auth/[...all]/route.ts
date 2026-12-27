import { getAuth } from "@/lib/auth";
import { toNextJsHandler } from "better-auth/next-js";

// Two 15s connection attempts (see ensureConnected in lib/auth) must fit.
export const maxDuration = 60;

async function handle(req: Request, method: "GET" | "POST"): Promise<Response> {
  try {
    // Lazy: connects to MongoDB first, only then constructs the auth
    // instance (whose adapter fires index creation at construction).
    const auth = await getAuth();
    const handler = toNextJsHandler(auth.handler);
    return method === "GET" ? handler.GET(req) : handler.POST(req);
  } catch {
    return Response.json(
      { message: "Database temporarily unavailable. Please retry in a moment." },
      { status: 503 },
    );
  }
}

export function GET(req: Request) {
  return handle(req, "GET");
}

export function POST(req: Request) {
  return handle(req, "POST");
}
