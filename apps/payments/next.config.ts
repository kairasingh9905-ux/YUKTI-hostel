import type { NextConfig } from "next";
import { securityHeaders } from "../../packages/config/security-headers.mjs";

const allowedOrigins = ["localhost:3000"];
if (process.env.APP_HOST) {
  allowedOrigins.push(process.env.APP_HOST);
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
