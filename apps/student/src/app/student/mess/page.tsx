import { formatIstDateTime, isMealBeforeCutoff } from "@yukti/db";
import { Badge, Card, EmptyState } from "@yukti/ui";
import { setMealResponseAction } from "@/lib/actions/mess";
import { requireApprovedStudent } from "@/lib/auth";
import { MessComplaintForm, MessFeedbackForm } from "./mess-forms";

interface MealRow {
  id: string;
  meal_date: string;
  meal_type: string;
  menu_text: string;
  is_available: boolean;
  cutoff_at: string;
}

interface ResponseRow {
  meal_id: string;
  will_eat: boolean;
}

interface WasteRow {
  id: string;
  wasted_kg: number;
  notes: string | null;
  created_at: string;
  meals: { meal_date: string; meal_type: string } | null;
}

export default async function StudentMessPage() {
  const { userId, supabase } = await requireApprovedStudent();

  const [{ data: meals }, { data: responses }, { data: feedback }, { data: wasteLogs }] =
    await Promise.all([
      supabase
        .from("meals")
        .select("id, meal_date, meal_type, menu_text, is_available, cutoff_at")
        .order("meal_date", { ascending: false })
        .limit(12)
        .returns<MealRow[]>(),
      supabase
        .from("meal_responses")
        .select("meal_id, will_eat")
        .eq("student_id", userId)
        .returns<ResponseRow[]>(),
      supabase
        .from("mess_feedback")
        .select("meal_id")
        .eq("student_id", userId)
        .returns<{ meal_id: string }[]>(),
      supabase
        .from("waste_logs")
        .select("id, wasted_kg, notes, created_at, meals(meal_date, meal_type)")
        .order("created_at", { ascending: false })
        .limit(10)
        .returns<WasteRow[]>()
    ]);

  const responseMap = new Map(
    (responses ?? []).map((r) => [r.meal_id, r.will_eat])
  );
  const ratedSet = new Set((feedback ?? []).map((f) => f.meal_id));

  return (
    <main className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Mess</h1>
        <p className="text-sm text-slate-600">
          Cutoffs (IST): Breakfast 9:00 PM previous day · Lunch 9:00 AM · Dinner
          3:00 PM.
        </p>
      </div>

      <section className="space-y-3">
        <h2 className="text-lg font-semibold text-slate-900">
          Meals &amp; Attendance
        </h2>
        {!meals || meals.length === 0 ? (
          <EmptyState
            title="No meals published yet"
            description="Daily meals will appear here once posted by the warden."
          />
        ) : (
          meals.map((meal) => {
            const open = meal.is_available && isMealBeforeCutoff(meal.cutoff_at);
            const myChoice = responseMap.get(meal.id);
            const alreadyRated = ratedSet.has(meal.id);

            return (
              <Card key={meal.id}>
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="text-base font-semibold capitalize text-slate-900">
                      {meal.meal_date} · {meal.meal_type}
                    </p>
                    <p className="mt-1 text-sm text-slate-700">
                      {meal.menu_text}
                    </p>
                    <p className="mt-1 text-xs text-slate-500">
                      Cutoff (IST): {formatIstDateTime(meal.cutoff_at)}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge tone={open ? "success" : "neutral"}>
                      {open ? "Open" : "Cutoff passed"}
                    </Badge>
                    {myChoice !== undefined ? (
                      <Badge tone={myChoice ? "info" : "warning"}>
                        {myChoice ? "Eating" : "Skipping"}
                      </Badge>
                    ) : (
                      <Badge tone="warning">No response</Badge>
                    )}
                  </div>
                </div>

                {open ? (
                  <div className="mt-3 flex flex-wrap gap-2">
                    <form action={setMealResponseAction}>
                      <input type="hidden" name="mealId" value={meal.id} />
                      <input type="hidden" name="willEat" value="true" />
                      <button
                        type="submit"
                        className="rounded-lg bg-emerald-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-800"
                      >
                        Will eat
                      </button>
                    </form>
                    <form action={setMealResponseAction}>
                      <input type="hidden" name="mealId" value={meal.id} />
                      <input type="hidden" name="willEat" value="false" />
                      <button
                        type="submit"
                        className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-50"
                      >
                        Skip meal
                      </button>
                    </form>
                  </div>
                ) : null}

                {alreadyRated ? (
                  <p className="mt-3 text-xs text-emerald-700">
                    Quality rating submitted.
                  </p>
                ) : (
                  <MessFeedbackForm mealId={meal.id} />
                )}
              </Card>
            );
          })
        )}
      </section>

      <Card title="Mess Complaint">
        <MessComplaintForm />
      </Card>

      <section className="space-y-3">
        <h2 className="text-lg font-semibold text-slate-900">
          Daily Food Waste Log (kg)
        </h2>
        {!wasteLogs || wasteLogs.length === 0 ? (
          <EmptyState
            title="No food waste entries yet"
            description="Warden-recorded food waste measurements will appear here."
          />
        ) : (
          <div className="grid gap-3 sm:grid-cols-2">
            {wasteLogs.map((w) => (
              <Card key={w.id}>
                <div className="flex items-center justify-between gap-2">
                  <p className="text-sm font-medium capitalize text-slate-900">
                    {w.meals?.meal_date ?? "—"} · {w.meals?.meal_type ?? "meal"}
                  </p>
                  <Badge tone="info">{w.wasted_kg} kg</Badge>
                </div>
                {w.notes ? (
                  <p className="mt-1 text-xs text-slate-600">{w.notes}</p>
                ) : null}
              </Card>
            ))}
          </div>
        )}
      </section>
    </main>
  );
}
