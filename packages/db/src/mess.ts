export type MessMealType = "breakfast" | "lunch" | "dinner";

/**
 * Returns today's date string (YYYY-MM-DD) in India Standard Time (Asia/Kolkata).
 */
export function getTodayIstDate(now: Date = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit"
  }).format(now);
}

/**
 * Computes the IST (+05:30) cutoff timestamp as an ISO UTC string:
 * - breakfast: 21:00 (9 pm) previous day IST
 * - lunch:     09:00 (9 am) same day IST
 * - dinner:    15:00 (3 pm) same day IST
 */
export function computeIstCutoffIso(
  mealDate: string,
  mealType: MessMealType
): string {
  const parts = mealDate.split("-").map(Number);
  const year = parts[0] ?? 1970;
  const month = parts[1] ?? 1;
  const day = parts[2] ?? 1;

  if (mealType === "breakfast") {
    const prev = new Date(Date.UTC(year, month - 1, day - 1));
    const py = prev.getUTCFullYear();
    const pm = String(prev.getUTCMonth() + 1).padStart(2, "0");
    const pd = String(prev.getUTCDate()).padStart(2, "0");
    return new Date(`${py}-${pm}-${pd}T21:00:00+05:30`).toISOString();
  }

  if (mealType === "lunch") {
    return new Date(`${mealDate}T09:00:00+05:30`).toISOString();
  }

  return new Date(`${mealDate}T15:00:00+05:30`).toISOString();
}

export function isMealBeforeCutoff(
  cutoffAt: string,
  now: Date = new Date()
): boolean {
  return now.getTime() < new Date(cutoffAt).getTime();
}

export function formatIstDateTime(iso: string): string {
  return new Intl.DateTimeFormat("en-IN", {
    timeZone: "Asia/Kolkata",
    dateStyle: "medium",
    timeStyle: "short"
  }).format(new Date(iso));
}
