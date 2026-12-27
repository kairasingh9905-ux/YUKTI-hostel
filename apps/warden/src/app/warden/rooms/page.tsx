import { Badge, Card, EmptyState } from "@yukti/ui";
import { requireWarden } from "@/lib/auth";
import { AssignRoomForm, ReviewPreferenceActions } from "./room-forms";

interface PreferenceRow {
  id: string;
  student_id: string;
  preferred_room_type: string | null;
  preferred_roommate_roll: string | null;
  notes: string | null;
  status: string;
  profiles: { full_name: string; roll_number: string | null } | null;
  hostels: { name: string } | null;
}

export default async function WardenRoomsPage() {
  const { supabase } = await requireWarden();

  const [{ data: preferences }, { data: students }, { data: rooms }] =
    await Promise.all([
      supabase
        .from("room_preferences")
        .select(
          "id, student_id, preferred_room_type, preferred_roommate_roll, notes, status, profiles:student_id(full_name, roll_number), hostels:preferred_hostel_id(name)"
        )
        .order("created_at", { ascending: false })
        .limit(30)
        .returns<PreferenceRow[]>(),
      supabase
        .from("profiles")
        .select("id, full_name, roll_number")
        .eq("role", "student")
        .eq("status", "approved")
        .order("full_name")
        .returns<{ id: string; full_name: string; roll_number: string | null }[]>(),
      supabase
        .from("rooms")
        .select("id, room_number, floor, hostels(name, code)")
        .eq("is_active", true)
        .order("room_number")
        .returns<
          {
            id: string;
            room_number: string;
            floor: number;
            hostels: { name: string; code: string } | null;
          }[]
        >()
    ]);

  return (
    <main className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">
          Rooms &amp; Requests
        </h1>
        <p className="text-sm text-slate-600">
          Review student room preferences and allot rooms.
        </p>
      </div>

      {students && students.length > 0 && rooms && rooms.length > 0 ? (
        <Card title="Assign Room Allocation">
          <AssignRoomForm
            students={students.map((s) => ({
              id: s.id,
              label: `${s.full_name} (${s.roll_number ?? "No roll"})`
            }))}
            rooms={rooms.map((r) => ({
              id: r.id,
              label: `${r.hostels?.name ?? "Hostel"} · Room ${r.room_number}`
            }))}
          />
        </Card>
      ) : null}

      <section className="space-y-3">
        <h2 className="text-lg font-semibold text-slate-900">
          Room Preference Requests
        </h2>
        {!preferences || preferences.length === 0 ? (
          <EmptyState
            title="No room preference requests"
            description="Student room and roommate requests will appear here."
          />
        ) : (
          preferences.map((pref) => (
            <Card key={pref.id}>
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <p className="font-semibold text-slate-900">
                    {pref.profiles?.full_name ?? "Student"} (
                    {pref.profiles?.roll_number ?? "—"})
                  </p>
                  <p className="text-sm text-slate-700">
                    {pref.hostels?.name ?? "Any hostel"} ·{" "}
                    {pref.preferred_room_type ?? "any"} room
                    {pref.preferred_roommate_roll
                      ? ` · Roommate: ${pref.preferred_roommate_roll}`
                      : ""}
                  </p>
                  {pref.notes ? (
                    <p className="mt-1 text-xs text-slate-600">{pref.notes}</p>
                  ) : null}
                </div>
                <Badge
                  tone={
                    pref.status === "approved"
                      ? "success"
                      : pref.status === "rejected"
                        ? "danger"
                        : "warning"
                  }
                >
                  {pref.status}
                </Badge>
              </div>
              {pref.status === "pending" ? (
                <ReviewPreferenceActions
                  preferenceId={pref.id}
                  studentId={pref.student_id}
                />
              ) : null}
            </Card>
          ))
        )}
      </section>
    </main>
  );
}
