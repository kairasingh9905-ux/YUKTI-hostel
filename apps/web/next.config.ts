import type { NextConfig } from "next";
import { securityHeaders } from "../../packages/config/security-headers.mjs";

function normalizeZoneUrl(
  name: "STUDENT_URL" | "WARDEN_URL" | "PAYMENTS_URL",
  fallback: string
): string {
  const raw = process.env[name]?.trim();
  if (!raw) {
    if (process.env.VERCEL === "1") {
      throw new Error(
        `Missing required Vercel environment variable ${name}. ` +
          `Set it to your deployed zone URL (e.g. https://yukti-student.vercel.app) ` +
          `to avoid 404 DNS_HOSTNAME_RESOLVED_PRIVATE.`
      );
    }
    return fallback;
  }

  const withProtocol = /^https?:\/\//i.test(raw) ? raw : `https://${raw}`;
  const cleaned = withProtocol.replace(/\/+$/, "");

  if (
    process.env.VERCEL === "1" &&
    /\/\/(localhost|127\.0\.0\.1|\:\:1)(:\d+)?(\/|$)/i.test(cleaned)
  ) {
    throw new Error(
      `${name} (${cleaned}) points to localhost, which fails on Vercel with ` +
        `404 DNS_HOSTNAME_RESOLVED_PRIVATE. Use the deployed *.vercel.app URL instead.`
    );
  }

  return cleaned;
}

const studentUrl = normalizeZoneUrl("STUDENT_URL", "http://localhost:3001");
const wardenUrl = normalizeZoneUrl("WARDEN_URL", "http://localhost:3002");
const paymentsUrl = normalizeZoneUrl("PAYMENTS_URL", "http://localhost:3003");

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
