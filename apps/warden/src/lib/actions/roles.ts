"use server";

import { revalidatePath } from "next/cache";
import { assignRoleSchema } from "@yukti/db";
import { requireAdmin } from "@/lib/auth";

export interface RoleActionState {
  error?: string;
  success?: string;
}

export async function assignRoleAction(
  _prevState: RoleActionState,
  formData: FormData
): Promise<RoleActionState> {
  const { userId: adminId, supabase } = await requireAdmin();

  const parsed = assignRoleSchema.safeParse({
    userId: formData.get("userId"),
    role: formData.get("role")
  });

  if (!parsed.success) {
    return { error: "Invalid user or role." };
  }

  const { error } = await supabase
    .from("profiles")
    .update({ role: parsed.data.role })
    .eq("id", parsed.data.userId);

  if (error) {
    return { error: "Unable to update role. Only admins can assign roles." };
  }

  await supabase.from("audit_logs").insert({
    actor_id: adminId,
    actor_role: "admin",
    action: "role_assigned",
    target_table: "profiles",
    target_id: parsed.data.userId,
    metadata: { new_role: parsed.data.role }
  });

  await supabase.from("notifications").insert({
    recipient_id: parsed.data.userId,
    target_role: "direct",
    title: "Account role updated",
    body: `Your account role has been updated to ${parsed.data.role}.`,
    category: "account",
    created_by: adminId
  });

  revalidatePath("/warden/roles");
  return { success: `Role updated to ${parsed.data.role}.` };
}
