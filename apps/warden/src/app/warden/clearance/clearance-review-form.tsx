"use client";

import { useActionState } from "react";
import {
  reviewClearanceAction,
  type P7WardenActionState
} from "@/lib/actions/p7";

const INITIAL_STATE: P7WardenActionState = {};

export function ClearanceReviewForm({
  clearanceId,
  studentId,
  duesCleared,
  roomInspected,
  keysReturned,
  currentNote
}: {
  clearanceId: string;
  studentId: string;
  duesCleared: boolean;
  roomInspected: boolean;
  keysReturned: boolean;
  currentNote: string;
}) {
  const [state, action, pending] = useActionState(
    reviewClearanceAction,
    INITIAL_STATE
  );

  return (
    <form action={action} className="mt-3 space-y-3 border-t border-slate-100 pt-3">
      <input type="hidden" name="clearanceId" value={clearanceId} />
      <input type="hidden" name="studentId" value={studentId} />
      {state.error ? (
        <p role="alert" className="rounded bg-rose-50 px-2.5 py-1.5 text-xs text-rose-800">
          {state.error}
        </p>
      ) : null}
      {state.success ? (
        <p role="status" className="rounded bg-emerald-50 px-2.5 py-1.5 text-xs text-emerald-800">
          {state.success}
        </p>
      ) : null}

      <div className="flex flex-wrap gap-4 text-sm text-slate-800">
        <label className="inline-flex items-center gap-2">
          <input
            type="checkbox"
            name="duesCleared"
            defaultChecked={duesCleared}
            className="h-4 w-4 rounded border-slate-300"
          />
          Dues cleared
        </label>
        <label className="inline-flex items-center gap-2">
          <input
            type="checkbox"
            name="roomInspected"
            defaultChecked={roomInspected}
            className="h-4 w-4 rounded border-slate-300"
          />
          Room inspected
        </label>
        <label className="inline-flex items-center gap-2">
          <input
            type="checkbox"
            name="keysReturned"
            defaultChecked={keysReturned}
            className="h-4 w-4 rounded border-slate-300"
          />
          Keys returned
        </label>
      </div>

      <div className="flex flex-col gap-2 sm:flex-row">
        <input
          name="wardenNote"
          type="text"
          maxLength={500}
          defaultValue={currentNote}
          placeholder="Optional sign-off note"
          className="flex-1 rounded border border-slate-300 px-2.5 py-1.5 text-xs"
        />
        <button
          type="submit"
          name="decision"
          value="pending"
          disabled={pending}
          className="rounded border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-800 hover:bg-slate-50 disabled:opacity-60"
        >
          Save checklist
        </button>
        <button
          type="submit"
          name="decision"
          value="approved"
          disabled={pending}
          className="rounded bg-emerald-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-800 disabled:opacity-60"
        >
          Sign off &amp; approve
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
