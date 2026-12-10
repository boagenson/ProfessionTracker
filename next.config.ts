import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: "export",
  // folder/index.html output so the static export serves clean URLs anywhere
  trailingSlash: true,
};

export default nextConfig;
