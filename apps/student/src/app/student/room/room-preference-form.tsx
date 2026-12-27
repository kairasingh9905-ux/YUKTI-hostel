"use client";

import { useActionState } from "react";
import {
  submitRoomPreferenceAction,
  type StudentActionState
} from "@/lib/actions/student";

const INITIAL_STATE: StudentActionState = {};

export function RoomPreferenceForm({
  hostels
}: {
  hostels: { id: string; name: string; code: string }[];
}) {
  const [state, action, pending] = useActionState(
    submitRoomPreferenceAction,
    INITIAL_STATE
  );

  return (
    <form action={action} className="space-y-4" noValidate>
      {state.error ? (
        <div role="alert" className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-800">
          {state.error}
        </div>
      ) : null}
      {state.success ? (
        <div role="status" className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-900">
          {state.success}
        </div>
      ) : null}

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label
            htmlFor="preferredHostelId"
            className="block text-sm font-medium text-slate-700"
          >
            Preferred hostel
          </label>
          <select
            id="preferredHostelId"
            name="preferredHostelId"
            defaultValue=""
            className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-sky-600 focus:outline-none focus:ring-2 focus:ring-sky-600/20"
          >
            <option value="">No preference</option>
            {hostels.map((h) => (
              <option key={h.id} value={h.id}>
                {h.name} ({h.code})
              </option>
            ))}
          </select>
        </div>

        <div>
          <label
            htmlFor="preferredRoomType"
            className="block text-sm font-medium text-slate-700"
          >
            Room type
          </label>
          <select
            id="preferredRoomType"
            name="preferredRoomType"
            defaultValue="double"
            className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-sky-600 focus:outline-none focus:ring-2 focus:ring-sky-600/20"
          >
            <option value="single">Single</option>
            <option value="double">Double</option>
            <option value="triple">Triple</option>
            <option value="any">Any</option>
          </select>
        </div>
      </div>

      <div>
        <label
          htmlFor="preferredRoommateRoll"
          className="block text-sm font-medium text-slate-700"
        >
          Preferred roommate roll number (optional)
        </label>
        <input
          id="preferredRoommateRoll"
          name="preferredRoommateRoll"
          type="text"
          placeholder="YK2026002"
          className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm uppercase text-slate-900 focus:border-sky-600 focus:outline-none focus:ring-2 focus:ring-sky-600/20"
        />
      </div>

      <div>
        <label htmlFor="notes" className="block text-sm font-medium text-slate-700">
          Additional notes (optional)
        </label>
        <textarea
          id="notes"
          name="notes"
          rows={2}
          maxLength={500}
          className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-sky-600 focus:outline-none focus:ring-2 focus:ring-sky-600/20"
        />
      </div>

      <button
        type="submit"
        disabled={pending}
        className="rounded-lg bg-sky-700 px-4 py-2 text-sm font-semibold text-white transition hover:bg-sky-800 disabled:opacity-60"
      >
        {pending ? "Submitting..." : "Submit room preference"}
      </button>
    </form>
  );
}
