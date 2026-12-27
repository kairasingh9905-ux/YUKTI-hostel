import { Badge, Card } from "@yukti/ui";
import { requireApprovedStudent } from "@/lib/auth";
import { ProfileForm } from "./profile-form";

export default async function StudentProfilePage() {
  const { userId, supabase } = await requireApprovedStudent();

  const { data: profile } = await supabase
    .from("profiles")
    .select(
      "full_name, email, roll_number, phone, course, branch, year, role, status"
    )
    .eq("id", userId)
    .maybeSingle<{
      full_name: string;
      email: string;
      roll_number: string | null;
      phone: string | null;
      course: string | null;
      branch: string | null;
      year: number | null;
      role: string;
      status: string;
    }>();

  return (
    <main className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">My Profile</h1>
        <p className="text-sm text-slate-600">
          Identity, roll number, role, and allotment fields are managed by the
          warden.
        </p>
      </div>

      <Card title="Account Identity (Read-only)">
        <dl className="grid gap-4 text-sm sm:grid-cols-2">
          <div>
            <dt className="text-slate-500">Full name</dt>
            <dd className="font-medium text-slate-900">
              {profile?.full_name ?? "—"}
            </dd>
          </div>
          <div>
            <dt className="text-slate-500">Roll number</dt>
            <dd className="font-medium text-slate-900">
              {profile?.roll_number ?? "—"}
            </dd>
          </div>
          <div>
            <dt className="text-slate-500">Email</dt>
            <dd className="font-medium text-slate-900">
              {profile?.email ?? "—"}
            </dd>
          </div>
          <div>
            <dt className="text-slate-500">Account status</dt>
            <dd className="mt-0.5">
              <Badge tone="success">{profile?.status ?? "approved"}</Badge>
            </dd>
          </div>
        </dl>
      </Card>

      <Card title="Contact & Academic Details">
        <ProfileForm
          phone={profile?.phone ?? ""}
          course={profile?.course ?? "B.Tech"}
          branch={profile?.branch ?? ""}
          year={profile?.year ?? 1}
        />
      </Card>
    </main>
  );
}
