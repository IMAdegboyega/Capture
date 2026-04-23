import { NextRequest, NextResponse } from "next/server";

// Google redirects here (matches GOOGLE_REDIRECT_URI in the backend .env).
// Next.js 16 reserves /api/* for route handlers, so we can't serve a page
// directly at this path — we redirect to /auth/callback/google which does.
export function GET(request: NextRequest) {
  const url = request.nextUrl.clone();
  url.pathname = "/auth/callback/google";
  return NextResponse.redirect(url);
}
