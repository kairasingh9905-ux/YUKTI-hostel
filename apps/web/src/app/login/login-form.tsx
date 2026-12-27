"use client";

import { useActionState, useEffect } from "react";
import { loginAction, type AuthActionState } from "@/lib/actions/auth";

const INITIAL_STATE: AuthActionState = {};

export function LoginForm({ resetSucceeded }: { resetSucceeded?: boolean }) {
  const [state, action, pending] = useActionState(loginAction, INITIAL_STATE);

  useEffect(() => {
    if (state.redirectTo) {
      window.location.assign(state.redirectTo);
    }
  }, [state.redirectTo]);

  const isRedirecting = Boolean(state.redirectTo);

  return (
    <form action={action} className="space-y-4" noValidate>
      {resetSucceeded ? (
        <div
          role="status"
          className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-900"
        >
          Your password has been updated. Please sign in with your new password.
        </div>
      ) : null}

      {state.error ? (
        <div
          role="alert"
          className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-800"
        >
          {state.error}
        </div>
      ) : null}

      <div>
        <label htmlFor="identifier" className="block text-sm font-medium text-slate-700">
          Email or roll number
        </label>
        <input
          id="identifier"
          name="identifier"
          type="text"
          required
          autoComplete="username"
          autoCapitalize="none"
          spellCheck={false}
          placeholder="aarav@yukti.test or YK2026001"
          className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-sky-600 focus:outline-none focus:ring-2 focus:ring-sky-600/20"
        />
      </div>

      <div>
        <div className="flex items-center justify-between">
          <label htmlFor="password" className="block text-sm font-medium text-slate-700">
            Password
          </label>
          <a
            href="/forgot-password"
            className="text-xs font-medium text-sky-700 underline"
          >
            Forgot password?
          </a>
        </div>
        <input
          id="password"
          name="password"
          type="password"
          required
          autoComplete="current-password"
          className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-sky-600 focus:outline-none focus:ring-2 focus:ring-sky-600/20"
        />
      </div>

      <button
        type="submit"
        disabled={pending || isRedirecting}
        className="w-full rounded-lg bg-sky-700 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-sky-800 disabled:cursor-not-allowed disabled:opacity-60"
      >
        {isRedirecting ? "Redirecting..." : pending ? "Signing in..." : "Sign in"}
      </button>

      <p className="text-center text-sm text-slate-600">
        New student?{" "}
        <a href="/register" className="font-medium text-sky-700 underline">
          Create an account
        </a>
      </p>
    </form>
  );
}
