"use client";

import { useActionState } from "react";
import { USER_ROLES } from "@yukti/db";
import { assignRoleAction, type RoleActionState } from "@/lib/actions/roles";

const INITIAL_STATE: RoleActionState = {};

export function RoleAssignForm({
  userId,
  currentRole
}: {
  userId: string;
  currentRole: string;
}) {
  const [state, action, pending] = useActionState(assignRoleAction, INITIAL_STATE);

  return (
    <form action={action} className="flex flex-wrap items-center gap-2">
      <input type="hidden" name="userId" value={userId} />
      <select
        name="role"
        defaultValue={currentRole}
        aria-label="Select role"
        className="rounded border border-slate-300 bg-white px-2.5 py-1 text-xs text-slate-900"
      >
        {USER_ROLES.map((r) => (
          <option key={r} value={r}>
            {r}
          </option>
        ))}
      </select>
      <button
        type="submit"
        disabled={pending}
        className="rounded bg-sky-700 px-3 py-1 text-xs font-semibold text-white hover:bg-sky-800 disabled:opacity-60"
      >
        {pending ? "Saving..." : "Update role"}
      </button>
      {state.error ? <span className="text-xs text-rose-700">{state.error}</span> : null}
      {state.success ? <span className="text-xs text-emerald-700">{state.success}</span> : null}
    </form>
  );
}
