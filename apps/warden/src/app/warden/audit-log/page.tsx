import { Badge, Card, EmptyState } from "@yukti/ui";
import { requireWarden } from "@/lib/auth";

interface AuditRow {
  id: string;
  actor_role: string;
  action: string;
  target_table: string;
  target_id: string | null;
  metadata: Record<string, unknown>;
  created_at: string;
  profiles: { full_name: string; email: string } | null;
}

const PAGE_SIZE = 30;

export default async function WardenAuditLogPage({
  searchParams
}: {
  searchParams: Promise<{ page?: string }>;
}) {
  const { supabase } = await requireWarden();
  const params = await searchParams;
  const page = Math.max(1, Number.parseInt(params.page ?? "1", 10) || 1);
  const from = (page - 1) * PAGE_SIZE;
  const to = from + PAGE_SIZE - 1;

  const { data: logs, count } = await supabase
    .from("audit_logs")
    .select(
      "id, actor_role, action, target_table, target_id, metadata, created_at, profiles:actor_id(full_name, email)",
      { count: "exact" }
    )
    .order("created_at", { ascending: false })
    .range(from, to)
    .returns<AuditRow[]>();

  const totalPages = Math.max(1, Math.ceil((count ?? 0) / PAGE_SIZE));

  return (
    <main className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Audit Log</h1>
          <p className="text-sm text-slate-600">
            Append-only trail of all warden actions.
          </p>
        </div>
        <Badge tone="neutral">Immutable</Badge>
      </div>

      {!logs || logs.length === 0 ? (
        <EmptyState
          title="No audit events yet"
          description="Warden approvals, allocations, payments, and replies will be logged here."
        />
      ) : (
        <div className="space-y-2">
          {logs.map((log) => (
            <Card key={log.id}>
              <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
                <div>
                  <span className="font-semibold text-slate-900">
                    {log.action}
                  </span>{" "}
                  <span className="text-slate-600">on {log.target_table}</span>
                  <p className="text-xs text-slate-500">
                    By {log.profiles?.full_name ?? log.actor_role} ·{" "}
                    {new Date(log.created_at).toLocaleString()}
                  </p>
                </div>
                <Badge tone="neutral">{log.actor_role}</Badge>
              </div>
            </Card>
          ))}
        </div>
      )}

      {totalPages > 1 ? (
        <nav className="flex items-center justify-between border-t border-slate-200 pt-4 text-sm">
          <a
            href={`/warden/audit-log?page=${Math.max(1, page - 1)}`}
            className="rounded border border-slate-300 px-3 py-1.5 font-medium text-slate-700 hover:bg-slate-50"
          >
            Previous
          </a>
          <span className="text-slate-600">
            Page {page} of {totalPages}
          </span>
          <a
            href={`/warden/audit-log?page=${Math.min(totalPages, page + 1)}`}
            className="rounded border border-slate-300 px-3 py-1.5 font-medium text-slate-700 hover:bg-slate-50"
          >
            Next
          </a>
        </nav>
      ) : null}
    </main>
  );
}
