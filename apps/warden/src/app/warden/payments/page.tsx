import { Badge, Card, EmptyState } from "@yukti/ui";
import { WardenSignedViewButton } from "@/components/warden-signed-view-button";
import { requireWarden } from "@/lib/auth";
import {
  CreateFeeForm,
  RecordPaymentForm,
  ShareReceiptForm
} from "./payment-forms";

export default async function WardenPaymentsPage() {
  const { supabase } = await requireWarden();

  const [
    { data: students },
    { data: fees },
    { data: payments },
    { data: receipts }
  ] = await Promise.all([
    supabase
      .from("profiles")
      .select("id, full_name, roll_number")
      .eq("role", "student")
      .eq("status", "approved")
      .order("full_name")
      .returns<{ id: string; full_name: string; roll_number: string | null }[]>(),
    supabase
      .from("fees")
      .select(
        "id, student_id, title, category, amount_paise, due_date, status, profiles:student_id(full_name, roll_number)"
      )
      .order("created_at", { ascending: false })
      .limit(30)
      .returns<
        {
          id: string;
          student_id: string;
          title: string;
          category: string;
          amount_paise: number;
          due_date: string;
          status: string;
          profiles: { full_name: string; roll_number: string | null } | null;
        }[]
      >(),
    supabase
      .from("payments")
      .select(
        "id, student_id, amount_paise, payment_method, reference_no, status, created_at, profiles:student_id(full_name, roll_number)"
      )
      .eq("status", "succeeded")
      .order("created_at", { ascending: false })
      .limit(30)
      .returns<
        {
          id: string;
          student_id: string;
          amount_paise: number;
          payment_method: string;
          reference_no: string | null;
          status: string;
          created_at: string;
          profiles: { full_name: string; roll_number: string | null } | null;
        }[]
      >(),
    supabase
      .from("receipts")
      .select(
        "id, receipt_number, storage_path, issued_at, profiles:student_id(full_name, roll_number)"
      )
      .order("issued_at", { ascending: false })
      .limit(20)
      .returns<
        {
          id: string;
          receipt_number: string;
          storage_path: string;
          issued_at: string;
          profiles: { full_name: string; roll_number: string | null } | null;
        }[]
      >()
  ]);

  return (
    <main className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">
          Offline Payments &amp; Receipts
        </h1>
        <p className="text-sm text-slate-600">
          Issue hostel dues, record verified offline payments, and share private
          receipts.
        </p>
      </div>

      {students && students.length > 0 ? (
        <Card title="Issue Fee Due">
          <CreateFeeForm
            students={students.map((s) => ({
              id: s.id,
              label: `${s.full_name} (${s.roll_number ?? "No roll"})`
            }))}
          />
        </Card>
      ) : null}

      {payments && payments.length > 0 ? (
        <Card title="Upload & Share Receipt">
          <ShareReceiptForm
            payments={payments.map((p) => ({
              id: p.id,
              studentId: p.student_id,
              label: `${p.profiles?.roll_number ?? p.profiles?.full_name ?? "Student"} — Rs. ${(p.amount_paise / 100).toFixed(2)}`
            }))}
          />
        </Card>
      ) : null}

      <section className="space-y-3">
        <h2 className="text-lg font-semibold text-slate-900">Fees &amp; Dues</h2>
        {!fees || fees.length === 0 ? (
          <EmptyState title="No fees issued" description="Create a fee due above." />
        ) : (
          fees.map((f) => (
            <Card key={f.id}>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="font-semibold text-slate-900">
                    {f.title} · {f.profiles?.full_name ?? "Student"} (
                    {f.profiles?.roll_number ?? "—"})
                  </p>
                  <p className="text-xs text-slate-500">
                    Rs. {(f.amount_paise / 100).toFixed(2)} · Due {f.due_date}
                  </p>
                </div>
                <Badge tone={f.status === "paid" ? "success" : "warning"}>
                  {f.status}
                </Badge>
              </div>
              {f.status !== "paid" && f.status !== "waived" ? (
                <RecordPaymentForm feeId={f.id} />
              ) : null}
            </Card>
          ))
        )}
      </section>

      <section className="space-y-3">
        <h2 className="text-lg font-semibold text-slate-900">
          Issued Receipts
        </h2>
        {!receipts || receipts.length === 0 ? (
          <EmptyState title="No receipts issued" description="Upload a receipt above after recording a payment." />
        ) : (
          receipts.map((r) => (
            <Card key={r.id}>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="font-semibold text-slate-900">
                    #{r.receipt_number} · {r.profiles?.full_name ?? "Student"}
                  </p>
                  <p className="text-xs text-slate-500">
                    Issued {new Date(r.issued_at).toLocaleDateString()}
                  </p>
                </div>
                <WardenSignedViewButton
                  bucket="payment-receipts"
                  path={r.storage_path}
                  label="View receipt"
                />
              </div>
            </Card>
          ))
        )}
      </section>
    </main>
  );
}
