import { Badge, Card, EmptyState } from "@yukti/ui";
import { SignedDownloadButton } from "@/components/signed-download-button";
import { requireApprovedStudent } from "@/lib/auth";

function formatInr(paise: number): string {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR"
  }).format(paise / 100);
}

interface FeeRow {
  id: string;
  title: string;
  category: string;
  amount_paise: number;
  due_date: string;
  status: string;
}

interface PaymentRow {
  id: string;
  amount_paise: number;
  payment_method: string;
  reference_no: string | null;
  status: string;
  paid_at: string | null;
  created_at: string;
}

interface ReceiptRow {
  id: string;
  receipt_number: string;
  storage_path: string;
  issued_at: string;
  notes: string | null;
}

export default async function StudentPaymentsPage() {
  const { userId, supabase } = await requireApprovedStudent();

  const [{ data: fees }, { data: payments }, { data: receipts }] =
    await Promise.all([
      supabase
        .from("fees")
        .select("id, title, category, amount_paise, due_date, status")
        .eq("student_id", userId)
        .order("due_date", { ascending: true })
        .returns<FeeRow[]>(),
      supabase
        .from("payments")
        .select(
          "id, amount_paise, payment_method, reference_no, status, paid_at, created_at"
        )
        .eq("student_id", userId)
        .eq("status", "succeeded")
        .order("created_at", { ascending: false })
        .returns<PaymentRow[]>(),
      supabase
        .from("receipts")
        .select("id, receipt_number, storage_path, issued_at, notes")
        .eq("student_id", userId)
        .order("issued_at", { ascending: false })
        .returns<ReceiptRow[]>()
    ]);

  return (
    <main className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            Dues, Transactions &amp; Receipts
          </h1>
          <p className="text-sm text-slate-600">
            No online payment is active here. View dues, completed transactions,
            and printable receipts.
          </p>
        </div>
        <a
          href="/payments"
          className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50"
        >
          Online Payments (Coming Soon)
        </a>
      </div>

      <section className="space-y-3">
        <h2 className="text-lg font-semibold text-slate-900">Dues</h2>
        {!fees || fees.length === 0 ? (
          <EmptyState
            title="No dues recorded"
            description="Your hostel dues will appear here when issued."
          />
        ) : (
          fees.map((fee) => (
            <Card key={fee.id}>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="font-semibold text-slate-900">{fee.title}</p>
                  <p className="text-xs text-slate-500">
                    {fee.category} · Due {fee.due_date}
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <span className="font-semibold text-slate-900">
                    {formatInr(fee.amount_paise)}
                  </span>
                  <Badge
                    tone={
                      fee.status === "paid" || fee.status === "waived"
                        ? "success"
                        : "warning"
                    }
                  >
                    {fee.status}
                  </Badge>
                </div>
              </div>
            </Card>
          ))
        )}
      </section>

      <section className="space-y-3">
        <h2 className="text-lg font-semibold text-slate-900">
          Completed Transactions
        </h2>
        {!payments || payments.length === 0 ? (
          <EmptyState
            title="No completed transactions"
            description="Verified payments recorded by the warden will appear here."
          />
        ) : (
          payments.map((p) => (
            <Card key={p.id}>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="font-semibold text-slate-900">
                    {formatInr(p.amount_paise)}
                  </p>
                  <p className="text-xs text-slate-500">
                    {p.payment_method}
                    {p.reference_no ? ` · Ref: ${p.reference_no}` : ""} ·{" "}
                    {new Date(p.paid_at ?? p.created_at).toLocaleDateString()}
                  </p>
                </div>
                <Badge tone="success">Succeeded</Badge>
              </div>
            </Card>
          ))
        )}
      </section>

      <section className="space-y-3">
        <h2 className="text-lg font-semibold text-slate-900">
          Printable Receipts
        </h2>
        {!receipts || receipts.length === 0 ? (
          <EmptyState
            title="No receipts issued yet"
            description="Receipts issued by the warden will appear here."
          />
        ) : (
          receipts.map((r) => (
            <Card key={r.id}>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="font-semibold text-slate-900">
                    Receipt #{r.receipt_number}
                  </p>
                  <p className="text-xs text-slate-500">
                    Issued {new Date(r.issued_at).toLocaleDateString()}
                    {r.notes ? ` · ${r.notes}` : ""}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <a
                    href={`/student/payments/receipt/${r.id}`}
                    className="rounded border border-sky-700 bg-sky-700 px-3 py-1 text-xs font-medium text-white hover:bg-sky-800"
                  >
                    Printable view
                  </a>
                  <SignedDownloadButton
                    bucket="payment-receipts"
                    path={r.storage_path}
                    label="Download file"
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
