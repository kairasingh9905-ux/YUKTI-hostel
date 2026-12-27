import type { NextConfig } from "next";
import { securityHeaders } from "../../packages/config/security-headers.mjs";

const studentUrl = process.env.STUDENT_URL ?? "http://localhost:3001";
const wardenUrl = process.env.WARDEN_URL ?? "http://localhost:3002";
const paymentsUrl = process.env.PAYMENTS_URL ?? "http://localhost:3003";

const nextConfig: NextConfig = {
  transpilePackages: ["@yukti/db", "@yukti/ui"],
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
  async rewrites() {
    return [
      { source: "/student", destination: `${studentUrl}/student` },
      { source: "/student/:path*", destination: `${studentUrl}/student/:path*` },
      {
        source: "/student-static/:path*",
        destination: `${studentUrl}/student-static/:path*`
      },
      { source: "/warden", destination: `${wardenUrl}/warden` },
      { source: "/warden/:path*", destination: `${wardenUrl}/warden/:path*` },
      {
        source: "/warden-static/:path*",
        destination: `${wardenUrl}/warden-static/:path*`
      },
      { source: "/payments", destination: `${paymentsUrl}/payments` },
      {
        source: "/payments/:path*",
        destination: `${paymentsUrl}/payments/:path*`
      },
      {
        source: "/payments-static/:path*",
        destination: `${paymentsUrl}/payments-static/:path*`
      }
    ];
  }
};

export default nextConfig;
