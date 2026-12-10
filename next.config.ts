import type { NextConfig } from "next";

/**
 * Two ways to build:
 * - default (`npm run dev` / `npm run build && npm start`): a Next.js server,
 *   which enables the Battle.net connector's API routes.
 * - `STATIC_EXPORT=1 npm run build`: the plain static site in `out/`, hostable
 *   anywhere. Server-only route files (`*.server.ts`) are left out and the
 *   tracker hides its Battle.net button.
 */
const staticExport = process.env.STATIC_EXPORT === "1";

const nextConfig: NextConfig = {
  ...(staticExport ? { output: "export" as const } : {}),
  pageExtensions: staticExport ? ["tsx", "ts"] : ["tsx", "ts", "server.ts"],
  env: { NEXT_PUBLIC_BNET_ENABLED: staticExport ? "0" : "1" },
  // folder/index.html output so the static export serves clean URLs anywhere
  trailingSlash: true,
};

export default nextConfig;
