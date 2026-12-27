import { Badge, Card, EmptyState } from "@yukti/ui";
import { WardenSignedViewButton } from "@/components/warden-signed-view-button";
import { requireWarden } from "@/lib/auth";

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
  profiles: { full_name: string; roll_number: string | null } | null;
}

const PAGE_SIZE = 20;

export default async function WardenLeavePage({
  searchParams
}: {
  searchParams: Promise<{ page?: string }>;
}) {
  const { supabase } = await requireWarden();
  const params = await searchParams;
  const page = Math.max(1, Number.parseInt(params.page ?? "1", 10) || 1);
  const from = (page - 1) * PAGE_SIZE;
  const to = from + PAGE_SIZE - 1;

  const { data: leaves, count } = await supabase
    .from("leave_applications")
    .select(
      "id, start_date, end_date, destination, emergency_contact, reason, attachment_path, attachment_name, created_at, profiles:student_id(full_name, roll_number)",
      { count: "exact" }
    )
    .order("created_at", { ascending: false })
    .range(from, to)
    .returns<LeaveRow[]>();

  const totalPages = Math.max(1, Math.ceil((count ?? 0) / PAGE_SIZE));

  return (
    <main className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            Leave Applications
          </h1>
          <p className="text-sm text-slate-600">
            Read-only log of submitted student leaves. There is no approval or
            edit workflow.
          </p>
        </div>
        <Badge tone="neutral">Read only</Badge>
      </div>

      {!leaves || leaves.length === 0 ? (
        <EmptyState
          title="No leave applications"
          description="Submitted student leaves will appear here."
        />
      ) : (
        <div className="space-y-3">
          {leaves.map((l) => (
            <Card key={l.id}>
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="font-semibold text-slate-900">
                    {l.profiles?.full_name ?? "Student"} (
                    {l.profiles?.roll_number ?? "—"})
                  </p>
                  <p className="text-sm text-slate-800">
                    {l.start_date} to {l.end_date} · {l.destination}
                  </p>
                  <p className="mt-1 text-sm text-slate-700">{l.reason}</p>
                  <p className="mt-1 text-xs text-slate-500">
                    Emergency contact: {l.emergency_contact} · Submitted{" "}
                    {new Date(l.created_at).toLocaleDateString()}
                  </p>
                </div>
                {l.attachment_path ? (
                  <WardenSignedViewButton
                    bucket="student-documents"
                    path={l.attachment_path}
                    label={l.attachment_name ?? "View attachment"}
                  />
                ) : null}
              </div>
            </Card>
          ))}
        </div>
      )}

      {totalPages > 1 ? (
        <nav className="flex items-center justify-between border-t border-slate-200 pt-4 text-sm">
          <a
            href={`/warden/leave?page=${Math.max(1, page - 1)}`}
            className="rounded border border-slate-300 px-3 py-1.5 font-medium text-slate-700 hover:bg-slate-50"
          >
            Previous
          </a>
          <span className="text-slate-600">
            Page {page} of {totalPages}
          </span>
          <a
            href={`/warden/leave?page=${Math.min(totalPages, page + 1)}`}
            className="rounded border border-slate-300 px-3 py-1.5 font-medium text-slate-700 hover:bg-slate-50"
          >
            Next
          </a>
        </nav>
      ) : null}
    </main>
  );
}
