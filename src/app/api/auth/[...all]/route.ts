import { auth, ensureConnected } from "@/lib/auth";
import { toNextJsHandler } from "better-auth/next-js";

// Two 15s connection attempts (see ensureConnected) must fit comfortably.
export const maxDuration = 60;

const handler = toNextJsHandler(auth.handler);

async function withDbConnection(req: Request, run: (req: Request) => Promise<Response>): Promise<Response> {
  try {
    await ensureConnected();
  } catch {
    return Response.json(
      { message: "Database temporarily unavailable. Please retry in a moment." },
      { status: 503 },
    );
  }
  return run(req);
}

export function GET(req: Request) {
  return withDbConnection(req, (r) => handler.GET(r));
}

export function POST(req: Request) {
  return withDbConnection(req, (r) => handler.POST(r));
}
