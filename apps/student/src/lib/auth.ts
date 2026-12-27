import { cache } from "react";
import { redirect } from "next/navigation";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export interface StudentContext {
  userId: string;
  supabase: Awaited<ReturnType<typeof createSupabaseServerClient>>;
}

const getSessionAndClient = cache(async (): Promise<StudentContext | null> => {
  const supabase = await createSupabaseServerClient();
  const { data: claimsData } = await supabase.auth.getClaims();
  const userId = claimsData?.claims?.sub;
  if (!userId) return null;
  return { userId, supabase };
});

const getProfileForUser = cache(
  async (userId: string, supabase: StudentContext["supabase"]) => {
    const { data } = await supabase
      .from("profiles")
      .select("role, status")
      .eq("id", userId)
      .maybeSingle<{ role: string; status: string }>();
    return data ?? null;
  }
);

export async function requireSignedInUser(): Promise<StudentContext> {
  const session = await getSessionAndClient();
  if (!session) {
    redirect("/login");
  }
  return session;
}

export async function requireApprovedStudent(): Promise<StudentContext> {
  const { userId, supabase } = await requireSignedInUser();
  const profile = await getProfileForUser(userId, supabase);

  if (!profile || profile.status !== "approved") {
    redirect("/student/status");
  }
  if (profile.role !== "student") {
    redirect("/warden");
  }

  return { userId, supabase };
}
