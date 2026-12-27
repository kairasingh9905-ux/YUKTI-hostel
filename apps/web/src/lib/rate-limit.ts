import { createHash } from "node:crypto";
import { headers } from "next/headers";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";

export type RateLimitAction = "login" | "register" | "password_reset";

interface RateLimitRow {
  attempts: number;
  window_start: string;
  locked_until: string | null;
}

export async function getClientIp(): Promise<string> {
  const hdrs = await headers();
  const forwarded = hdrs.get("x-forwarded-for");
  if (forwarded) {
    return forwarded.split(",")[0]?.trim() || "unknown";
  }
  return hdrs.get("x-real-ip")?.trim() || "unknown";
}

function hashKey(action: RateLimitAction, rawKey: string): string {
  return createHash("sha256")
    .update(`${action}:${rawKey.toLowerCase().trim()}`)
    .digest("hex");
}

export async function checkRateLimit(
  action: RateLimitAction,
  rawKey: string,
  maxAttempts: number,
  windowMs: number
): Promise<{ allowed: boolean; retryAfterMinutes?: number }> {
  const admin = createSupabaseAdminClient();
  const keyHash = hashKey(action, rawKey);

  const { data } = await admin
    .from("rate_limits")
    .select("attempts, window_start, locked_until")
    .eq("action", action)
    .eq("key_hash", keyHash)
    .maybeSingle<RateLimitRow>();

  if (!data) {
    return { allowed: true };
  }

  const now = Date.now();
  if (data.locked_until) {
    const lockedUntilMs = new Date(data.locked_until).getTime();
    if (lockedUntilMs > now) {
      return {
        allowed: false,
        retryAfterMinutes: Math.max(1, Math.ceil((lockedUntilMs - now) / 60000))
      };
    }
  }

  const windowStartMs = new Date(data.window_start).getTime();
  if (now - windowStartMs > windowMs) {
    return { allowed: true };
  }

  if (data.attempts >= maxAttempts) {
    const remainingMs = Math.max(60000, windowStartMs + windowMs - now);
    return {
      allowed: false,
      retryAfterMinutes: Math.ceil(remainingMs / 60000)
    };
  }

  return { allowed: true };
}

export async function recordRateLimitAttempt(
  action: RateLimitAction,
  rawKey: string,
  maxAttempts: number,
  windowMs: number,
  lockMs: number
): Promise<void> {
  const admin = createSupabaseAdminClient();
  const keyHash = hashKey(action, rawKey);
  const now = Date.now();

  const { data } = await admin
    .from("rate_limits")
    .select("attempts, window_start, locked_until")
    .eq("action", action)
    .eq("key_hash", keyHash)
    .maybeSingle<RateLimitRow>();

  const expiredWindow =
    !data || now - new Date(data.window_start).getTime() > windowMs;
  const attempts = expiredWindow ? 1 : data.attempts + 1;
  const windowStart = expiredWindow
    ? new Date(now).toISOString()
    : data.window_start;
  const lockedUntil =
    attempts >= maxAttempts ? new Date(now + lockMs).toISOString() : null;

  await admin.from("rate_limits").upsert(
    {
      action,
      key_hash: keyHash,
      attempts,
      window_start: windowStart,
      locked_until: lockedUntil
    },
    { onConflict: "action,key_hash" }
  );
}

export async function clearRateLimit(
  action: RateLimitAction,
  rawKey: string
): Promise<void> {
  const admin = createSupabaseAdminClient();
  const keyHash = hashKey(action, rawKey);
  await admin
    .from("rate_limits")
    .delete()
    .eq("action", action)
    .eq("key_hash", keyHash);
}
