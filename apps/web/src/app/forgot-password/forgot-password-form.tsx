"use client";

import { useActionState } from "react";
import {
  forgotPasswordAction,
  type AuthActionState
} from "@/lib/actions/auth";

const INITIAL_STATE: AuthActionState = {};

export function ForgotPasswordForm() {
  const [state, action, pending] = useActionState(
    forgotPasswordAction,
    INITIAL_STATE
  );

  if (state.success) {
    return (
      <div
        role="status"
        className="rounded-lg border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-900"
      >
        <p>{state.success}</p>
        <a
          href="/login"
          className="mt-3 inline-block font-medium text-emerald-800 underline"
        >
          Back to sign in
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
        <label htmlFor="email" className="block text-sm font-medium text-slate-700">
          Registered email address
        </label>
        <input
          id="email"
          name="email"
          type="email"
          required
          autoComplete="email"
          className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-sky-600 focus:outline-none focus:ring-2 focus:ring-sky-600/20"
        />
      </div>

      <button
        type="submit"
        disabled={pending}
        className="w-full rounded-lg bg-sky-700 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-sky-800 disabled:cursor-not-allowed disabled:opacity-60"
      >
        {pending ? "Sending link..." : "Send reset link"}
      </button>

      <p className="text-center text-sm text-slate-600">
        <a href="/login" className="font-medium text-sky-700 underline">
          Back to sign in
        </a>
      </p>
    </form>
  );
}
