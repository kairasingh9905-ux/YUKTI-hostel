import { Badge, Card, EmptyState } from "@yukti/ui";
import { requireWarden } from "@/lib/auth";
import { ApprovalActions } from "./approval-actions";

interface PendingProfile {
  id: string;
  full_name: string;
  roll_number: string | null;
  email: string;
  phone: string | null;
  course: string | null;
  branch: string | null;
  year: number | null;
  created_at: string;
}

const PAGE_SIZE = 20;

export default async function WardenApprovalsPage({
  searchParams
}: {
  searchParams: Promise<{ page?: string }>;
}) {
  const { supabase } = await requireWarden();
  const params = await searchParams;
  const page = Math.max(1, Number.parseInt(params.page ?? "1", 10) || 1);
  const from = (page - 1) * PAGE_SIZE;
  const to = from + PAGE_SIZE - 1;

  const { data: rows, count } = await supabase
    .from("profiles")
    .select(
      "id, full_name, roll_number, email, phone, course, branch, year, created_at",
      { count: "exact" }
    )
    .eq("role", "student")
    .eq("status", "pending")
    .order("created_at", { ascending: true })
    .range(from, to)
    .returns<PendingProfile[]>();

  const totalPages = Math.max(1, Math.ceil((count ?? 0) / PAGE_SIZE));

  return (
    <main className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            Pending Account Approvals
          </h1>
          <p className="text-sm text-slate-600">
            Review self-registered student accounts and approve or reject with a
            reason.
          </p>
        </div>
        <Badge tone="warning">{count ?? 0} pending</Badge>
      </div>

      {!rows || rows.length === 0 ? (
        <EmptyState
          title="No pending accounts"
          description="All student registrations have been reviewed."
        />
      ) : (
        <div className="space-y-4">
          {rows.map((student) => (
            <Card key={student.id}>
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h2 className="text-base font-semibold text-slate-900">
                    {student.full_name}
                  </h2>
                  <p className="text-sm text-slate-600">
                    {student.roll_number ?? "No roll no."} · {student.email}
                  </p>
                  <p className="mt-1 text-xs text-slate-500">
                    {[
                      student.course,
                      student.branch,
                      student.year ? `Year ${student.year}` : null,
                      student.phone
                    ]
                      .filter(Boolean)
                      .join(" · ") || "No academic details provided"}
                  </p>
                </div>
                <Badge tone="warning">Pending</Badge>
              </div>
              <ApprovalActions studentId={student.id} />
            </Card>
          ))}
        </div>
      )}

      {totalPages > 1 ? (
        <nav
          aria-label="Pagination"
          className="flex items-center justify-between border-t border-slate-200 pt-4 text-sm"
        >
          <a
            href={`/warden/approvals?page=${Math.max(1, page - 1)}`}
            aria-disabled={page <= 1}
            className="rounded border border-slate-300 px-3 py-1.5 font-medium text-slate-700 hover:bg-slate-50"
          >
            Previous
          </a>
          <span className="text-slate-600">
            Page {page} of {totalPages}
          </span>
          <a
            href={`/warden/approvals?page=${Math.min(totalPages, page + 1)}`}
            aria-disabled={page >= totalPages}
            className="rounded border border-slate-300 px-3 py-1.5 font-medium text-slate-700 hover:bg-slate-50"
          >
            Next
          </a>
        </nav>
      ) : null}
    </main>
  );
}
