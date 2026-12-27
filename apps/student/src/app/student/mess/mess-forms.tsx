"use client";

import { useActionState } from "react";
import {
  submitMessComplaintAction,
  submitMessFeedbackAction,
  type MessActionState
} from "@/lib/actions/mess";

const INITIAL_STATE: MessActionState = {};

export function MessFeedbackForm({ mealId }: { mealId: string }) {
  const [state, action, pending] = useActionState(
    submitMessFeedbackAction,
    INITIAL_STATE
  );

  return (
    <form action={action} className="mt-3 space-y-2 border-t border-slate-100 pt-3">
      <input type="hidden" name="mealId" value={mealId} />
      {state.error ? (
        <p role="alert" className="text-xs text-rose-700">{state.error}</p>
      ) : null}
      {state.success ? (
        <p role="status" className="text-xs text-emerald-700">{state.success}</p>
      ) : null}
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
        <label htmlFor={`rating-${mealId}`} className="text-xs font-medium text-slate-600">
          Quality rating
        </label>
        <select
          id={`rating-${mealId}`}
          name="rating"
          defaultValue="4"
          className="rounded border border-slate-300 bg-white px-2 py-1 text-xs text-slate-900"
        >
          <option value="5">5 — Excellent</option>
          <option value="4">4 — Good</option>
          <option value="3">3 — Average</option>
          <option value="2">2 — Below avg</option>
          <option value="1">1 — Poor</option>
        </select>
        <input
          name="comment"
          type="text"
          maxLength={500}
          placeholder="Optional comment"
          className="flex-1 rounded border border-slate-300 px-2.5 py-1 text-xs text-slate-900"
        />
        <button
          type="submit"
          disabled={pending}
          className="rounded bg-slate-800 px-3 py-1 text-xs font-medium text-white hover:bg-slate-900 disabled:opacity-60"
        >
          {pending ? "Saving..." : "Rate meal"}
        </button>
      </div>
    </form>
  );
}

export function MessComplaintForm() {
  const [state, action, pending] = useActionState(
    submitMessComplaintAction,
    INITIAL_STATE
  );

  return (
    <form action={action} className="space-y-3" noValidate>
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
        <div className="sm:col-span-2">
          <label htmlFor="messSubject" className="block text-sm font-medium text-slate-700">
            Subject
          </label>
          <input
            id="messSubject"
            name="subject"
            type="text"
            required
            minLength={4}
            maxLength={160}
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900"
          />
        </div>
        <div>
          <label htmlFor="messPriority" className="block text-sm font-medium text-slate-700">
            Priority
          </label>
          <select
            id="messPriority"
            name="priority"
            defaultValue="normal"
            className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
          >
            <option value="low">Low</option>
            <option value="normal">Normal</option>
            <option value="high">High</option>
          </select>
        </div>
      </div>

      <div>
        <label htmlFor="messDescription" className="block text-sm font-medium text-slate-700">
          Details
        </label>
        <textarea
          id="messDescription"
          name="description"
          rows={2}
          required
          minLength={10}
          maxLength={2000}
          className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900"
        />
      </div>

      <button
        type="submit"
        disabled={pending}
        className="rounded-lg bg-sky-700 px-4 py-2 text-sm font-semibold text-white hover:bg-sky-800 disabled:opacity-60"
      >
        {pending ? "Submitting..." : "Submit mess complaint"}
      </button>
    </form>
  );
}
