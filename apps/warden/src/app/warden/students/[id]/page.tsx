import { notFound } from "next/navigation";
import { Badge, Card, EmptyState } from "@yukti/ui";
import { WardenSignedViewButton } from "@/components/warden-signed-view-button";
import { verifyDocumentAction } from "@/lib/actions/warden";
import { requireWarden } from "@/lib/auth";

export default async function WardenStudentDetailPage({
  params
}: {
  params: Promise<{ id: string }>;
}) {
  const { supabase } = await requireWarden();
  const { id } = await params;

  const { data: student } = await supabase
    .from("profiles")
    .select(
      "id, full_name, roll_number, email, phone, course, branch, year, status, rejection_reason, created_at"
    )
    .eq("id", id)
    .eq("role", "student")
    .maybeSingle<{
      id: string;
      full_name: string;
      roll_number: string | null;
      email: string;
      phone: string | null;
      course: string | null;
      branch: string | null;
      year: number | null;
      status: string;
      rejection_reason: string | null;
      created_at: string;
    }>();

  if (!student) {
    notFound();
  }

  const [
    { data: allocation },
    { data: documents },
    { data: fees },
    { data: leaves }
  ] = await Promise.all([
    supabase
      .from("allocations")
      .select("academic_year, hostels(name, code), rooms(room_number, floor)")
      .eq("student_id", id)
      .eq("is_active", true)
      .maybeSingle<{
        academic_year: string;
        hostels: { name: string; code: string } | null;
        rooms: { room_number: string; floor: number } | null;
      }>(),
    supabase
      .from("documents")
      .select("id, doc_type, file_name, storage_path, status, warden_note")
      .eq("student_id", id)
      .order("created_at", { ascending: false })
      .returns<
        {
          id: string;
          doc_type: string;
          file_name: string;
          storage_path: string;
          status: string;
          warden_note: string | null;
        }[]
      >(),
    supabase
      .from("fees")
      .select("id, title, amount_paise, due_date, status")
      .eq("student_id", id)
      .order("due_date", { ascending: true })
      .returns<
        {
          id: string;
          title: string;
          amount_paise: number;
          due_date: string;
          status: string;
        }[]
      >(),
    supabase
      .from("leave_applications")
      .select("id, start_date, end_date, destination, reason, attachment_path")
      .eq("student_id", id)
      .order("created_at", { ascending: false })
      .limit(10)
      .returns<
        {
          id: string;
          start_date: string;
          end_date: string;
          destination: string;
          reason: string;
          attachment_path: string | null;
        }[]
      >()
  ]);

  return (
    <main className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <a href="/warden/students" className="text-xs text-sky-700 underline">
            Back to Students
          </a>
          <h1 className="mt-1 text-2xl font-bold text-slate-900">
            {student.full_name}
          </h1>
          <p className="text-sm text-slate-600">
            {student.roll_number ?? "No roll no."} · {student.email}
          </p>
        </div>
        <Badge
          tone={
            student.status === "approved"
              ? "success"
              : student.status === "rejected"
                ? "danger"
                : "warning"
          }
        >
          {student.status}
        </Badge>
      </div>

      <Card title="Profile & Room Allocation">
        <dl className="grid gap-4 text-sm sm:grid-cols-3">
          <div>
            <dt className="text-slate-500">Course / Branch / Year</dt>
            <dd className="font-medium text-slate-900">
              {[student.course, student.branch, student.year ? `Year ${student.year}` : null]
                .filter(Boolean)
                .join(" · ") || "—"}
            </dd>
          </div>
          <div>
            <dt className="text-slate-500">Phone</dt>
            <dd className="font-medium text-slate-900">{student.phone ?? "—"}</dd>
          </div>
          <div>
            <dt className="text-slate-500">Active Room</dt>
            <dd className="font-medium text-slate-900">
              {allocation?.hostels && allocation?.rooms
                ? `${allocation.hostels.name} · ${allocation.rooms.room_number}`
                : "Not allotted"}
            </dd>
          </div>
        </dl>
      </Card>

      <section className="space-y-3">
        <h2 className="text-lg font-semibold text-slate-900">Documents</h2>
        {!documents || documents.length === 0 ? (
          <EmptyState
            title="No documents uploaded"
            description="Student has not uploaded any documents yet."
          />
        ) : (
          documents.map((doc) => (
            <Card key={doc.id}>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="font-semibold text-slate-900">{doc.file_name}</p>
                  <p className="text-xs text-slate-500">{doc.doc_type}</p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <Badge
                    tone={
                      doc.status === "verified"
                        ? "success"
                        : doc.status === "rejected"
                          ? "danger"
                          : "info"
                    }
                  >
                    {doc.status}
                  </Badge>
                  <WardenSignedViewButton
                    bucket="student-documents"
                    path={doc.storage_path}
                    label="View"
                  />
                  <form action={verifyDocumentAction}>
                    <input type="hidden" name="documentId" value={doc.id} />
                    <input type="hidden" name="studentId" value={student.id} />
                    <input type="hidden" name="decision" value="verified" />
                    <button
                      type="submit"
                      className="rounded bg-emerald-700 px-2.5 py-1 text-xs font-medium text-white hover:bg-emerald-800"
                    >
                      Verify
                    </button>
                  </form>
                  <form action={verifyDocumentAction}>
                    <input type="hidden" name="documentId" value={doc.id} />
                    <input type="hidden" name="studentId" value={student.id} />
                    <input type="hidden" name="decision" value="rejected" />
                    <button
                      type="submit"
                      className="rounded bg-rose-700 px-2.5 py-1 text-xs font-medium text-white hover:bg-rose-800"
                    >
                      Reject
                    </button>
                  </form>
                </div>
              </div>
            </Card>
          ))
        )}
      </section>

      <section className="space-y-3">
        <h2 className="text-lg font-semibold text-slate-900">Fees</h2>
        {!fees || fees.length === 0 ? (
          <EmptyState
            title="No fees recorded"
            description="No dues issued for this student."
          />
        ) : (
          fees.map((f) => (
            <Card key={f.id}>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-sm font-medium text-slate-900">
                  {f.title} · Due {f.due_date}
                </p>
                <div className="flex items-center gap-2">
                  <span className="text-sm font-semibold">
                    Rs. {(f.amount_paise / 100).toFixed(2)}
                  </span>
                  <Badge tone={f.status === "paid" ? "success" : "warning"}>
                    {f.status}
                  </Badge>
                </div>
              </div>
            </Card>
          ))
        )}
      </section>

      <section className="space-y-3">
        <h2 className="text-lg font-semibold text-slate-900">
          Submitted Leaves (Read-only)
        </h2>
        {!leaves || leaves.length === 0 ? (
          <EmptyState
            title="No leave submissions"
            description="This student has not submitted any leaves."
          />
        ) : (
          leaves.map((l) => (
            <Card key={l.id}>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="text-sm font-semibold text-slate-900">
                    {l.start_date} to {l.end_date} · {l.destination}
                  </p>
                  <p className="text-xs text-slate-600">{l.reason}</p>
                </div>
                {l.attachment_path ? (
                  <WardenSignedViewButton
                    bucket="student-documents"
                    path={l.attachment_path}
                    label="Attachment"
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
