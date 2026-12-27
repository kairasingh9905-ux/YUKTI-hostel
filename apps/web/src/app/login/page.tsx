import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { redirectPathForProfile, type ProfileAccess } from "@yukti/db";
import { Card } from "@yukti/ui";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { LoginForm } from "./login-form";

export const dynamic = "force-dynamic";

export default async function LoginPage({
  searchParams
}: {
  searchParams: Promise<{ reset?: string }>;
}) {
  const params = await searchParams;

  if (
    process.env.NEXT_PUBLIC_SUPABASE_URL &&
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY
  ) {
    const cookieStore = await cookies();
    const hasAuthCookie = cookieStore
      .getAll()
      .some((c) => c.name.startsWith("sb-") && c.name.includes("-auth-token"));
    if (hasAuthCookie) {
      const supabase = await createSupabaseServerClient();
      const { data: claimsData } = await supabase.auth.getClaims();
      const userId = claimsData?.claims?.sub;
      if (userId) {
        const { data: profile } = await supabase
          .from("profiles")
          .select("id, role, status")
          .eq("id", userId)
          .maybeSingle<ProfileAccess>();
        if (profile) {
          redirect(redirectPathForProfile(profile));
        }
      }
    }
  }

  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col justify-center px-4 py-10">
      <div className="mb-6">
        <p className="text-sm font-medium uppercase tracking-wide text-sky-700">
          Yukti AI · MMMUT
        </p>
        <h1 className="mt-1 text-2xl font-bold text-slate-900">Sign in</h1>
        <p className="mt-1 text-sm text-slate-600">
          Use your email address or roll number to access the hostel portal.
        </p>
      </div>
      <Card>
        <LoginForm resetSucceeded={params.reset === "1"} />
      </Card>
    </main>
  );
}
