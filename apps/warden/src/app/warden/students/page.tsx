import { Badge, Card, EmptyState } from "@yukti/ui";
import { requireWarden } from "@/lib/auth";

interface StudentRow {
  id: string;
  full_name: string;
  roll_number: string | null;
  email: string;
  course: string | null;
  branch: string | null;
  year: number | null;
  status: string;
}

const PAGE_SIZE = 20;

export default async function WardenStudentsPage({
  searchParams
}: {
  searchParams: Promise<{ q?: string; status?: string; page?: string }>;
}) {
  const { supabase } = await requireWarden();
  const params = await searchParams;
  const query = (params.q ?? "").trim();
  const statusFilter = (params.status ?? "").trim();
  const page = Math.max(1, Number.parseInt(params.page ?? "1", 10) || 1);
  const from = (page - 1) * PAGE_SIZE;
  const to = from + PAGE_SIZE - 1;

  let req = supabase
    .from("profiles")
    .select("id, full_name, roll_number, email, course, branch, year, status", {
      count: "exact"
    })
    .eq("role", "student");

  if (["pending", "approved", "rejected"].includes(statusFilter)) {
    req = req.eq("status", statusFilter);
  }
  if (query) {
    const safe = query.replace(/[%_,]/g, "");
    req = req.or(
      `full_name.ilike.%${safe}%,roll_number.ilike.%${safe}%,email.ilike.%${safe}%`
    );
  }

  const { data: students, count } = await req
    .order("created_at", { ascending: false })
    .range(from, to)
    .returns<StudentRow[]>();

  const totalPages = Math.max(1, Math.ceil((count ?? 0) / PAGE_SIZE));

  return (
    <main className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Students</h1>
        <p className="text-sm text-slate-600">
          Search students by name, roll number, or email.
        </p>
      </div>

      <Card>
        <form method="get" action="/warden/students" className="grid gap-3 sm:grid-cols-4">
          <div className="sm:col-span-2">
            <label htmlFor="q" className="sr-only">
              Search students
            </label>
            <input
              id="q"
              name="q"
              type="search"
              defaultValue={query}
              placeholder="Search name, roll no., or email..."
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900"
            />
          </div>
          <div>
            <label htmlFor="status" className="sr-only">
              Filter by status
            </label>
            <select
              id="status"
              name="status"
              defaultValue={statusFilter}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
            >
              <option value="">All statuses</option>
              <option value="approved">Approved</option>
              <option value="pending">Pending</option>
              <option value="rejected">Rejected</option>
            </select>
          </div>
          <button
            type="submit"
            className="rounded-lg bg-sky-700 px-4 py-2 text-sm font-semibold text-white hover:bg-sky-800"
          >
            Search
          </button>
        </form>
      </Card>

      {!students || students.length === 0 ? (
        <EmptyState
          title="No matching students"
          description="Try broadening your search or clearing the status filter."
        />
      ) : (
        <div className="space-y-3">
          {students.map((s) => (
            <Card key={s.id}>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <a
                    href={`/warden/students/${s.id}`}
                    className="text-base font-semibold text-sky-800 hover:underline"
                  >
                    {s.full_name}
                  </a>
                  <p className="text-sm text-slate-600">
                    {s.roll_number ?? "No roll no."} · {s.email}
                  </p>
                  <p className="text-xs text-slate-500">
                    {[s.course, s.branch, s.year ? `Year ${s.year}` : null]
                      .filter(Boolean)
                      .join(" · ") || "—"}
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <Badge
                    tone={
                      s.status === "approved"
                        ? "success"
                        : s.status === "rejected"
                          ? "danger"
                          : "warning"
                    }
                  >
                    {s.status}
                  </Badge>
                  <a
                    href={`/warden/students/${s.id}`}
                    className="rounded border border-slate-300 px-3 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
                  >
                    View details
                  </a>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}

      {totalPages > 1 ? (
        <nav className="flex items-center justify-between border-t border-slate-200 pt-4 text-sm">
          <a
            href={`/warden/students?q=${encodeURIComponent(query)}&status=${encodeURIComponent(statusFilter)}&page=${Math.max(1, page - 1)}`}
            className="rounded border border-slate-300 px-3 py-1.5 font-medium text-slate-700 hover:bg-slate-50"
          >
            Previous
          </a>
          <span className="text-slate-600">
            Page {page} of {totalPages}
          </span>
          <a
            href={`/warden/students?q=${encodeURIComponent(query)}&status=${encodeURIComponent(statusFilter)}&page=${Math.min(totalPages, page + 1)}`}
            className="rounded border border-slate-300 px-3 py-1.5 font-medium text-slate-700 hover:bg-slate-50"
          >
            Next
          </a>
        </nav>
      ) : null}
    </main>
  );
}
