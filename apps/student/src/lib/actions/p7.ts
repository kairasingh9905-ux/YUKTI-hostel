"use server";

import { revalidatePath } from "next/cache";
import { clearanceRequestSchema, renewalRequestSchema } from "@yukti/db";
import { requireApprovedStudent } from "@/lib/auth";

export interface P7StudentActionState {
  error?: string;
  success?: string;
}

export async function submitRenewalAction(
  _prevState: P7StudentActionState,
  formData: FormData
): Promise<P7StudentActionState> {
  const { userId, supabase } = await requireApprovedStudent();

  const parsed = renewalRequestSchema.safeParse({
    academicYear: formData.get("academicYear"),
    semester: formData.get("semester"),
    preferredHostelId: formData.get("preferredHostelId") ?? ""
  });

  if (!parsed.success) {
    return {
      error: parsed.error.issues[0]?.message ?? "Invalid renewal request."
    };
  }

  const { error } = await supabase.from("renewals").insert({
    student_id: userId,
    academic_year: parsed.data.academicYear,
    semester: parsed.data.semester,
    preferred_hostel_id: parsed.data.preferredHostelId || null,
    status: "pending"
  });

  if (error) {
    return { error: "Unable to submit renewal request." };
  }

  revalidatePath("/student/renewal");
  return { success: "Hostel renewal request submitted." };
}

export async function submitClearanceAction(
  _prevState: P7StudentActionState,
  formData: FormData
): Promise<P7StudentActionState> {
  const { userId, supabase } = await requireApprovedStudent();

  const parsed = clearanceRequestSchema.safeParse({
    academicYear: formData.get("academicYear"),
    reason: formData.get("reason")
  });

  if (!parsed.success) {
    return {
      error: parsed.error.issues[0]?.message ?? "Invalid clearance request."
    };
  }

  const { error } = await supabase.from("clearances").insert({
    student_id: userId,
    academic_year: parsed.data.academicYear,
    reason: parsed.data.reason,
    dues_cleared: false,
    room_inspected: false,
    keys_returned: false,
    status: "pending"
  });

  if (error) {
    return { error: "Unable to submit clearance request." };
  }

  revalidatePath("/student/clearance");
  return { success: "Final clearance request submitted." };
}
