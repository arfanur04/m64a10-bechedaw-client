import { NextResponse } from "next/server";

/** Tells the login/register UI whether Google sign-in is configured, without extra public env vars. */
export async function GET() {
  return NextResponse.json({
    google: Boolean(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET),
  });
}
