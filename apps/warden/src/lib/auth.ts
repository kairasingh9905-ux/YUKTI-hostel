import { cache } from "react";
import { redirect } from "next/navigation";
import { STAFF_ROLES, type StaffRole } from "@yukti/db";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export interface WardenContext {
  userId: string;
  role: StaffRole;
  supabase: Awaited<ReturnType<typeof createSupabaseServerClient>>;
}

const getSessionWithProfile = cache(async () => {
  const supabase = await createSupabaseServerClient();
  const { data: claimsData } = await supabase.auth.getClaims();
  const userId = claimsData?.claims?.sub;
  if (!userId) return null;

  const { data: profile } = await supabase
    .from("profiles")
    .select("role, status")
    .eq("id", userId)
    .maybeSingle<{ role: string; status: string }>();

  return { userId, supabase, profile: profile ?? null };
});

export async function requireStaff(
  allowedRoles: readonly StaffRole[] = STAFF_ROLES
): Promise<WardenContext> {
  const session = await getSessionWithProfile();
  if (!session) {
    redirect("/login");
  }

  const { userId, supabase, profile } = session;
  if (!profile || profile.status !== "approved") {
    redirect("/status");
  }
  if (!(allowedRoles as readonly string[]).includes(profile.role)) {
    redirect("/student");
  }

  return { userId, role: profile.role as StaffRole, supabase };
}

export async function requireWarden(): Promise<WardenContext> {
  return requireStaff(["warden", "admin"]);
}

export async function requireAdmin(): Promise<WardenContext> {
  return requireStaff(["admin"]);
}
