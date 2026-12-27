import { redirect } from "next/navigation";
import { redirectPathForProfile, type AccountStatus, type UserRole } from "@yukti/db";
import { Badge, Card } from "@yukti/ui";
import { requireSignedInUser } from "@/lib/auth";

interface StatusProfile {
  full_name: string;
  roll_number: string | null;
  role: string;
  status: string;
  rejection_reason: string | null;
}

export default async function StudentStatusPage() {
  const { userId, supabase } = await requireSignedInUser();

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
    <main className="mx-auto max-w-lg py-10">
      <Card
        title={isRejected ? "Account Rejected" : "Approval Pending"}
        description={`${profile.full_name}${profile.roll_number ? ` · ${profile.roll_number}` : ""}`}
      >
        <div className="space-y-4">
          <Badge tone={isRejected ? "danger" : "warning"}>
            Status: {profile.status}
          </Badge>
          {isRejected ? (
            <p className="text-sm text-slate-700">
              {profile.rejection_reason
                ? `Reason: ${profile.rejection_reason}`
                : "Your account request was rejected. Contact the warden office for details."}
            </p>
          ) : (
            <p className="text-sm text-slate-700">
              Your registration is waiting for warden approval. You will only be
              able to access hostel features after your account is approved.
            </p>
          )}
          <form method="post" action="/auth/signout">
            <button
              type="submit"
              className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-800 hover:bg-slate-50"
            >
              Sign out
            </button>
          </form>
        </div>
      </Card>
    </main>
  );
}
