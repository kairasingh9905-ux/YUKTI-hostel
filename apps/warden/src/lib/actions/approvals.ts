"use server";

import { revalidatePath } from "next/cache";
import { approvalDecisionSchema } from "@yukti/db";
import { requireWarden } from "@/lib/auth";

export interface ApprovalActionState {
  error?: string;
  success?: string;
}

export async function decideAccountAction(
  _prevState: ApprovalActionState,
  formData: FormData
): Promise<ApprovalActionState> {
  const { userId, supabase } = await requireWarden();

  const parsed = approvalDecisionSchema.safeParse({
    studentId: formData.get("studentId"),
    decision: formData.get("decision"),
    rejectionReason: formData.get("rejectionReason") ?? undefined
  });

  if (!parsed.success) {
    return {
      error: parsed.error.issues[0]?.message ?? "Invalid decision payload."
    };
  }

  const { studentId, decision, rejectionReason } = parsed.data;
  const now = new Date().toISOString();

  const { data: updated, error: updateError } = await supabase
    .from("profiles")
    .update({
      status: decision,
      approved_by: userId,
      approved_at: now,
      rejection_reason: decision === "rejected" ? rejectionReason ?? null : null
    })
    .eq("id", studentId)
    .eq("role", "student")
    .eq("status", "pending")
    .select("id, full_name")
    .maybeSingle<{ id: string; full_name: string }>();

  if (updateError || !updated) {
    return { error: "Unable to update account. It may already be processed." };
  }

  await supabase.from("audit_logs").insert({
    actor_id: userId,
    actor_role: "warden",
    action: `account_${decision}`,
    target_table: "profiles",
    target_id: studentId,
    metadata: {
      rejection_reason: decision === "rejected" ? rejectionReason ?? null : null
    }
  });

  await supabase.from("notifications").insert({
    recipient_id: studentId,
    target_role: "direct",
    title:
      decision === "approved" ? "Account approved" : "Account request rejected",
    body:
      decision === "approved"
        ? "Your hostel account has been approved. You can now access the student portal."
        : `Your hostel account request was rejected. Reason: ${rejectionReason}`,
    category: "account",
    created_by: userId
  });

  revalidatePath("/warden/approvals");
  return {
    success: `${updated.full_name} has been ${decision}.`
  };
}
