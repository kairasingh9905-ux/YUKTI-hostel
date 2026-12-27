import { Badge, Card, EmptyState } from "@yukti/ui";
import { requireApprovedStudent } from "@/lib/auth";
import { ClearanceForm } from "./clearance-form";

interface ClearanceRow {
  id: string;
  academic_year: string;
  reason: string;
  dues_cleared: boolean;
  room_inspected: boolean;
  keys_returned: boolean;
  status: string;
  warden_note: string | null;
  created_at: string;
}

export default async function StudentClearancePage() {
  const { userId, supabase } = await requireApprovedStudent();

  const { data: clearances } = await supabase
    .from("clearances")
    .select(
      "id, academic_year, reason, dues_cleared, room_inspected, keys_returned, status, warden_note, created_at"
    )
    .eq("student_id", userId)
    .order("created_at", { ascending: false })
    .limit(10)
    .returns<ClearanceRow[]>();

  return (
    <main className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Final Clearance</h1>
        <p className="text-sm text-slate-600">
          Request final hostel clearance. The warden must verify all three
          checklist items before signing off.
        </p>
      </div>

      <Card title="Submit Clearance Request">
        <ClearanceForm />
      </Card>

      <section className="space-y-3">
        <h2 className="text-lg font-semibold text-slate-900">Your Requests</h2>
        {!clearances || clearances.length === 0 ? (
          <EmptyState
            title="No clearance requests"
            description="Your clearance checklist progress will appear here."
          />
        ) : (
          clearances.map((c) => (
            <Card key={c.id}>
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <p className="font-semibold text-slate-900">
                    {c.academic_year}
                  </p>
                  <p className="mt-1 text-sm text-slate-700">{c.reason}</p>
                </div>
                <Badge
                  tone={
                    c.status === "approved"
                      ? "success"
                      : c.status === "rejected"
                        ? "danger"
                        : "warning"
                  }
                >
                  {c.status}
                </Badge>
              </div>
              <div className="mt-3 flex flex-wrap gap-2">
                <Badge tone={c.dues_cleared ? "success" : "neutral"}>
                  Dues cleared: {c.dues_cleared ? "Yes" : "Pending"}
                </Badge>
                <Badge tone={c.room_inspected ? "success" : "neutral"}>
                  Room inspected: {c.room_inspected ? "Yes" : "Pending"}
                </Badge>
                <Badge tone={c.keys_returned ? "success" : "neutral"}>
                  Keys returned: {c.keys_returned ? "Yes" : "Pending"}
                </Badge>
              </div>
              {c.warden_note ? (
                <p className="mt-2 rounded bg-slate-50 px-3 py-1.5 text-xs text-slate-700">
                  Warden note: {c.warden_note}
                </p>
              ) : null}
            </Card>
          ))
        )}
      </section>
    </main>
  );
}
