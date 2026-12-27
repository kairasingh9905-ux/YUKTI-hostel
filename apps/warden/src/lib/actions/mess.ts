"use server";

import { revalidatePath } from "next/cache";
import { computeIstCutoffIso, upsertMealSchema, wasteLogSchema } from "@yukti/db";
import { requireWarden } from "@/lib/auth";

export interface WardenMessActionState {
  error?: string;
  success?: string;
}

export async function upsertMealAction(
  _prevState: WardenMessActionState,
  formData: FormData
): Promise<WardenMessActionState> {
  const { userId, supabase } = await requireWarden();

  const parsed = upsertMealSchema.safeParse({
    mealDate: formData.get("mealDate"),
    mealType: formData.get("mealType"),
    menuText: formData.get("menuText"),
    isAvailable: formData.get("isAvailable") !== "false"
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid meal details." };
  }

  const cutoffAt = computeIstCutoffIso(parsed.data.mealDate, parsed.data.mealType);

  const { data: meal, error } = await supabase
    .from("meals")
    .upsert(
      {
        meal_date: parsed.data.mealDate,
        meal_type: parsed.data.mealType,
        menu_text: parsed.data.menuText,
        is_available: parsed.data.isAvailable,
        cutoff_at: cutoffAt,
        created_by: userId
      },
      { onConflict: "meal_date,meal_type" }
    )
    .select("id")
    .maybeSingle<{ id: string }>();

  if (error) {
    return { error: "Unable to save meal." };
  }

  await supabase.from("audit_logs").insert({
    actor_id: userId,
    actor_role: "warden",
    action: "meal_upsert",
    target_table: "meals",
    target_id: meal?.id ?? null,
    metadata: {
      meal_date: parsed.data.mealDate,
      meal_type: parsed.data.mealType,
      cutoff_at: cutoffAt
    }
  });

  revalidatePath("/warden/mess");
  revalidatePath("/student/mess");
  return { success: "Meal saved with IST cutoff." };
}

export async function logWasteAction(
  _prevState: WardenMessActionState,
  formData: FormData
): Promise<WardenMessActionState> {
  const { userId, supabase } = await requireWarden();

  const parsed = wasteLogSchema.safeParse({
    mealId: formData.get("mealId"),
    wastedKg: formData.get("wastedKg"),
    notes: formData.get("notes") ?? ""
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid waste log." };
  }

  const { data: log, error } = await supabase
    .from("waste_logs")
    .insert({
      meal_id: parsed.data.mealId,
      wasted_kg: parsed.data.wastedKg,
      notes: parsed.data.notes || null,
      logged_by: userId
    })
    .select("id")
    .maybeSingle<{ id: string }>();

  if (error) {
    return { error: "Unable to log food waste." };
  }

  await supabase.from("audit_logs").insert({
    actor_id: userId,
    actor_role: "warden",
    action: "waste_logged",
    target_table: "waste_logs",
    target_id: log?.id ?? null,
    metadata: { meal_id: parsed.data.mealId, wasted_kg: parsed.data.wastedKg }
  });

  revalidatePath("/warden/mess");
  revalidatePath("/student/mess");
  return { success: `Logged ${parsed.data.wastedKg} kg waste.` };
}
