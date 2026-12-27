"use client";

import { useState, type FormEvent } from "react";
import {
  ALLOWED_UPLOAD_MIME_TYPES,
  MAX_UPLOAD_BYTES,
  STORAGE_BUCKETS
} from "@yukti/db";
import { createSignedUploadAction, submitLeaveAction } from "@/lib/actions/p4";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";

export function LeaveForm() {
  const [file, setFile] = useState<File | null>(null);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setSuccess(null);

    const form = e.currentTarget;
    const fd = new FormData(form);

    if (file) {
      if (!ALLOWED_UPLOAD_MIME_TYPES.includes(file.type as never)) {
        setError("Optional attachment must be PDF, JPG, or PNG.");
        return;
      }
      if (file.size > MAX_UPLOAD_BYTES) {
        setError("Optional attachment must be 5 MB or smaller.");
        return;
      }
    }

    setPending(true);
    try {
      let attachment:
        | {
            attachmentPath: string;
            attachmentName: string;
            attachmentMime: string;
            attachmentSize: number;
          }
        | undefined;

      if (file) {
        const signed = await createSignedUploadAction({
          folder: "leave",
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
          setError("Attachment upload failed. Please try again.");
          return;
        }

        attachment = {
          attachmentPath: signed.path,
          attachmentName: file.name,
          attachmentMime: file.type,
          attachmentSize: file.size
        };
      }

      const res = await submitLeaveAction({
        startDate: String(fd.get("startDate") ?? ""),
        endDate: String(fd.get("endDate") ?? ""),
        destination: String(fd.get("destination") ?? ""),
        emergencyContact: String(fd.get("emergencyContact") ?? ""),
        reason: String(fd.get("reason") ?? ""),
        ...attachment
      });

      if (res.error) {
        setError(res.error);
        return;
      }

      setSuccess(res.success ?? "Leave application submitted.");
      setFile(null);
      form.reset();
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
          <label htmlFor="startDate" className="block text-sm font-medium text-slate-700">
            From date
          </label>
          <input
            id="startDate"
            name="startDate"
            type="date"
            required
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-sky-600 focus:outline-none focus:ring-2 focus:ring-sky-600/20"
          />
        </div>
        <div>
          <label htmlFor="endDate" className="block text-sm font-medium text-slate-700">
            To date
          </label>
          <input
            id="endDate"
            name="endDate"
            type="date"
            required
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-sky-600 focus:outline-none focus:ring-2 focus:ring-sky-600/20"
          />
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="destination" className="block text-sm font-medium text-slate-700">
            Destination
          </label>
          <input
            id="destination"
            name="destination"
            type="text"
            required
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-sky-600 focus:outline-none focus:ring-2 focus:ring-sky-600/20"
          />
        </div>
        <div>
          <label htmlFor="emergencyContact" className="block text-sm font-medium text-slate-700">
            Emergency contact
          </label>
          <input
            id="emergencyContact"
            name="emergencyContact"
            type="tel"
            required
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-sky-600 focus:outline-none focus:ring-2 focus:ring-sky-600/20"
          />
        </div>
      </div>

      <div>
        <label htmlFor="reason" className="block text-sm font-medium text-slate-700">
          Reason
        </label>
        <textarea
          id="reason"
          name="reason"
          rows={3}
          required
          minLength={5}
          maxLength={1000}
          className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-sky-600 focus:outline-none focus:ring-2 focus:ring-sky-600/20"
        />
      </div>

      <div>
        <label htmlFor="leaveAttachment" className="block text-sm font-medium text-slate-700">
          Optional attachment (PDF, JPG, PNG · max 5 MB)
        </label>
        <input
          id="leaveAttachment"
          type="file"
          accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png"
          onChange={(e) => setFile(e.target.files?.[0] ?? null)}
          className="mt-1 block w-full text-sm text-slate-700 file:mr-3 file:rounded-md file:border-0 file:bg-sky-50 file:px-3 file:py-2 file:text-xs file:font-semibold file:text-sky-700 hover:file:bg-sky-100"
        />
      </div>

      <button
        type="submit"
        disabled={pending}
        className="rounded-lg bg-sky-700 px-4 py-2 text-sm font-semibold text-white transition hover:bg-sky-800 disabled:opacity-60"
      >
        {pending ? "Submitting..." : "Submit leave application"}
      </button>
    </form>
  );
}
