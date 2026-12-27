import { formatIstDateTime, getTodayIstDate } from "@yukti/db";
import { Badge, Card, EmptyState } from "@yukti/ui";
import { requireWarden } from "@/lib/auth";
import { MealForm, WasteLogForm } from "./mess-warden-forms";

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
  student_id: string;
  will_eat: boolean;
}

interface FeedbackRow {
  id: string;
  meal_id: string;
  rating: number;
  comment: string | null;
  created_at: string;
}

interface ComplaintRow {
  id: string;
  subject: string;
  description: string;
  status: string;
  created_at: string;
}

interface WasteRow {
  id: string;
  meal_id: string;
  wasted_kg: number;
  notes: string | null;
  created_at: string;
}

export default async function WardenMessPage() {
  const { supabase } = await requireWarden();
  const todayIst = getTodayIstDate();

  const [
    { data: meals },
    { data: approvedStudents },
    { data: responses },
    { data: feedback },
    { data: wasteLogs },
    { data: messComplaints }
  ] = await Promise.all([
    supabase
      .from("meals")
      .select("id, meal_date, meal_type, menu_text, is_available, cutoff_at")
      .order("meal_date", { ascending: false })
      .limit(12)
      .returns<MealRow[]>(),
    supabase
      .from("profiles")
      .select("id, full_name, roll_number")
      .eq("role", "student")
      .eq("status", "approved")
      .returns<{ id: string; full_name: string; roll_number: string | null }[]>(),
    supabase
      .from("meal_responses")
      .select("meal_id, student_id, will_eat")
      .returns<ResponseRow[]>(),
    supabase
      .from("mess_feedback")
      .select("id, meal_id, rating, comment, created_at")
      .order("created_at", { ascending: false })
      .limit(30)
      .returns<FeedbackRow[]>(),
    supabase
      .from("waste_logs")
      .select("id, meal_id, wasted_kg, notes, created_at")
      .order("created_at", { ascending: false })
      .limit(15)
      .returns<WasteRow[]>(),
    supabase
      .from("complaints")
      .select("id, subject, description, status, created_at")
      .eq("category", "mess")
      .order("created_at", { ascending: false })
      .limit(15)
      .returns<ComplaintRow[]>()
  ]);

  const students = approvedStudents ?? [];
  const totalStudents = students.length;

  return (
    <main className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Mess Management</h1>
        <p className="text-sm text-slate-600">
          Publish daily meals (auto IST cutoffs), monitor headcounts &amp;
          non-responses, ratings, complaints, and daily food waste (kg).
        </p>
      </div>

      <Card title="Add / Update Meal">
        <MealForm defaultDate={todayIst} />
      </Card>

      {meals && meals.length > 0 ? (
        <Card title="Log Daily Food Waste (kg)">
          <WasteLogForm
            meals={meals.map((m) => ({
              id: m.id,
              label: `${m.meal_date} · ${m.meal_type}`
            }))}
          />
        </Card>
      ) : null}

      <section className="space-y-3">
        <h2 className="text-lg font-semibold text-slate-900">
          Headcounts &amp; Non-Responses
        </h2>
        {!meals || meals.length === 0 ? (
          <EmptyState
            title="No meals published"
            description="Create a meal above to start collecting headcounts."
          />
        ) : (
          meals.map((meal) => {
            const mealRes = (responses ?? []).filter((r) => r.meal_id === meal.id);
            const eating = mealRes.filter((r) => r.will_eat).length;
            const skipping = mealRes.filter((r) => !r.will_eat).length;
            const respondedIds = new Set(mealRes.map((r) => r.student_id));
            const nonRespondents = students.filter((s) => !respondedIds.has(s.id));
            const nonResponseCount = Math.max(0, totalStudents - mealRes.length);

            const mealRatings = (feedback ?? []).filter(
              (f) => f.meal_id === meal.id
            );
            const avgRating =
              mealRatings.length > 0
                ? (
                    mealRatings.reduce((acc, f) => acc + f.rating, 0) /
                    mealRatings.length
                  ).toFixed(1)
                : null;

            const mealWaste = (wasteLogs ?? []).filter(
              (w) => w.meal_id === meal.id
            );

            return (
              <Card key={meal.id}>
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h3 className="text-base font-semibold capitalize text-slate-900">
                      {meal.meal_date} · {meal.meal_type}
                    </h3>
                    <p className="text-sm text-slate-700">{meal.menu_text}</p>
                    <p className="mt-1 text-xs text-slate-500">
                      Cutoff (IST): {formatIstDateTime(meal.cutoff_at)}
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <Badge tone="success">Eating: {eating}</Badge>
                    <Badge tone="neutral">Skipping: {skipping}</Badge>
                    <Badge tone="warning">
                      Non-responses: {nonResponseCount}
                    </Badge>
                    {avgRating ? (
                      <Badge tone="info">Avg rating: {avgRating}/5</Badge>
                    ) : null}
                  </div>
                </div>

                {nonRespondents.length > 0 ? (
                  <p className="mt-3 text-xs text-slate-600">
                    <span className="font-medium">No response yet:</span>{" "}
                    {nonRespondents
                      .slice(0, 10)
                      .map((s) => s.roll_number ?? s.full_name)
                      .join(", ")}
                    {nonRespondents.length > 10
                      ? ` (+${nonRespondents.length - 10} more)`
                      : ""}
                  </p>
                ) : null}

                {mealWaste.length > 0 ? (
                  <p className="mt-2 text-xs text-slate-700">
                    <span className="font-medium">Food waste logged:</span>{" "}
                    {mealWaste.map((w) => `${w.wasted_kg} kg`).join(", ")}
                  </p>
                ) : null}
              </Card>
            );
          })
        )}
      </section>

      <section className="space-y-3">
        <h2 className="text-lg font-semibold text-slate-900">
          Mess Complaints
        </h2>
        {!messComplaints || messComplaints.length === 0 ? (
          <EmptyState
            title="No mess complaints"
            description="Student mess complaints will appear here."
          />
        ) : (
          messComplaints.map((c) => (
            <Card key={c.id}>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="font-semibold text-slate-900">{c.subject}</p>
                <Badge tone="info">{c.status}</Badge>
              </div>
              <p className="mt-1 text-sm text-slate-700">{c.description}</p>
            </Card>
          ))
        )}
      </section>
    </main>
  );
}
