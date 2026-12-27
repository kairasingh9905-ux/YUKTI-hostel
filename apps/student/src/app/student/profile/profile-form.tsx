"use client";

import { useActionState } from "react";
import {
  updateProfileAction,
  type StudentActionState
} from "@/lib/actions/student";

const INITIAL_STATE: StudentActionState = {};
const COURSES = ["B.Tech", "M.Tech", "MBA", "MCA", "BBA", "B.Pharm", "PhD", "Other"];

export function ProfileForm({
  phone,
  course,
  branch,
  year
}: {
  phone: string;
  course: string;
  branch: string;
  year: number;
}) {
  const [state, action, pending] = useActionState(
    updateProfileAction,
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
          <label htmlFor="phone" className="block text-sm font-medium text-slate-700">
            Phone number
          </label>
          <input
            id="phone"
            name="phone"
            type="tel"
            required
            defaultValue={phone}
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-sky-600 focus:outline-none focus:ring-2 focus:ring-sky-600/20"
          />
          {state.fieldErrors?.phone ? (
            <p className="mt-1 text-xs text-rose-700">{state.fieldErrors.phone}</p>
          ) : null}
        </div>

        <div>
          <label htmlFor="course" className="block text-sm font-medium text-slate-700">
            Course
          </label>
          <select
            id="course"
            name="course"
            defaultValue={course || "B.Tech"}
            className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-sky-600 focus:outline-none focus:ring-2 focus:ring-sky-600/20"
          >
            {COURSES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="branch" className="block text-sm font-medium text-slate-700">
            Branch
          </label>
          <input
            id="branch"
            name="branch"
            type="text"
            required
            defaultValue={branch}
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-sky-600 focus:outline-none focus:ring-2 focus:ring-sky-600/20"
          />
          {state.fieldErrors?.branch ? (
            <p className="mt-1 text-xs text-rose-700">{state.fieldErrors.branch}</p>
          ) : null}
        </div>

        <div>
          <label htmlFor="year" className="block text-sm font-medium text-slate-700">
            Year
          </label>
          <select
            id="year"
            name="year"
            defaultValue={String(year || 1)}
            className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-sky-600 focus:outline-none focus:ring-2 focus:ring-sky-600/20"
          >
            {[1, 2, 3, 4, 5, 6].map((y) => (
              <option key={y} value={y}>
                Year {y}
              </option>
            ))}
          </select>
        </div>
      </div>

      <button
        type="submit"
        disabled={pending}
        className="rounded-lg bg-sky-700 px-4 py-2 text-sm font-semibold text-white transition hover:bg-sky-800 disabled:opacity-60"
      >
        {pending ? "Saving..." : "Save changes"}
      </button>
    </form>
  );
}
