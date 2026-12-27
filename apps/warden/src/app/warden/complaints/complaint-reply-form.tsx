"use client";

import { useActionState } from "react";
import {
  replyComplaintAction,
  type WardenActionState
} from "@/lib/actions/warden";

const INITIAL_STATE: WardenActionState = {};

export function ComplaintReplyForm({
  complaintId,
  studentId,
  currentStatus,
  currentResponse
}: {
  complaintId: string;
  studentId: string;
  currentStatus: string;
  currentResponse: string;
}) {
  const [state, action, pending] = useActionState(
    replyComplaintAction,
    INITIAL_STATE
  );

  return (
    <form action={action} className="mt-3 space-y-2 border-t border-slate-100 pt-3">
      <input type="hidden" name="complaintId" value={complaintId} />
      <input type="hidden" name="studentId" value={studentId} />
      {state.error ? <p role="alert" className="text-xs text-rose-700">{state.error}</p> : null}
      {state.success ? <p role="status" className="text-xs text-emerald-700">{state.success}</p> : null}
      <div className="flex flex-col gap-2 sm:flex-row">
        <select
          name="status"
          defaultValue={currentStatus}
          aria-label="Complaint status"
          className="rounded border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-900"
        >
          <option value="open">Open</option>
          <option value="in_progress">In progress</option>
          <option value="resolved">Resolved</option>
          <option value="closed">Closed</option>
        </select>
        <input
          name="wardenResponse"
          type="text"
          required
          minLength={2}
          maxLength={2000}
          defaultValue={currentResponse}
          placeholder="Reply to student..."
          className="flex-1 rounded border border-slate-300 px-2.5 py-1.5 text-xs text-slate-900"
        />
        <button
          type="submit"
          disabled={pending}
          className="rounded bg-sky-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-sky-800 disabled:opacity-60"
        >
          {pending ? "Saving..." : "Send reply"}
        </button>
      </div>
    </form>
  );
}
