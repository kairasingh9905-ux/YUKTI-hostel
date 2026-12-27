import { Card, EmptyState } from "@yukti/ui";
import { SignedDownloadButton } from "@/components/signed-download-button";
import { requireApprovedStudent } from "@/lib/auth";
import { LeaveForm } from "./leave-form";

interface LeaveRow {
  id: string;
  start_date: string;
  end_date: string;
  destination: string;
  emergency_contact: string;
  reason: string;
  attachment_path: string | null;
  attachment_name: string | null;
  created_at: string;
}

export default async function StudentLeavePage() {
  const { userId, supabase } = await requireApprovedStudent();

  const { data: leaves } = await supabase
    .from("leave_applications")
    .select(
      "id, start_date, end_date, destination, emergency_contact, reason, attachment_path, attachment_name, created_at"
    )
    .eq("student_id", userId)
    .order("created_at", { ascending: false })
    .limit(20)
    .returns<LeaveRow[]>();

  return (
    <main className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Leave Application</h1>
        <p className="text-sm text-slate-600">
          Submit-only record for the warden office. Submitted leaves cannot be
          edited or deleted and have no approval workflow here.
        </p>
      </div>

      <Card title="Submit Leave">
        <LeaveForm />
      </Card>

      <section className="space-y-3">
        <h2 className="text-lg font-semibold text-slate-900">
          Submitted Leaves
        </h2>
        {!leaves || leaves.length === 0 ? (
          <EmptyState
            title="No leave applications submitted"
            description="Leaves you submit will appear here as a read-only record."
          />
        ) : (
          leaves.map((item) => (
            <Card key={item.id}>
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <p className="font-semibold text-slate-900">
                    {item.start_date} to {item.end_date} · {item.destination}
                  </p>
                  <p className="mt-1 text-sm text-slate-700">{item.reason}</p>
                  <p className="mt-1 text-xs text-slate-500">
                    Emergency contact: {item.emergency_contact} · Submitted{" "}
                    {new Date(item.created_at).toLocaleDateString()}
                  </p>
                </div>
                {item.attachment_path ? (
                  <SignedDownloadButton
                    bucket="student-documents"
                    path={item.attachment_path}
                    label={item.attachment_name ?? "Attachment"}
                  />
                ) : null}
              </div>
            </Card>
          ))
        )}
      </section>
    </main>
  );
}
