import { regionFromEnv, type BnetRegion } from "./bnet";

/**
 * Server-side Battle.net config. Credentials come from `.env.local`
 * (git-ignored) and never reach the browser.
 */
export interface BnetConfig {
  clientId: string;
  clientSecret: string;
  region: BnetRegion;
}

export function bnetConfig(): BnetConfig | null {
  const clientId = process.env.BNET_CLIENT_ID;
  const clientSecret = process.env.BNET_CLIENT_SECRET;
  if (!clientId || !clientSecret) return null;
  return { clientId, clientSecret, region: regionFromEnv(process.env.BNET_REGION) };
}

/** Must exactly match a Redirect URL registered on the Battle.net client. */
export function redirectUri(requestUrl: string): string {
  return process.env.BNET_REDIRECT_URI ?? new URL("/api/bnet/callback/", requestUrl).toString();
}

export const secureCookies = (requestUrl: string) => new URL(requestUrl).protocol === "https:";
