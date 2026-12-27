"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import {
  forgotPasswordSchema,
  loginSchema,
  redirectPathForProfile,
  registerSchema,
  resetPasswordSchema,
  type ProfileAccess
} from "@yukti/db";
import {
  checkRateLimit,
  clearRateLimit,
  getClientIp,
  recordRateLimitAttempt
} from "@/lib/rate-limit";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export interface AuthActionState {
  error?: string;
  success?: string;
  redirectTo?: string;
  fieldErrors?: Record<string, string>;
}

const GENERIC_LOGIN_ERROR =
  "Invalid credentials. Please check your details and try again.";

async function getAppOrigin(): Promise<string> {
  const hdrs = await headers();
  const host = hdrs.get("x-forwarded-host") ?? hdrs.get("host") ?? "localhost:3000";
  const proto = hdrs.get("x-forwarded-proto") ?? (host.startsWith("localhost") ? "http" : "https");
  return `${proto}://${host}`;
}

function collectFieldErrors(
  issues: { path: (string | number)[]; message: string }[]
): Record<string, string> {
  const out: Record<string, string> = {};
  for (const issue of issues) {
    const key = String(issue.path[0] ?? "form");
    if (!out[key]) {
      out[key] = issue.message;
    }
  }
  return out;
}

export async function registerAction(
  _prevState: AuthActionState,
  formData: FormData
): Promise<AuthActionState> {
  const parsed = registerSchema.safeParse({
    fullName: formData.get("fullName"),
    rollNumber: formData.get("rollNumber"),
    email: formData.get("email"),
    phone: formData.get("phone"),
    course: formData.get("course"),
    branch: formData.get("branch"),
    year: formData.get("year"),
    password: formData.get("password")
  });

  if (!parsed.success) {
    return {
      error: "Please fix the highlighted fields.",
      fieldErrors: collectFieldErrors(parsed.error.issues)
    };
  }

  const ip = await getClientIp();
  const rateKey = `${ip}:${parsed.data.email.toLowerCase()}`;
  const limit = await checkRateLimit("register", rateKey, 5, 60 * 60 * 1000);
  if (!limit.allowed) {
    return {
      error: `Too many registration attempts. Try again in ${limit.retryAfterMinutes ?? 30} minute(s).`
    };
  }
  await recordRateLimitAttempt(
    "register",
    rateKey,
    5,
    60 * 60 * 1000,
    30 * 60 * 1000
  );

  const admin = createSupabaseAdminClient();
  const { data: existingRoll } = await admin
    .from("profiles")
    .select("id")
    .eq("roll_number", parsed.data.rollNumber)
    .maybeSingle();

  if (existingRoll) {
    return {
      error: "Please fix the highlighted fields.",
      fieldErrors: { rollNumber: "That roll number is already registered." }
    };
  }

  const origin = await getAppOrigin();
  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.auth.signUp({
    email: parsed.data.email.toLowerCase(),
    password: parsed.data.password,
    options: {
      emailRedirectTo: `${origin}/auth/callback?next=/status`,
      data: {
        full_name: parsed.data.fullName,
        roll_number: parsed.data.rollNumber,
        phone: parsed.data.phone,
        course: parsed.data.course,
        branch: parsed.data.branch,
        year: parsed.data.year
      }
    }
  });

  if (error) {
    return {
      error: "Unable to complete registration. Please verify your details and try again."
    };
  }

  return {
    success:
      "Registration submitted! Check your email to confirm your address. Your account will stay pending until a warden approves it."
  };
}

