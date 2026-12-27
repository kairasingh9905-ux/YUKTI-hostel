import { Badge, Card, EmptyState } from "@yukti/ui";
import { requireAdmin } from "@/lib/auth";
import { RoleAssignForm } from "./role-form";

interface UserRow {
  id: string;
  full_name: string;
  email: string;
  roll_number: string | null;
  role: string;
  status: string;
}

export default async function WardenRolesPage() {
  const { supabase } = await requireAdmin();

  const { data: users } = await supabase
    .from("profiles")
    .select("id, full_name, email, roll_number, role, status")
    .order("created_at", { ascending: false })
    .limit(100)
    .returns<UserRow[]>();

  return (
    <main className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Role Management</h1>
        <p className="text-sm text-slate-600">
          Admin-only console to assign roles (`student`, `warden`,
          `mess_manager`, `guard`, `accountant`, `admin`).
        </p>
      </div>

      {!users || users.length === 0 ? (
        <EmptyState title="No users found" description="Users will appear here once registered." />
      ) : (
        <div className="space-y-3">
          {users.map((u) => (
            <Card key={u.id}>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="font-semibold text-slate-900">{u.full_name}</p>
                  <p className="text-xs text-slate-600">
                    {u.email}
                    {u.roll_number ? ` · ${u.roll_number}` : ""}
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-3">
                  <Badge tone={u.status === "approved" ? "success" : "warning"}>
                    {u.status}
                  </Badge>
                  <RoleAssignForm userId={u.id} currentRole={u.role} />
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}
    </main>
  );
}
