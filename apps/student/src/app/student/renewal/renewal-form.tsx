"use client";

import { useActionState } from "react";
import {
  submitRenewalAction,
  type P7StudentActionState
} from "@/lib/actions/p7";

const INITIAL_STATE: P7StudentActionState = {};

export function RenewalForm({
  hostels
}: {
  hostels: { id: string; name: string; code: string }[];
}) {
  const [state, action, pending] = useActionState(
    submitRenewalAction,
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

      <div className="grid gap-4 sm:grid-cols-3">
        <div>
          <label htmlFor="academicYear" className="block text-sm font-medium text-slate-700">
            Academic year
          </label>
          <input
            id="academicYear"
            name="academicYear"
            type="text"
            required
            defaultValue="2027-28"
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
          />
        </div>
        <div>
          <label htmlFor="semester" className="block text-sm font-medium text-slate-700">
            Semester
          </label>
          <select
            id="semester"
            name="semester"
            defaultValue="2"
            className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
          >
            {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map((s) => (
              <option key={s} value={s}>
                Semester {s}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="preferredHostelId" className="block text-sm font-medium text-slate-700">
            Preferred hostel
          </label>
          <select
            id="preferredHostelId"
            name="preferredHostelId"
            defaultValue=""
            className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
          >
            <option value="">Same / No preference</option>
            {hostels.map((h) => (
              <option key={h.id} value={h.id}>
                {h.name} ({h.code})
              </option>
            ))}
          </select>
        </div>
      </div>

      <button
        type="submit"
        disabled={pending}
        className="rounded-lg bg-sky-700 px-4 py-2 text-sm font-semibold text-white hover:bg-sky-800 disabled:opacity-60"
      >
        {pending ? "Submitting..." : "Submit renewal request"}
      </button>
    </form>
  );
}
