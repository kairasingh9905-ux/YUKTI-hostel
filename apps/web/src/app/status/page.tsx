import { redirect } from "next/navigation";
import { redirectPathForProfile, type AccountStatus, type UserRole } from "@yukti/db";
import { Badge, Card } from "@yukti/ui";
import { logoutAction } from "@/lib/actions/auth";
import { createSupabaseServerClient } from "@/lib/supabase/server";

interface StatusProfile {
  full_name: string;
  roll_number: string | null;
  role: string;
  status: string;
  rejection_reason: string | null;
}

export default async function StatusPage() {
  if (
    !process.env.NEXT_PUBLIC_SUPABASE_URL ||
    !process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY
  ) {
    return (
      <main className="mx-auto flex min-h-screen max-w-lg flex-col justify-center px-4 py-10">
        <Card title="Account Status">
          <p className="text-sm text-slate-600">
            Supabase environment variables are not configured yet.
          </p>
        </Card>
      </main>
    );
  }

  const supabase = await createSupabaseServerClient();
  const { data: claimsData } = await supabase.auth.getClaims();
  const userId = claimsData?.claims?.sub;
  if (!userId) {
    redirect("/login");
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("full_name, roll_number, role, status, rejection_reason")
    .eq("id", userId)
    .maybeSingle<StatusProfile>();

  if (!profile) {
    redirect("/login");
  }

  if (profile.status === "approved") {
    redirect(
      redirectPathForProfile({
        id: userId,
        role: profile.role as UserRole,
        status: profile.status as AccountStatus
      })
    );
  }

  const isRejected = profile.status === "rejected";

  return (
    <main className="mx-auto flex min-h-screen max-w-lg flex-col justify-center px-4 py-10">
      <Card
        title={isRejected ? "Account Rejected" : "Approval Pending"}
        description={`Signed in as ${profile.full_name}${profile.roll_number ? ` (${profile.roll_number})` : ""}`}
      >
        <div className="space-y-4">
          <Badge tone={isRejected ? "danger" : "warning"}>
            Status: {profile.status}
          </Badge>

          {isRejected ? (
            <p className="text-sm text-slate-700">
              {profile.rejection_reason
                ? `Reason: ${profile.rejection_reason}`
                : "Your hostel account request was rejected. Contact the warden office for clarification."}
            </p>
          ) : (
            <p className="text-sm text-slate-700">
              Your account is waiting for warden verification and approval. You
              will get access to the student portal once approved.
            </p>
          )}

          <form action={logoutAction}>
            <button
              type="submit"
              className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-800 transition hover:bg-slate-50"
            >
              Sign out
            </button>
          </form>
        </div>
      </Card>
    </main>
  );
}
