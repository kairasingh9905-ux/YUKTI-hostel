"use client";

import { useActionState } from "react";
import {
  decideAccountAction,
  type ApprovalActionState
} from "@/lib/actions/approvals";

const INITIAL_STATE: ApprovalActionState = {};

export function ApprovalActions({ studentId }: { studentId: string }) {
  const [state, action, pending] = useActionState(
    decideAccountAction,
    INITIAL_STATE
  );

  return (
    <div className="mt-4 space-y-2 border-t border-slate-100 pt-3">
      {state.error ? (
        <p role="alert" className="text-xs font-medium text-rose-700">
          {state.error}
        </p>
      ) : null}
      {state.success ? (
        <p role="status" className="text-xs font-medium text-emerald-700">
          {state.success}
        </p>
      ) : null}

      <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
        <form action={action}>
          <input type="hidden" name="studentId" value={studentId} />
          <input type="hidden" name="decision" value="approved" />
          <button
            type="submit"
            disabled={pending}
            className="w-full rounded-lg bg-emerald-700 px-4 py-2 text-xs font-semibold text-white transition hover:bg-emerald-800 disabled:opacity-60 sm:w-auto"
          >
            {pending ? "Saving..." : "Approve"}
          </button>
        </form>

        <form action={action} className="flex flex-1 flex-col gap-2 sm:flex-row">
          <input type="hidden" name="studentId" value={studentId} />
          <input type="hidden" name="decision" value="rejected" />
          <label htmlFor={`reason-${studentId}`} className="sr-only">
            Rejection reason
          </label>
          <input
            id={`reason-${studentId}`}
            name="rejectionReason"
            type="text"
            required
            minLength={3}
            maxLength={500}
            placeholder="Reason for rejection"
            className="w-full flex-1 rounded-lg border border-slate-300 px-3 py-2 text-xs text-slate-900 focus:border-rose-600 focus:outline-none focus:ring-2 focus:ring-rose-600/20"
          />
          <button
            type="submit"
            disabled={pending}
            className="rounded-lg bg-rose-700 px-4 py-2 text-xs font-semibold text-white transition hover:bg-rose-800 disabled:opacity-60"
          >
            Reject
          </button>
        </form>
      </div>
    </div>
  );
}
