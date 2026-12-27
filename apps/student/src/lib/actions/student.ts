"use server";

import { revalidatePath } from "next/cache";
import {
  complaintSchema,
  roomPreferenceSchema,
  updateProfileSchema
} from "@yukti/db";
import { requireApprovedStudent } from "@/lib/auth";

export interface StudentActionState {
  error?: string;
  success?: string;
  fieldErrors?: Record<string, string>;
}

function collectFieldErrors(
  issues: { path: (string | number)[]; message: string }[]
): Record<string, string> {
  const out: Record<string, string> = {};
  for (const issue of issues) {
    const key = String(issue.path[0] ?? "form");
    if (!out[key]) out[key] = issue.message;
  }
  return out;
}

export async function updateProfileAction(
  _prevState: StudentActionState,
  formData: FormData
): Promise<StudentActionState> {
  const { userId, supabase } = await requireApprovedStudent();

  const parsed = updateProfileSchema.safeParse({
    phone: formData.get("phone"),
    course: formData.get("course"),
    branch: formData.get("branch"),
    year: formData.get("year")
  });

  if (!parsed.success) {
    return {
      error: "Please fix the highlighted fields.",
      fieldErrors: collectFieldErrors(parsed.error.issues)
    };
  }

  // Explicitly allowlist editable fields only.
  const { error } = await supabase
    .from("profiles")
    .update({
      phone: parsed.data.phone,
      course: parsed.data.course,
      branch: parsed.data.branch,
      year: parsed.data.year
    })
    .eq("id", userId);

  if (error) {
    return { error: "Unable to update profile. Please try again." };
  }

  revalidatePath("/student/profile");
  return { success: "Profile updated." };
}

export async function submitComplaintAction(
  _prevState: StudentActionState,
  formData: FormData
): Promise<StudentActionState> {
  const { userId, supabase } = await requireApprovedStudent();

  const parsed = complaintSchema.safeParse({
    category: formData.get("category"),
    subject: formData.get("subject"),
    description: formData.get("description"),
    priority: formData.get("priority") ?? "normal"
  });

  if (!parsed.success) {
    return {
      error: "Please fix the highlighted fields.",
      fieldErrors: collectFieldErrors(parsed.error.issues)
    };
  }

  const { error } = await supabase.from("complaints").insert({
    student_id: userId,
    category: parsed.data.category,
    subject: parsed.data.subject,
    description: parsed.data.description,
    priority: parsed.data.priority,
    status: "open"
  });

  if (error) {
    return { error: "Unable to submit query or complaint." };
  }

  revalidatePath("/student/hostel");
  revalidatePath("/student");
  return { success: "Submitted successfully." };
}

export async function submitRoomPreferenceAction(
  _prevState: StudentActionState,
  formData: FormData
): Promise<StudentActionState> {
  const { userId, supabase } = await requireApprovedStudent();

  const parsed = roomPreferenceSchema.safeParse({
    preferredHostelId: formData.get("preferredHostelId") ?? "",
    preferredRoomType: formData.get("preferredRoomType"),
    preferredRoommateRoll: formData.get("preferredRoommateRoll") ?? "",
    notes: formData.get("notes") ?? ""
  });

  if (!parsed.success) {
    return {
      error: "Please fix the highlighted fields.",
      fieldErrors: collectFieldErrors(parsed.error.issues)
    };
  }

  const { error } = await supabase.from("room_preferences").insert({
    student_id: userId,
    preferred_hostel_id: parsed.data.preferredHostelId || null,
    preferred_room_type: parsed.data.preferredRoomType,
    preferred_roommate_roll: parsed.data.preferredRoommateRoll || null,
    notes: parsed.data.notes || null,
    status: "pending"
  });

  if (error) {
    return { error: "Unable to save room preference request." };
  }

  revalidatePath("/student/room");
  return { success: "Room preference request submitted." };
}

export async function markNotificationReadAction(
  formData: FormData
): Promise<void> {
  const { userId, supabase } = await requireApprovedStudent();
  const notificationId = String(formData.get("notificationId") ?? "").trim();
  if (!notificationId) return;

  await supabase.from("notification_reads").upsert(
    {
      notification_id: notificationId,
      user_id: userId
    },
    { onConflict: "notification_id,user_id" }
  );

  revalidatePath("/student/notifications");
  revalidatePath("/student");
}
