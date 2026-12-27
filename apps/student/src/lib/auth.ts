import { redirect } from "next/navigation";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export interface StudentContext {
  userId: string;
  supabase: Awaited<ReturnType<typeof createSupabaseServerClient>>;
}

export async function requireSignedInUser(): Promise<StudentContext> {
  const supabase = await createSupabaseServerClient();
  const { data: claimsData } = await supabase.auth.getClaims();
  const userId = claimsData?.claims?.sub;
  if (!userId) {
    redirect("/login");
  }
  return { userId, supabase };
}

export async function requireApprovedStudent(): Promise<StudentContext> {
  const { userId, supabase } = await requireSignedInUser();

  const { data: profile } = await supabase
    .from("profiles")
    .select("role, status")
    .eq("id", userId)
    .maybeSingle<{ role: string; status: string }>();

  if (!profile || profile.status !== "approved") {
    redirect("/student/status");
  }
  if (profile.role !== "student") {
    redirect("/warden");
  }

  return { userId, supabase };
}
