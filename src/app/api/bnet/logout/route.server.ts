import { NextResponse } from "next/server";
import { SESSION_COOKIE } from "@/lib/bnet";

export const dynamic = "force-dynamic";

/** Forget the Battle.net session (the tracked characters stay in the browser). */
export function POST() {
  const res = NextResponse.json({ ok: true });
  res.cookies.delete(SESSION_COOKIE);
  return res;
}
