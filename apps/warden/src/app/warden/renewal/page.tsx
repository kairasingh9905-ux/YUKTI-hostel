import { Badge, Card, EmptyState } from "@yukti/ui";
import { requireWarden } from "@/lib/auth";
import { RenewalReviewForm } from "./renewal-review-form";

interface RenewalRow {
  id: string;
  student_id: string;
  academic_year: string;
  semester: number;
  status: string;
  warden_note: string | null;
  created_at: string;
  profiles: { full_name: string; roll_number: string | null } | null;
  hostels: { name: string } | null;
}

export default async function WardenRenewalPage() {
  const { supabase } = await requireWarden();

  const { data: renewals } = await supabase
    .from("renewals")
    .select(
      "id, student_id, academic_year, semester, status, warden_note, created_at, profiles:student_id(full_name, roll_number), hostels:preferred_hostel_id(name)"
    )
    .order("created_at", { ascending: false })
    .limit(30)
    .returns<RenewalRow[]>();

  return (
    <main className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">
          Hostel Renewal Requests
        </h1>
        <p className="text-sm text-slate-600">
          Approve or reject student hostel renewal requests.
        </p>
      </div>

      {!renewals || renewals.length === 0 ? (
        <EmptyState
          title="No renewal requests"
          description="Student renewal requests will appear here."
        />
      ) : (
        <div className="space-y-3">
          {renewals.map((r) => (
            <Card key={r.id}>
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <p className="font-semibold text-slate-900">
                    {r.profiles?.full_name ?? "Student"} (
                    {r.profiles?.roll_number ?? "—"})
                  </p>
                  <p className="text-sm text-slate-700">
                    {r.academic_year} · Semester {r.semester} ·{" "}
                    {r.hostels?.name ?? "No hostel preference"}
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
              {r.status === "pending" ? (
                <RenewalReviewForm renewalId={r.id} studentId={r.student_id} />
              ) : null}
            </Card>
          ))}
        </div>
      )}
    </main>
  );
}
