"use client";

import { useState } from "react";
import { getWardenSignedUrlAction } from "@/lib/actions/warden";

export function WardenSignedViewButton({
  bucket,
  path,
  label = "View file"
}: {
  bucket: "student-documents" | "payment-receipts" | "complaint-photos";
  path: string;
  label?: string;
}) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleOpen() {
    setLoading(true);
    setError(null);
    const res = await getWardenSignedUrlAction(bucket, path);
    setLoading(false);
    if (res.error || !res.url) {
      setError(res.error ?? "Unable to open file.");
      return;
    }
    window.open(res.url, "_blank", "noopener,noreferrer");
  }

  return (
    <span className="inline-flex flex-col items-start gap-1">
      <button
        type="button"
        onClick={handleOpen}
        disabled={loading}
        className="rounded border border-slate-300 bg-white px-2.5 py-1 text-xs font-medium text-sky-700 hover:bg-slate-50 disabled:opacity-60"
      >
        {loading ? "Opening..." : label}
      </button>
      {error ? <span className="text-xs text-rose-700">{error}</span> : null}
    </span>
  );
}
