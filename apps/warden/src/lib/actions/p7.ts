"use server";

import { revalidatePath } from "next/cache";
import { reviewClearanceSchema, reviewRenewalSchema } from "@yukti/db";
import { requireWarden } from "@/lib/auth";

export interface P7WardenActionState {
  error?: string;
  success?: string;
}

export async function reviewRenewalAction(
  _prevState: P7WardenActionState,
  formData: FormData
): Promise<P7WardenActionState> {
  const { userId, supabase } = await requireWarden();

  const parsed = reviewRenewalSchema.safeParse({
    renewalId: formData.get("renewalId"),
    studentId: formData.get("studentId"),
    decision: formData.get("decision"),
    wardenNote: formData.get("wardenNote") ?? ""
  });

  if (!parsed.success) {
    return { error: "Invalid renewal review payload." };
  }

  const { error } = await supabase
    .from("renewals")
    .update({
      status: parsed.data.decision,
      warden_note: parsed.data.wardenNote || null,
      reviewed_by: userId,
      reviewed_at: new Date().toISOString()
    })
    .eq("id", parsed.data.renewalId);

  if (error) {
    return { error: "Unable to update renewal request." };
  }

  await supabase.from("audit_logs").insert({
    actor_id: userId,
    actor_role: "warden",
    action: `renewal_${parsed.data.decision}`,
    target_table: "renewals",
    target_id: parsed.data.renewalId,
    metadata: { student_id: parsed.data.studentId }
  });

  await supabase.from("notifications").insert({
    recipient_id: parsed.data.studentId,
    target_role: "direct",
    title: `Hostel renewal ${parsed.data.decision}`,
    body: `Your hostel renewal request has been ${parsed.data.decision}.${parsed.data.wardenNote ? ` Note: ${parsed.data.wardenNote}` : ""}`,
    category: "renewal",
    created_by: userId
  });

  revalidatePath("/warden/renewal");
  return { success: `Renewal marked ${parsed.data.decision}.` };
}

export async function reviewClearanceAction(
  _prevState: P7WardenActionState,
  formData: FormData
): Promise<P7WardenActionState> {
  const { userId, supabase } = await requireWarden();

  const parsed = reviewClearanceSchema.safeParse({
    clearanceId: formData.get("clearanceId"),
    studentId: formData.get("studentId"),
    duesCleared: formData.get("duesCleared") === "on",
    roomInspected: formData.get("roomInspected") === "on",
    keysReturned: formData.get("keysReturned") === "on",
    decision: formData.get("decision"),
    wardenNote: formData.get("wardenNote") ?? ""
  });

  if (!parsed.success) {
    return {
      error: parsed.error.issues[0]?.message ?? "Invalid clearance update."
    };
  }

  const { error } = await supabase
    .from("clearances")
    .update({
      dues_cleared: parsed.data.duesCleared,
      room_inspected: parsed.data.roomInspected,
      keys_returned: parsed.data.keysReturned,
      status: parsed.data.decision,
      warden_note: parsed.data.wardenNote || null,
      reviewed_by: userId,
      reviewed_at:
        parsed.data.decision === "pending" ? null : new Date().toISOString()
    })
    .eq("id", parsed.data.clearanceId);

  if (error) {
    return { error: "Unable to update clearance checklist." };
  }

  await supabase.from("audit_logs").insert({
    actor_id: userId,
    actor_role: "warden",
    action: `clearance_${parsed.data.decision}`,
    target_table: "clearances",
    target_id: parsed.data.clearanceId,
    metadata: {
      student_id: parsed.data.studentId,
      dues_cleared: parsed.data.duesCleared,
      room_inspected: parsed.data.roomInspected,
      keys_returned: parsed.data.keysReturned
    }
  });

  await supabase.from("notifications").insert({
    recipient_id: parsed.data.studentId,
    target_role: "direct",
    title: `Final clearance updated (${parsed.data.decision})`,
    body: `Your final clearance checklist was updated by the warden.${parsed.data.wardenNote ? ` Note: ${parsed.data.wardenNote}` : ""}`,
    category: "clearance",
    created_by: userId
  });

  revalidatePath("/warden/clearance");
  return { success: `Clearance saved (${parsed.data.decision}).` };
}
