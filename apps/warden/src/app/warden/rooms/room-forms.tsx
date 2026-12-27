"use client";

import { useActionState } from "react";
import {
  assignRoomAllocationAction,
  reviewRoomPreferenceAction,
  type WardenActionState
} from "@/lib/actions/warden";

const INITIAL_STATE: WardenActionState = {};

export function ReviewPreferenceActions({
  preferenceId,
  studentId
}: {
  preferenceId: string;
  studentId: string;
}) {
  const [state, action, pending] = useActionState(
    reviewRoomPreferenceAction,
    INITIAL_STATE
  );

  return (
    <form action={action} className="mt-3 space-y-2 border-t border-slate-100 pt-3">
      <input type="hidden" name="preferenceId" value={preferenceId} />
      <input type="hidden" name="studentId" value={studentId} />
      {state.error ? <p role="alert" className="text-xs text-rose-700">{state.error}</p> : null}
      {state.success ? <p role="status" className="text-xs text-emerald-700">{state.success}</p> : null}
      <div className="flex flex-col gap-2 sm:flex-row">
        <input
          name="wardenNote"
          type="text"
          maxLength={500}
          placeholder="Optional note for student"
          className="flex-1 rounded border border-slate-300 px-2.5 py-1.5 text-xs text-slate-900"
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

export function AssignRoomForm({
  students,
  rooms
}: {
  students: { id: string; label: string }[];
  rooms: { id: string; label: string }[];
}) {
  const [state, action, pending] = useActionState(
    assignRoomAllocationAction,
    INITIAL_STATE
  );

  return (
    <form action={action} className="space-y-3">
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

      <div className="grid gap-3 sm:grid-cols-3">
        <div>
          <label htmlFor="allocStudent" className="block text-sm font-medium text-slate-700">
            Student
          </label>
          <select
            id="allocStudent"
            name="studentId"
            required
            className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
          >
            {students.map((s) => (
              <option key={s.id} value={s.id}>
                {s.label}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="allocRoom" className="block text-sm font-medium text-slate-700">
            Room
          </label>
          <select
            id="allocRoom"
            name="roomId"
            required
            className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
          >
            {rooms.map((r) => (
              <option key={r.id} value={r.id}>
                {r.label}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="allocYear" className="block text-sm font-medium text-slate-700">
            Academic year
          </label>
          <input
            id="allocYear"
            name="academicYear"
            type="text"
            required
            defaultValue="2026-27"
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900"
          />
        </div>
      </div>

      <button
        type="submit"
        disabled={pending}
        className="rounded-lg bg-sky-700 px-4 py-2 text-sm font-semibold text-white hover:bg-sky-800 disabled:opacity-60"
      >
        {pending ? "Assigning..." : "Assign room"}
      </button>
    </form>
  );
}
