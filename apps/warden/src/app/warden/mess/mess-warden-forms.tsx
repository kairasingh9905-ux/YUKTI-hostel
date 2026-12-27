"use client";

import { useActionState } from "react";
import {
  logWasteAction,
  upsertMealAction,
  type WardenMessActionState
} from "@/lib/actions/mess";

const INITIAL_STATE: WardenMessActionState = {};

export function MealForm({ defaultDate }: { defaultDate: string }) {
  const [state, action, pending] = useActionState(
    upsertMealAction,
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
          <label htmlFor="mealDate" className="block text-sm font-medium text-slate-700">
            Date
          </label>
          <input
            id="mealDate"
            name="mealDate"
            type="date"
            required
            defaultValue={defaultDate}
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900"
          />
        </div>
        <div>
          <label htmlFor="mealType" className="block text-sm font-medium text-slate-700">
            Meal type
          </label>
          <select
            id="mealType"
            name="mealType"
            defaultValue="lunch"
            className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
          >
            <option value="breakfast">Breakfast (cutoff 9 PM prev day IST)</option>
            <option value="lunch">Lunch (cutoff 9 AM IST)</option>
            <option value="dinner">Dinner (cutoff 3 PM IST)</option>
          </select>
        </div>
        <div>
          <label htmlFor="isAvailable" className="block text-sm font-medium text-slate-700">
            Availability
          </label>
          <select
            id="isAvailable"
            name="isAvailable"
            defaultValue="true"
            className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
          >
            <option value="true">Available</option>
            <option value="false">Unavailable</option>
          </select>
        </div>
      </div>

      <div>
        <label htmlFor="menuText" className="block text-sm font-medium text-slate-700">
          Menu
        </label>
        <input
          id="menuText"
          name="menuText"
          type="text"
          required
          minLength={3}
          maxLength={500}
          placeholder="Dal tadka, jeera rice, roti, salad"
          className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900"
        />
      </div>

      <button
        type="submit"
        disabled={pending}
        className="rounded-lg bg-sky-700 px-4 py-2 text-sm font-semibold text-white hover:bg-sky-800 disabled:opacity-60"
      >
        {pending ? "Saving..." : "Save meal"}
      </button>
    </form>
  );
}

export function WasteLogForm({
  meals
}: {
  meals: { id: string; label: string }[];
}) {
  const [state, action, pending] = useActionState(logWasteAction, INITIAL_STATE);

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
          <label htmlFor="wasteMealId" className="block text-sm font-medium text-slate-700">
            Meal
          </label>
          <select
            id="wasteMealId"
            name="mealId"
            required
            className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
          >
            {meals.map((m) => (
              <option key={m.id} value={m.id}>
                {m.label}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="wastedKg" className="block text-sm font-medium text-slate-700">
            Food waste (kg)
          </label>
          <input
            id="wastedKg"
            name="wastedKg"
            type="number"
            step="0.1"
            min="0"
            max="5000"
            required
            placeholder="4.5"
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900"
          />
        </div>
        <div>
          <label htmlFor="wasteNotes" className="block text-sm font-medium text-slate-700">
            Notes (optional)
          </label>
          <input
            id="wasteNotes"
            name="notes"
            type="text"
            maxLength={500}
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900"
          />
        </div>
      </div>

      <button
        type="submit"
        disabled={pending}
        className="rounded-lg bg-slate-800 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-900 disabled:opacity-60"
      >
        {pending ? "Logging..." : "Log food waste"}
      </button>
    </form>
  );
}
