import { NextResponse } from "next/server";
import { randomBytes } from "node:crypto";
import { STATE_COOKIE } from "@/lib/bnet";
import { bnetConfig, redirectUri, secureCookies } from "@/lib/bnet-server";

export const dynamic = "force-dynamic";

/** Step 1: send the browser to Battle.net's sign-in page. */
export function GET(request: Request) {
  const config = bnetConfig();
  if (!config) {
    return NextResponse.redirect(new URL("/track/?bnet=not-configured", request.url));
  }
  const state = randomBytes(16).toString("hex");
  const authorize = new URL("https://oauth.battle.net/authorize");
  authorize.search = new URLSearchParams({
    response_type: "code",
    client_id: config.clientId,
    scope: "wow.profile",
    state,
    redirect_uri: redirectUri(request.url),
  }).toString();

  const res = NextResponse.redirect(authorize);
  res.cookies.set(STATE_COOKIE, state, {
    httpOnly: true,
    sameSite: "lax",
    secure: secureCookies(request.url),
    path: "/",
    maxAge: 600,
  });
  return res;
}
