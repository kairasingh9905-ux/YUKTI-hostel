import { Badge, Card, EmptyState } from "@yukti/ui";
import { requireApprovedStudent } from "@/lib/auth";
import { ComplaintForm } from "./complaint-form";

interface ComplaintRow {
  id: string;
  category: string;
  subject: string;
  description: string;
  priority: string;
  status: string;
  warden_response: string | null;
  created_at: string;
}

export default async function StudentHostelPage() {
  const { userId, supabase } = await requireApprovedStudent();

  const { data: complaints } = await supabase
    .from("complaints")
    .select(
      "id, category, subject, description, priority, status, warden_response, created_at"
    )
    .eq("student_id", userId)
    .order("created_at", { ascending: false })
    .limit(20)
    .returns<ComplaintRow[]>();

  return (
    <main className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">
          My Hostel — Queries &amp; Complaints
        </h1>
        <p className="text-sm text-slate-600">
          Raise hostel, maintenance, or general queries and track warden
          responses.
        </p>
      </div>

      <Card title="Submit a Query or Complaint">
        <ComplaintForm />
      </Card>

      <section className="space-y-3">
        <h2 className="text-lg font-semibold text-slate-900">Your History</h2>
        {!complaints || complaints.length === 0 ? (
          <EmptyState
            title="No queries or complaints yet"
            description="Submitted items will appear here with status updates."
          />
        ) : (
          complaints.map((item) => (
            <Card key={item.id}>
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <p className="font-semibold text-slate-900">{item.subject}</p>
                  <p className="mt-1 text-xs uppercase tracking-wide text-slate-500">
                    {item.category} · {item.priority} priority
                  </p>
                </div>
                <Badge
                  tone={
                    item.status === "resolved" || item.status === "closed"
                      ? "success"
                      : "info"
                  }
                >
                  {item.status}
                </Badge>
              </div>
              <p className="mt-2 text-sm text-slate-700">{item.description}</p>
              {item.warden_response ? (
                <p className="mt-3 rounded-lg bg-slate-50 px-3 py-2 text-sm text-slate-800">
                  <span className="font-medium">Warden response:</span>{" "}
                  {item.warden_response}
                </p>
              ) : null}
            </Card>
          ))
        )}
      </section>
    </main>
  );
}