export async function loginAction(
  _prevState: AuthActionState,
  formData: FormData
): Promise<AuthActionState> {
  const parsed = loginSchema.safeParse({
    identifier: formData.get("identifier"),
    password: formData.get("password")
  });

  if (!parsed.success) {
    return { error: GENERIC_LOGIN_ERROR };
  }

  const ip = await getClientIp();
  const rawIdentifier = parsed.data.identifier.trim();
  const normalizedIdentifier = rawIdentifier.includes("@")
    ? rawIdentifier.toLowerCase()
    : rawIdentifier.toUpperCase();
  const rateKey = `${ip}:${normalizedIdentifier}`;

  const limit = await checkRateLimit("login", rateKey, 5, 15 * 60 * 1000);
  if (!limit.allowed) {
    return {
      error: `Too many login attempts. Please wait ${limit.retryAfterMinutes ?? 15} minute(s) and try again.`
    };
  }

  let emailToUse: string | null = null;
  if (rawIdentifier.includes("@")) {
    emailToUse = normalizedIdentifier;
  } else {
    const admin = createSupabaseAdminClient();
    const { data: profileRow } = await admin
      .from("profiles")
      .select("email")
      .eq("roll_number", normalizedIdentifier)
      .maybeSingle<{ email: string }>();
    emailToUse = profileRow?.email ?? null;
  }

  if (!emailToUse) {
    await recordRateLimitAttempt(
      "login",
      rateKey,
      5,
      15 * 60 * 1000,
      15 * 60 * 1000
    );
    return { error: GENERIC_LOGIN_ERROR };
  }

  const supabase = await createSupabaseServerClient();
  const { data: authData, error: authError } =
    await supabase.auth.signInWithPassword({
      email: emailToUse,
      password: parsed.data.password
    });

  if (authError || !authData.user) {
    await recordRateLimitAttempt(
      "login",
      rateKey,
      5,
      15 * 60 * 1000,
      15 * 60 * 1000
    );
    return { error: GENERIC_LOGIN_ERROR };
  }

  await clearRateLimit("login", rateKey);

  const { data: profile } = await supabase
    .from("profiles")
    .select("id, role, status")
    .eq("id", authData.user.id)
    .maybeSingle<ProfileAccess>();

  return { redirectTo: redirectPathForProfile(profile) };
}

export async function forgotPasswordAction(
  _prevState: AuthActionState,
  formData: FormData
): Promise<AuthActionState> {
  const parsed = forgotPasswordSchema.safeParse({
    email: formData.get("email")
  });

  if (!parsed.success) {
    return {
      error: "Enter a valid email address.",
      fieldErrors: collectFieldErrors(parsed.error.issues)
    };
  }

  const ip = await getClientIp();
  const rateKey = `${ip}:${parsed.data.email.toLowerCase()}`;
  const limit = await checkRateLimit(
    "password_reset",
    rateKey,
    3,
    15 * 60 * 1000
  );
  if (!limit.allowed) {
    return {
      error: `Too many reset requests. Please try again in ${limit.retryAfterMinutes ?? 15} minute(s).`
    };
  }
  await recordRateLimitAttempt(
    "password_reset",
    rateKey,
    3,
    15 * 60 * 1000,
    15 * 60 * 1000
  );

  const origin = await getAppOrigin();
  const supabase = await createSupabaseServerClient();
  await supabase.auth.resetPasswordForEmail(parsed.data.email.toLowerCase(), {
    redirectTo: `${origin}/auth/callback?next=/reset-password`
  });

  return {
    success:
      "If an account exists for that email, a password reset link has been sent."
  };
}

export async function resetPasswordAction(
  _prevState: AuthActionState,
  formData: FormData
): Promise<AuthActionState> {
  const parsed = resetPasswordSchema.safeParse({
    password: formData.get("password"),
    confirmPassword: formData.get("confirmPassword")
  });

  if (!parsed.success) {
    return {
      error: "Please fix the highlighted fields.",
      fieldErrors: collectFieldErrors(parsed.error.issues)
    };
  }

  const supabase = await createSupabaseServerClient();
  const { data: claimsData } = await supabase.auth.getClaims();
  if (!claimsData?.claims?.sub) {
    return {
      error: "Your recovery session has expired. Please request a new reset link."
    };
  }

  const { error } = await supabase.auth.updateUser({
    password: parsed.data.password
  });
  if (error) {
    return { error: "Unable to update password. Please try again." };
  }

  await supabase.auth.signOut();
  redirect("/login?reset=1");
}

export async function logoutAction(): Promise<void> {
  const supabase = await createSupabaseServerClient();
  await supabase.auth.signOut();
  redirect("/login");
}
