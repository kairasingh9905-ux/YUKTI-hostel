"use client";

import { useActionState } from "react";
import {
  sendNotificationAction,
  type WardenActionState
} from "@/lib/actions/warden";

const INITIAL_STATE: WardenActionState = {};

export function NotificationForm() {
  const [state, action, pending] = useActionState(
    sendNotificationAction,
    INITIAL_STATE
  );

  return (
    <form action={action} className="space-y-3">
      {state.error ? <p role="alert" className="text-sm text-rose-700">{state.error}</p> : null}
      {state.success ? <p role="status" className="text-sm text-emerald-700">{state.success}</p> : null}

      <div className="grid gap-3 sm:grid-cols-3">
        <select name="targetRole" defaultValue="student" aria-label="Target audience" className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm">
          <option value="student">All approved students</option>
          <option value="all">Everyone</option>
          <option value="direct">Specific student (by roll no.)</option>
        </select>
        <input name="recipientRoll" type="text" placeholder="Roll no. (only for direct)" className="rounded-lg border border-slate-300 px-3 py-2 text-sm uppercase" />
        <input name="category" type="text" defaultValue="announcement" placeholder="Category" className="rounded-lg border border-slate-300 px-3 py-2 text-sm" />
      </div>

      <input name="title" type="text" required minLength={3} maxLength={160} placeholder="Notification title" className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
      <textarea name="body" rows={3} required minLength={5} maxLength={2000} placeholder="Write the message..." className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />

      <button type="submit" disabled={pending} className="rounded-lg bg-sky-700 px-4 py-2 text-sm font-semibold text-white hover:bg-sky-800 disabled:opacity-60">
        {pending ? "Sending..." : "Send notification"}
      </button>
    </form>
  );
}
