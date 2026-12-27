import { Badge, Card, EmptyState } from "@yukti/ui";
import { requireWarden } from "@/lib/auth";
import { ClearanceReviewForm } from "./clearance-review-form";

interface ClearanceRow {
  id: string;
  student_id: string;
  academic_year: string;
  reason: string;
  dues_cleared: boolean;
  room_inspected: boolean;
  keys_returned: boolean;
  status: string;
  warden_note: string | null;
  profiles: { full_name: string; roll_number: string | null } | null;
}

export default async function WardenClearancePage() {
  const { supabase } = await requireWarden();

  const { data: clearances } = await supabase
    .from("clearances")
    .select(
      "id, student_id, academic_year, reason, dues_cleared, room_inspected, keys_returned, status, warden_note, profiles:student_id(full_name, roll_number)"
    )
    .order("created_at", { ascending: false })
    .limit(30)
    .returns<ClearanceRow[]>();

  return (
    <main className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">
          Final Clearance Checklist
        </h1>
        <p className="text-sm text-slate-600">
          Verify all three items before signing off on final student clearance.
        </p>
      </div>

      {!clearances || clearances.length === 0 ? (
        <EmptyState
          title="No clearance requests"
          description="Student final clearance requests will appear here."
        />
      ) : (
        <div className="space-y-3">
          {clearances.map((c) => (
            <Card key={c.id}>
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <p className="font-semibold text-slate-900">
                    {c.profiles?.full_name ?? "Student"} (
                    {c.profiles?.roll_number ?? "—"})
                  </p>
                  <p className="text-sm text-slate-700">
                    {c.academic_year} · {c.reason}
                  </p>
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
              <ClearanceReviewForm
                clearanceId={c.id}
                studentId={c.student_id}
                duesCleared={c.dues_cleared}
                roomInspected={c.room_inspected}
                keysReturned={c.keys_returned}
                currentNote={c.warden_note ?? ""}
              />
            </Card>
          ))}
        </div>
      )}
    </main>
  );
}
