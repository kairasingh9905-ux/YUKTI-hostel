"use client";

import { useActionState } from "react";
import {
  reviewRenewalAction,
  type P7WardenActionState
} from "@/lib/actions/p7";

const INITIAL_STATE: P7WardenActionState = {};

export function RenewalReviewForm({
  renewalId,
  studentId
}: {
  renewalId: string;
  studentId: string;
}) {
  const [state, action, pending] = useActionState(
    reviewRenewalAction,
    INITIAL_STATE
  );

  return (
    <form action={action} className="mt-3 space-y-2 border-t border-slate-100 pt-3">
      <input type="hidden" name="renewalId" value={renewalId} />
      <input type="hidden" name="studentId" value={studentId} />
      {state.error ? <p role="alert" className="text-xs text-rose-700">{state.error}</p> : null}
      {state.success ? <p role="status" className="text-xs text-emerald-700">{state.success}</p> : null}

      <div className="flex flex-col gap-2 sm:flex-row">
        <input
          name="wardenNote"
          type="text"
          maxLength={500}
          placeholder="Optional note"
          className="flex-1 rounded border border-slate-300 px-2.5 py-1.5 text-xs"
        />
        <button
          type="submit"
          name="decision"
          value="approved"
          disabled={pending}
          className="rounded bg-emerald-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-800 disabled:opacity-60"
        >
          Approve
        </button>
        <button
          type="submit"
          name="decision"
          value="rejected"
          disabled={pending}
          className="rounded bg-rose-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-rose-800 disabled:opacity-60"
        >
          Reject
        </button>
      </div>
    </form>
  );
}
