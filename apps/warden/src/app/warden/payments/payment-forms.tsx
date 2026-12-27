"use client";

import { useActionState, useState, type FormEvent } from "react";
import {
  ALLOWED_UPLOAD_MIME_TYPES,
  MAX_UPLOAD_BYTES,
  STORAGE_BUCKETS
} from "@yukti/db";
import {
  createFeeAction,
  createReceiptSignedUploadAction,
  recordOfflinePaymentAction,
  saveReceiptRecordAction,
  type WardenActionState
} from "@/lib/actions/warden";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";

const INITIAL_STATE: WardenActionState = {};

export function CreateFeeForm({
  students
}: {
  students: { id: string; label: string }[];
}) {
  const [state, action, pending] = useActionState(createFeeAction, INITIAL_STATE);

  return (
    <form action={action} className="space-y-3">
      {state.error ? <p role="alert" className="text-sm text-rose-700">{state.error}</p> : null}
      {state.success ? <p role="status" className="text-sm text-emerald-700">{state.success}</p> : null}

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
        <select name="studentId" required aria-label="Student" className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm">
          {students.map((s) => (
            <option key={s.id} value={s.id}>{s.label}</option>
          ))}
        </select>
        <input name="title" type="text" required placeholder="Fee title" className="rounded-lg border border-slate-300 px-3 py-2 text-sm" />
        <input name="category" type="text" required defaultValue="hostel_fee" placeholder="Category" className="rounded-lg border border-slate-300 px-3 py-2 text-sm" />
        <input name="amountRupees" type="number" step="0.01" min="1" required placeholder="Amount (INR)" className="rounded-lg border border-slate-300 px-3 py-2 text-sm" />
        <input name="dueDate" type="date" required aria-label="Due date" className="rounded-lg border border-slate-300 px-3 py-2 text-sm" />
      </div>

      <button type="submit" disabled={pending} className="rounded-lg bg-sky-700 px-4 py-2 text-sm font-semibold text-white hover:bg-sky-800 disabled:opacity-60">
        {pending ? "Saving..." : "Issue fee due"}
      </button>
    </form>
  );
}

export function RecordPaymentForm({ feeId }: { feeId: string }) {
  const [state, action, pending] = useActionState(
    recordOfflinePaymentAction,
    INITIAL_STATE
  );

  return (
    <form action={action} className="mt-2 flex flex-col gap-2 sm:flex-row sm:items-center">
      <input type="hidden" name="feeId" value={feeId} />
      <select name="paymentMethod" defaultValue="challan" aria-label="Payment method" className="rounded border border-slate-300 bg-white px-2 py-1 text-xs">
        <option value="challan">Bank challan</option>
        <option value="upi_offline">Verified UPI</option>
        <option value="dd">Demand draft</option>
        <option value="cash">Cash</option>
      </select>
      <input name="referenceNo" type="text" placeholder="Ref / challan no." className="rounded border border-slate-300 px-2 py-1 text-xs" />
      <button type="submit" disabled={pending} className="rounded bg-emerald-700 px-3 py-1 text-xs font-semibold text-white hover:bg-emerald-800 disabled:opacity-60">
        {pending ? "Recording..." : "Mark paid"}
      </button>
      {state.error ? <span className="text-xs text-rose-700">{state.error}</span> : null}
      {state.success ? <span className="text-xs text-emerald-700">{state.success}</span> : null}
    </form>
  );
}

export function ShareReceiptForm({
  payments
}: {
  payments: { id: string; studentId: string; label: string }[];
}) {
  const [selectedPayment, setSelectedPayment] = useState(payments[0]?.id ?? "");
  const [receiptNumber, setReceiptNumber] = useState("");
  const [notes, setNotes] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setSuccess(null);

    const payment = payments.find((p) => p.id === selectedPayment);
    if (!payment || !file || !receiptNumber.trim()) {
      setError("Select a payment, enter a receipt number, and choose a file.");
      return;
    }
    if (!ALLOWED_UPLOAD_MIME_TYPES.includes(file.type as never)) {
      setError("Receipt must be PDF, JPG, or PNG.");
      return;
    }
    if (file.size > MAX_UPLOAD_BYTES) {
      setError("Receipt file must be 5 MB or smaller.");
      return;
    }

    setPending(true);
    try {
      const signed = await createReceiptSignedUploadAction({
        studentId: payment.studentId,
        receiptNumber: receiptNumber.trim(),
        fileName: file.name,
        mimeType: file.type,
        sizeBytes: file.size
      });
      if ("error" in signed) {
        setError(signed.error);
        return;
      }

      const supabase = createSupabaseBrowserClient();
      const { error: uploadErr } = await supabase.storage
        .from(STORAGE_BUCKETS.receipts)
        .uploadToSignedUrl(signed.path, signed.token, file, {
          contentType: file.type
        });
      if (uploadErr) {
        setError("Receipt upload failed.");
        return;
      }

      const saved = await saveReceiptRecordAction({
        studentId: payment.studentId,
        paymentId: payment.id,
        receiptNumber: receiptNumber.trim(),
        storagePath: signed.path,
        mimeType: file.type,
        sizeBytes: file.size,
        notes: notes.trim() || undefined
      });
      if (saved.error) {
        setError(saved.error);
        return;
      }

      setSuccess(saved.success ?? "Receipt shared.");
      setReceiptNumber("");
      setNotes("");
      setFile(null);
      (e.target as HTMLFormElement).reset();
    } finally {
      setPending(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-3">
      {error ? <p role="alert" className="text-sm text-rose-700">{error}</p> : null}
      {success ? <p role="status" className="text-sm text-emerald-700">{success}</p> : null}

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <select
          value={selectedPayment}
          onChange={(e) => setSelectedPayment(e.target.value)}
          aria-label="Payment"
          className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
        >
          {payments.map((p) => (
            <option key={p.id} value={p.id}>{p.label}</option>
          ))}
        </select>
        <input
          type="text"
          value={receiptNumber}
          onChange={(e) => setReceiptNumber(e.target.value)}
          required
          placeholder="Receipt no. (e.g. RCPT-2026-001)"
          className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
        />
        <input
          type="text"
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          placeholder="Notes (optional)"
          className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
        />
        <input
          type="file"
          accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png"
          onChange={(e) => setFile(e.target.files?.[0] ?? null)}
          required
          className="block w-full text-xs text-slate-700 file:mr-2 file:rounded file:border-0 file:bg-sky-50 file:px-2.5 file:py-1.5 file:font-semibold file:text-sky-700"
        />
      </div>

      <button type="submit" disabled={pending} className="rounded-lg bg-slate-800 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-900 disabled:opacity-60">
        {pending ? "Uploading..." : "Upload & share receipt"}
      </button>
    </form>
  );
}
