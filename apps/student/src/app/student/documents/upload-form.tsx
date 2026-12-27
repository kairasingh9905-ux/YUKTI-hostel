"use client";

import { useState, type FormEvent } from "react";
import {
  ALLOWED_UPLOAD_MIME_TYPES,
  MAX_UPLOAD_BYTES,
  STORAGE_BUCKETS
} from "@yukti/db";
import {
  createSignedUploadAction,
  saveDocumentRecordAction
} from "@/lib/actions/p4";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";

const DOC_TYPES = [
  { value: "id_proof", label: "ID Proof" },
  { value: "admission_letter", label: "Admission Letter" },
  { value: "anti_ragging", label: "Anti-Ragging Affidavit" },
  { value: "medical_certificate", label: "Medical Certificate" },
  { value: "passport_photo", label: "Passport Photo" },
  { value: "fee_receipt", label: "Fee Receipt" },
  { value: "other", label: "Other" }
];

export function DocumentUploadForm() {
  const [docType, setDocType] = useState("id_proof");
  const [file, setFile] = useState<File | null>(null);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setSuccess(null);

    if (!file) {
      setError("Please select a PDF, JPG, or PNG file.");
      return;
    }
    if (!ALLOWED_UPLOAD_MIME_TYPES.includes(file.type as never)) {
      setError("Only PDF, JPG, and PNG files are allowed.");
      return;
    }
    if (file.size > MAX_UPLOAD_BYTES) {
      setError("File must be 5 MB or smaller.");
      return;
    }

    setPending(true);
    try {
      const signed = await createSignedUploadAction({
        folder: "documents",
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
        .from(STORAGE_BUCKETS.documents)
        .uploadToSignedUrl(signed.path, signed.token, file, {
          contentType: file.type
        });

      if (uploadErr) {
        setError("Upload failed. Please try again.");
        return;
      }

      const saved = await saveDocumentRecordAction({
        docType,
        fileName: file.name,
        storagePath: signed.path,
        mimeType: file.type,
        sizeBytes: file.size
      });

      if (saved.error) {
        setError(saved.error);
        return;
      }

      setSuccess(saved.success ?? "Document uploaded.");
      setFile(null);
      (e.target as HTMLFormElement).reset();
    } finally {
      setPending(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {error ? (
        <div role="alert" className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-800">
          {error}
        </div>
      ) : null}
      {success ? (
        <div role="status" className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-900">
          {success}
        </div>
      ) : null}

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="docType" className="block text-sm font-medium text-slate-700">
            Document type
          </label>
          <select
            id="docType"
            value={docType}
            onChange={(e) => setDocType(e.target.value)}
            className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-sky-600 focus:outline-none focus:ring-2 focus:ring-sky-600/20"
          >
            {DOC_TYPES.map((t) => (
              <option key={t.value} value={t.value}>
                {t.label}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="documentFile" className="block text-sm font-medium text-slate-700">
            File (PDF, JPG, PNG · max 5 MB)
          </label>
          <input
            id="documentFile"
            type="file"
            accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png"
            onChange={(e) => setFile(e.target.files?.[0] ?? null)}
            required
            className="mt-1 block w-full text-sm text-slate-700 file:mr-3 file:rounded-md file:border-0 file:bg-sky-50 file:px-3 file:py-2 file:text-xs file:font-semibold file:text-sky-700 hover:file:bg-sky-100"
          />
        </div>
      </div>

      <button
        type="submit"
        disabled={pending}
        className="rounded-lg bg-sky-700 px-4 py-2 text-sm font-semibold text-white transition hover:bg-sky-800 disabled:opacity-60"
      >
        {pending ? "Uploading..." : "Upload document"}
      </button>
    </form>
  );
}
