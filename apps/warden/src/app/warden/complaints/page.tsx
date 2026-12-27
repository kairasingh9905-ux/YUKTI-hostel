import { Badge, Card, EmptyState } from "@yukti/ui";
import { WardenSignedViewButton } from "@/components/warden-signed-view-button";
import { requireWarden } from "@/lib/auth";
import { ComplaintReplyForm } from "./complaint-reply-form";

interface ComplaintRow {
  id: string;
  student_id: string;
  category: string;
  subject: string;
  description: string;
  priority: string;
  status: string;
  photo_path: string | null;
  photo_name: string | null;
  warden_response: string | null;
  created_at: string;
  profiles: { full_name: string; roll_number: string | null } | null;
}

export default async function WardenComplaintsPage() {
  const { supabase } = await requireWarden();

  const { data: complaints } = await supabase
    .from("complaints")
    .select(
      "id, student_id, category, subject, description, priority, status, photo_path, photo_name, warden_response, created_at, profiles:student_id(full_name, roll_number)"
    )
    .order("created_at", { ascending: false })
    .limit(40)
    .returns<ComplaintRow[]>();

  return (
    <main className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Complaints</h1>
        <p className="text-sm text-slate-600">
          Reply to student queries and complaints and update resolution status.
        </p>
      </div>

      {!complaints || complaints.length === 0 ? (
        <EmptyState
          title="No complaints"
          description="Submitted student queries and complaints will appear here."
        />
      ) : (
        <div className="space-y-3">
          {complaints.map((c) => (
            <Card key={c.id}>
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <p className="font-semibold text-slate-900">{c.subject}</p>
                  <p className="text-xs text-slate-500">
                    {c.profiles?.full_name ?? "Student"} (
                    {c.profiles?.roll_number ?? "—"}) · {c.category} ·{" "}
                    {c.priority} priority
                  </p>
                </div>
                <Badge
                  tone={
                    c.status === "resolved" || c.status === "closed"
                      ? "success"
                      : "info"
                  }
                >
                  {c.status}
                </Badge>
              </div>
              <p className="mt-2 text-sm text-slate-700">{c.description}</p>
              {c.photo_path ? (
                <div className="mt-2">
                  <WardenSignedViewButton
                    bucket="complaint-photos"
                    path={c.photo_path}
                    label={c.photo_name ?? "View photo"}
                  />
                </div>
              ) : null}
              <ComplaintReplyForm
                complaintId={c.id}
                studentId={c.student_id}
                currentStatus={c.status}
                currentResponse={c.warden_response ?? ""}
              />
            </Card>
          ))}
        </div>
      )}
    </main>
  );
}
