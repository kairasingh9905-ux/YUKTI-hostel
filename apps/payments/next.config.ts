import type { NextConfig } from "next";
import { securityHeaders } from "../../packages/config/security-headers.mjs";

const allowedOrigins = ["localhost:3000"];
if (process.env.APP_HOST) {
  const normalizedHost = process.env.APP_HOST.trim()
    .replace(/^https?:\/\//i, "")
    .replace(/\/+$/, "");
  if (normalizedHost) allowedOrigins.push(normalizedHost);
}

const nextConfig: NextConfig = {
  assetPrefix: "/payments-static",
  transpilePackages: ["@yukti/db", "@yukti/ui"],
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
  experimental: {
    serverActions: {
      allowedOrigins
    }
  }
};

export default nextConfig;
