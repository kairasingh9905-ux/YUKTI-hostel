import { notFound } from "next/navigation";
import { Card } from "@yukti/ui";
import { requireApprovedStudent } from "@/lib/auth";
import { PrintButton } from "./print-button";

interface ReceiptDetail {
  id: string;
  receipt_number: string;
  issued_at: string;
  notes: string | null;
  profiles: { full_name: string; roll_number: string | null; email: string } | null;
  payments: {
    amount_paise: number;
    payment_method: string;
    reference_no: string | null;
    paid_at: string | null;
  } | null;
}

export default async function PrintableReceiptPage({
  params
}: {
  params: Promise<{ id: string }>;
}) {
  const { userId, supabase } = await requireApprovedStudent();
  const { id } = await params;

  const { data: receipt } = await supabase
    .from("receipts")
    .select(
      "id, receipt_number, issued_at, notes, profiles:student_id(full_name, roll_number, email), payments:payment_id(amount_paise, payment_method, reference_no, paid_at)"
    )
    .eq("id", id)
    .eq("student_id", userId)
    .maybeSingle<ReceiptDetail>();

  if (!receipt) {
    notFound();
  }

  const amount = receipt.payments
    ? new Intl.NumberFormat("en-IN", {
        style: "currency",
        currency: "INR"
      }).format(receipt.payments.amount_paise / 100)
    : "—";

  return (
    <main className="mx-auto max-w-2xl space-y-4">
      <div className="flex items-center justify-between print:hidden">
        <a href="/student/payments" className="text-sm text-sky-700 underline">
          Back to Dues &amp; Receipts
        </a>
        <PrintButton />
      </div>

      <Card>
        <div className="border-b border-slate-200 pb-4">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
            MMMUT Gorakhpur · Yukti AI
          </p>
          <h1 className="mt-1 text-2xl font-bold text-slate-900">
            Hostel Payment Receipt
          </h1>
          <p className="text-sm text-slate-600">
            Receipt #{receipt.receipt_number}
          </p>
        </div>

        <dl className="mt-5 grid gap-4 text-sm sm:grid-cols-2">
          <div>
            <dt className="text-slate-500">Student name</dt>
            <dd className="font-medium text-slate-900">
              {receipt.profiles?.full_name ?? "—"}
            </dd>
          </div>
          <div>
            <dt className="text-slate-500">Roll number</dt>
            <dd className="font-medium text-slate-900">
              {receipt.profiles?.roll_number ?? "—"}
            </dd>
          </div>
          <div>
            <dt className="text-slate-500">Amount paid</dt>
            <dd className="text-lg font-bold text-slate-900">{amount}</dd>
          </div>
          <div>
            <dt className="text-slate-500">Issued date</dt>
            <dd className="font-medium text-slate-900">
              {new Date(receipt.issued_at).toLocaleDateString()}
            </dd>
          </div>
          <div>
            <dt className="text-slate-500">Payment method</dt>
            <dd className="font-medium text-slate-900">
              {receipt.payments?.payment_method ?? "Offline"}
            </dd>
          </div>
          <div>
            <dt className="text-slate-500">Reference number</dt>
            <dd className="font-medium text-slate-900">
              {receipt.payments?.reference_no ?? "—"}
            </dd>
          </div>
        </dl>

        {receipt.notes ? (
          <p className="mt-5 rounded bg-slate-50 p-3 text-sm text-slate-700">
            Notes: {receipt.notes}
          </p>
        ) : null}
      </Card>
    </main>
  );
}
