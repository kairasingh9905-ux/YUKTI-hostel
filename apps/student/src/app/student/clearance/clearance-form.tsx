"use client";

import { useActionState } from "react";
import {
  submitClearanceAction,
  type P7StudentActionState
} from "@/lib/actions/p7";

const INITIAL_STATE: P7StudentActionState = {};

export function ClearanceForm() {
  const [state, action, pending] = useActionState(
    submitClearanceAction,
    INITIAL_STATE
  );

  return (
    <form action={action} className="space-y-4">
      {state.error ? (
        <p role="alert" className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-800">
          {state.error}
        </p>
      ) : null}
      {state.success ? (
        <p role="status" className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-900">
          {state.success}
        </p>
      ) : null}

      <div>
        <label htmlFor="clearanceYear" className="block text-sm font-medium text-slate-700">
          Academic year
        </label>
        <input
          id="clearanceYear"
          name="academicYear"
          type="text"
          required
          defaultValue="2026-27"
          className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm sm:max-w-xs"
        />
      </div>

      <div>
        <label htmlFor="clearanceReason" className="block text-sm font-medium text-slate-700">
          Reason for final clearance
        </label>
        <textarea
          id="clearanceReason"
          name="reason"
          rows={3}
          required
          minLength={5}
          maxLength={1000}
          placeholder="Course completion / hostel withdrawal..."
          className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
        />
      </div>

      <button
        type="submit"
        disabled={pending}
        className="rounded-lg bg-sky-700 px-4 py-2 text-sm font-semibold text-white hover:bg-sky-800 disabled:opacity-60"
      >
        {pending ? "Submitting..." : "Request final clearance"}
      </button>
    </form>
  );
}
