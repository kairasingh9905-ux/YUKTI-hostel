"use client";

import { useActionState } from "react";
import { registerAction, type AuthActionState } from "@/lib/actions/auth";

const INITIAL_STATE: AuthActionState = {};

const COURSES = [
  "B.Tech",
  "M.Tech",
  "MBA",
  "MCA",
  "BBA",
  "B.Pharm",
  "PhD",
  "Other"
];

export function RegisterForm() {
  const [state, action, pending] = useActionState(registerAction, INITIAL_STATE);

  if (state.success) {
    return (
      <div
        role="status"
        className="rounded-lg border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-900"
      >
        <p className="font-semibold">Check your email</p>
        <p className="mt-1">{state.success}</p>
        <a
          href="/login"
          className="mt-3 inline-block font-medium text-emerald-800 underline"
        >
          Go to login
        </a>
      </div>
    );
  }

  return (
    <form action={action} className="space-y-4" noValidate>
      {state.error ? (
        <div
          role="alert"
          className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-800"
        >
          {state.error}
        </div>
      ) : null}

      <div>
        <label htmlFor="fullName" className="block text-sm font-medium text-slate-700">
          Full name
        </label>
        <input
          id="fullName"
          name="fullName"
          type="text"
          required
          autoComplete="name"
          className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-sky-600 focus:outline-none focus:ring-2 focus:ring-sky-600/20"
        />
        {state.fieldErrors?.fullName ? (
          <p className="mt-1 text-xs text-rose-700">{state.fieldErrors.fullName}</p>
        ) : null}
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="rollNumber" className="block text-sm font-medium text-slate-700">
            Roll number
          </label>
          <input
            id="rollNumber"
            name="rollNumber"
            type="text"
            required
            placeholder="YK2026004"
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm uppercase text-slate-900 focus:border-sky-600 focus:outline-none focus:ring-2 focus:ring-sky-600/20"
          />
          {state.fieldErrors?.rollNumber ? (
            <p className="mt-1 text-xs text-rose-700">{state.fieldErrors.rollNumber}</p>
          ) : null}
        </div>

        <div>
          <label htmlFor="phone" className="block text-sm font-medium text-slate-700">
            Phone number
          </label>
          <input
            id="phone"
            name="phone"
            type="tel"
            required
            autoComplete="tel"
            placeholder="9876543210"
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-sky-600 focus:outline-none focus:ring-2 focus:ring-sky-600/20"
          />
          {state.fieldErrors?.phone ? (
            <p className="mt-1 text-xs text-rose-700">{state.fieldErrors.phone}</p>
          ) : null}
        </div>
      </div>

      <div>
        <label htmlFor="email" className="block text-sm font-medium text-slate-700">
          Email address
        </label>
        <input
          id="email"
          name="email"
          type="email"
          required
          autoComplete="email"
          className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-sky-600 focus:outline-none focus:ring-2 focus:ring-sky-600/20"
        />
        {state.fieldErrors?.email ? (
          <p className="mt-1 text-xs text-rose-700">{state.fieldErrors.email}</p>
        ) : null}
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <div>
          <label htmlFor="course" className="block text-sm font-medium text-slate-700">
            Course
          </label>
          <select
            id="course"
            name="course"
            required
            defaultValue="B.Tech"
            className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-sky-600 focus:outline-none focus:ring-2 focus:ring-sky-600/20"
          >
            {COURSES.map((course) => (
              <option key={course} value={course}>
                {course}
              </option>
            ))}
          </select>
          {state.fieldErrors?.course ? (
            <p className="mt-1 text-xs text-rose-700">{state.fieldErrors.course}</p>
          ) : null}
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
            placeholder="CSE"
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
            required
            defaultValue="1"
            className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-sky-600 focus:outline-none focus:ring-2 focus:ring-sky-600/20"
          >
            {[1, 2, 3, 4, 5, 6].map((y) => (
              <option key={y} value={y}>
                Year {y}
              </option>
            ))}
          </select>
          {state.fieldErrors?.year ? (
            <p className="mt-1 text-xs text-rose-700">{state.fieldErrors.year}</p>
          ) : null}
        </div>
      </div>

      <div>
        <label htmlFor="password" className="block text-sm font-medium text-slate-700">
          Password
        </label>
        <input
          id="password"
          name="password"
          type="password"
          required
          minLength={10}
          autoComplete="new-password"
          className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-sky-600 focus:outline-none focus:ring-2 focus:ring-sky-600/20"
        />
        <p className="mt-1 text-xs text-slate-500">Minimum 10 characters.</p>
        {state.fieldErrors?.password ? (
          <p className="mt-1 text-xs text-rose-700">{state.fieldErrors.password}</p>
        ) : null}
      </div>

      <button
        type="submit"
        disabled={pending}
        className="w-full rounded-lg bg-sky-700 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-sky-800 disabled:cursor-not-allowed disabled:opacity-60"
      >
        {pending ? "Creating account..." : "Create student account"}
      </button>

      <p className="text-center text-sm text-slate-600">
        Already registered?{" "}
        <a href="/login" className="font-medium text-sky-700 underline">
          Sign in
        </a>
      </p>
    </form>
  );
}
