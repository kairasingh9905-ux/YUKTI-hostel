"use server";

import { revalidatePath } from "next/cache";
import {
  complaintSchema,
  isMealBeforeCutoff,
  mealResponseSchema,
  messFeedbackSchema
} from "@yukti/db";
import { requireApprovedStudent } from "@/lib/auth";

export interface MessActionState {
  error?: string;
  success?: string;
}

export async function setMealResponseAction(formData: FormData): Promise<void> {
  const { userId, supabase } = await requireApprovedStudent();

  const parsed = mealResponseSchema.safeParse({
    mealId: formData.get("mealId"),
    willEat: formData.get("willEat") === "true"
  });
  if (!parsed.success) return;

  const { data: meal } = await supabase
    .from("meals")
    .select("id, cutoff_at, is_available")
    .eq("id", parsed.data.mealId)
    .maybeSingle<{ id: string; cutoff_at: string; is_available: boolean }>();

  if (!meal || !meal.is_available || !isMealBeforeCutoff(meal.cutoff_at)) {
    return;
  }

  await supabase.from("meal_responses").upsert(
    {
      meal_id: meal.id,
      student_id: userId,
      will_eat: parsed.data.willEat,
      updated_at: new Date().toISOString()
    },
    { onConflict: "meal_id,student_id" }
  );

  revalidatePath("/student/mess");
}

export async function submitMessFeedbackAction(
  _prevState: MessActionState,
  formData: FormData
): Promise<MessActionState> {
  const { userId, supabase } = await requireApprovedStudent();

  const parsed = messFeedbackSchema.safeParse({
    mealId: formData.get("mealId"),
    rating: formData.get("rating"),
    comment: formData.get("comment") ?? ""
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid feedback." };
  }

  const { error } = await supabase.from("mess_feedback").insert({
    meal_id: parsed.data.mealId,
    student_id: userId,
    rating: parsed.data.rating,
    comment: parsed.data.comment || null
  });

  if (error) {
    return { error: "You have already rated this meal or rating failed." };
  }

  revalidatePath("/student/mess");
  return { success: "Quality rating submitted." };
}

export async function submitMessComplaintAction(
  _prevState: MessActionState,
  formData: FormData
): Promise<MessActionState> {
  const { userId, supabase } = await requireApprovedStudent();

  const parsed = complaintSchema.safeParse({
    category: "mess",
    subject: formData.get("subject"),
    description: formData.get("description"),
    priority: formData.get("priority") ?? "normal"
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid complaint." };
  }

  const { error } = await supabase.from("complaints").insert({
    student_id: userId,
    category: "mess",
    subject: parsed.data.subject,
    description: parsed.data.description,
    priority: parsed.data.priority,
    status: "open"
  });

  if (error) {
    return { error: "Unable to submit mess complaint." };
  }

  revalidatePath("/student/mess");
  revalidatePath("/student/hostel");
  return { success: "Mess complaint submitted." };
}
