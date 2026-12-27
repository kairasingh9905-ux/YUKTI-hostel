import { Badge, Card, EmptyState } from "@yukti/ui";
import { requireApprovedStudent } from "@/lib/auth";
import { RenewalForm } from "./renewal-form";

interface RenewalRow {
  id: string;
  academic_year: string;
  semester: number;
  status: string;
  warden_note: string | null;
  created_at: string;
  hostels: { name: string } | null;
}

export default async function StudentRenewalPage() {
  const { userId, supabase } = await requireApprovedStudent();

  const [{ data: hostels }, { data: renewals }] = await Promise.all([
    supabase
      .from("hostels")
      .select("id, name, code")
      .order("name")
      .returns<{ id: string; name: string; code: string }[]>(),
    supabase
      .from("renewals")
      .select(
        "id, academic_year, semester, status, warden_note, created_at, hostels:preferred_hostel_id(name)"
      )
      .eq("student_id", userId)
      .order("created_at", { ascending: false })
      .limit(10)
      .returns<RenewalRow[]>()
  ]);

  return (
    <main className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Hostel Renewal</h1>
        <p className="text-sm text-slate-600">
          Request hostel continuation for the upcoming academic year and
          semester.
        </p>
      </div>

      <Card title="Request Renewal">
        <RenewalForm hostels={hostels ?? []} />
      </Card>

      <section className="space-y-3">
        <h2 className="text-lg font-semibold text-slate-900">Your Requests</h2>
        {!renewals || renewals.length === 0 ? (
          <EmptyState
            title="No renewal requests"
            description="Submitted renewal requests will appear here with status updates."
          />
        ) : (
          renewals.map((r) => (
            <Card key={r.id}>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="font-semibold text-slate-900">
                    {r.academic_year} · Semester {r.semester}
                  </p>
                  <p className="text-xs text-slate-500">
                    {r.hostels?.name ?? "No hostel preference"} · Submitted{" "}
                    {new Date(r.created_at).toLocaleDateString()}
                  </p>
                </div>
                <Badge
                  tone={
                    r.status === "approved"
                      ? "success"
                      : r.status === "rejected"
                        ? "danger"
                        : "warning"
                  }
                >
                  {r.status}
                </Badge>
              </div>
              {r.warden_note ? (
                <p className="mt-2 rounded bg-slate-50 px-3 py-1.5 text-xs text-slate-700">
                  Warden note: {r.warden_note}
                </p>
              ) : null}
            </Card>
          ))
        )}
      </section>
    </main>
  );
}
