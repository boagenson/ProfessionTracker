import { NextResponse, type NextRequest } from "next/server";
import { SESSION_COOKIE, STATE_COOKIE } from "@/lib/bnet";
import { bnetConfig, redirectUri, secureCookies } from "@/lib/bnet-server";

export const dynamic = "force-dynamic";

/**
 * Step 2: Battle.net sends the browser back here with a one-time code. Swap it
 * for an access token and keep that token in an httpOnly cookie — page
 * scripts can't read it, and nothing is stored on the server.
 */
export async function GET(request: NextRequest) {
  const back = (status: string) =>
    NextResponse.redirect(new URL(`/track/?bnet=${status}`, request.url));

  const config = bnetConfig();
  if (!config) return back("not-configured");

  const url = new URL(request.url);
  const code = url.searchParams.get("code");
  const state = url.searchParams.get("state");
  const expected = request.cookies.get(STATE_COOKIE)?.value;
  if (url.searchParams.get("error")) return back("denied");
  if (!code || !state || !expected || state !== expected) return back("error");

  const tokenRes = await fetch("https://oauth.battle.net/token", {
    method: "POST",
    headers: {
      Authorization:
        "Basic " + Buffer.from(`${config.clientId}:${config.clientSecret}`).toString("base64"),
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: new URLSearchParams({
      grant_type: "authorization_code",
      code,
      redirect_uri: redirectUri(request.url),
    }),
    cache: "no-store",
  });
  if (!tokenRes.ok) return back("error");
  const token = (await tokenRes.json()) as { access_token?: string; expires_in?: number };
  if (!token.access_token) return back("error");

  const res = back("connected");
  res.cookies.delete(STATE_COOKIE);
  res.cookies.set(SESSION_COOKIE, token.access_token, {
    httpOnly: true,
    sameSite: "lax",
    secure: secureCookies(request.url),
    path: "/",
    maxAge: Math.max(60, (token.expires_in ?? 3600) - 60),
  });
  return res;
}
