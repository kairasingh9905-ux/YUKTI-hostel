import { Badge, Card, EmptyState } from "@yukti/ui";
import { SignedDownloadButton } from "@/components/signed-download-button";
import { requireApprovedStudent } from "@/lib/auth";
import { DocumentUploadForm } from "./upload-form";

interface DocumentRow {
  id: string;
  doc_type: string;
  file_name: string;
  storage_path: string;
  size_bytes: number;
  status: string;
  warden_note: string | null;
  created_at: string;
}

export default async function StudentDocumentsPage() {
  const { userId, supabase } = await requireApprovedStudent();

  const { data: docs } = await supabase
    .from("documents")
    .select(
      "id, doc_type, file_name, storage_path, size_bytes, status, warden_note, created_at"
    )
    .eq("student_id", userId)
    .order("created_at", { ascending: false })
    .limit(30)
    .returns<DocumentRow[]>();

  return (
    <main className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">My Documents</h1>
        <p className="text-sm text-slate-600">
          Files are stored privately and uploaded directly using short-lived
          signed URLs.
        </p>
      </div>

      <Card title="Upload a Document">
        <DocumentUploadForm />
      </Card>

      <section className="space-y-3">
        <h2 className="text-lg font-semibold text-slate-900">
          Uploaded Documents
        </h2>
        {!docs || docs.length === 0 ? (
          <EmptyState
            title="No documents uploaded yet"
            description="Upload required hostel documents above (PDF, JPG, or PNG up to 5 MB)."
          />
        ) : (
          docs.map((doc) => (
            <Card key={doc.id}>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="font-semibold text-slate-900">{doc.file_name}</p>
                  <p className="text-xs text-slate-500">
                    {doc.doc_type} · {Math.ceil(doc.size_bytes / 1024)} KB ·{" "}
                    {new Date(doc.created_at).toLocaleDateString()}
                  </p>
                  {doc.warden_note ? (
                    <p className="mt-1 text-xs text-slate-700">
                      Warden note: {doc.warden_note}
                    </p>
                  ) : null}
                </div>
                <div className="flex items-center gap-2">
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
                  <SignedDownloadButton
                    bucket="student-documents"
                    path={doc.storage_path}
                    label="View"
                  />
                </div>
              </div>
            </Card>
          ))
        )}
      </section>
    </main>
  );
}
