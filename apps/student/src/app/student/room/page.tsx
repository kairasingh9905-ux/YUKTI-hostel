import { Badge, Card, EmptyState } from "@yukti/ui";
import { requireApprovedStudent } from "@/lib/auth";
import { RoomPreferenceForm } from "./room-preference-form";

interface AllocationRow {
  academic_year: string;
  semester: number | null;
  allocated_from: string;
  hostels: { name: string; code: string } | null;
  rooms: { room_number: string; floor: number; capacity: number } | null;
}

interface PreferenceRow {
  id: string;
  preferred_room_type: string | null;
  preferred_roommate_roll: string | null;
  notes: string | null;
  status: string;
  warden_note: string | null;
  created_at: string;
  hostels: { name: string } | null;
}

export default async function StudentRoomPage() {
  const { userId, supabase } = await requireApprovedStudent();

  const [{ data: allocation }, { data: hostels }, { data: preferences }] =
    await Promise.all([
      supabase
        .from("allocations")
        .select(
          "academic_year, semester, allocated_from, hostels(name, code), rooms(room_number, floor, capacity)"
        )
        .eq("student_id", userId)
        .eq("is_active", true)
        .maybeSingle<AllocationRow>(),
      supabase
        .from("hostels")
        .select("id, name, code")
        .order("name")
        .returns<{ id: string; name: string; code: string }[]>(),
      supabase
        .from("room_preferences")
        .select(
          "id, preferred_room_type, preferred_roommate_roll, notes, status, warden_note, created_at, hostels:preferred_hostel_id(name)"
        )
        .eq("student_id", userId)
        .order("created_at", { ascending: false })
        .limit(10)
        .returns<PreferenceRow[]>()
    ]);

  return (
    <main className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">
          My Room &amp; Preferences
        </h1>
        <p className="text-sm text-slate-600">
          View your current allotment and submit room or roommate preferences.
        </p>
      </div>

      <Card title="Current Room Allocation">
        {allocation?.hostels && allocation?.rooms ? (
          <dl className="grid gap-4 text-sm sm:grid-cols-3">
            <div>
              <dt className="text-slate-500">Hostel</dt>
              <dd className="font-semibold text-slate-900">
                {allocation.hostels.name} ({allocation.hostels.code})
              </dd>
            </div>
            <div>
              <dt className="text-slate-500">Room</dt>
              <dd className="font-semibold text-slate-900">
                {allocation.rooms.room_number} (Floor {allocation.rooms.floor})
              </dd>
            </div>
            <div>
              <dt className="text-slate-500">Academic year</dt>
              <dd className="font-semibold text-slate-900">
                {allocation.academic_year}
              </dd>
            </div>
          </dl>
        ) : (
          <p className="text-sm text-slate-600">
            No active room allocation yet. Submit your preference below.
          </p>
        )}
      </Card>

      <Card title="Submit Room / Roommate Preference">
        <RoomPreferenceForm hostels={hostels ?? []} />
      </Card>

      <section className="space-y-3">
        <h2 className="text-lg font-semibold text-slate-900">
          Previous Requests
        </h2>
        {!preferences || preferences.length === 0 ? (
          <EmptyState
            title="No room preference requests"
            description="Your submitted room and roommate preferences will appear here."
          />
        ) : (
          preferences.map((pref) => (
            <Card key={pref.id}>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-sm font-semibold text-slate-900">
                  {pref.hostels?.name ?? "Any hostel"} ·{" "}
                  {pref.preferred_room_type ?? "any"} room
                </p>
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
              {pref.preferred_roommate_roll ? (
                <p className="mt-1 text-sm text-slate-700">
                  Roommate roll no.: {pref.preferred_roommate_roll}
                </p>
              ) : null}
              {pref.notes ? (
                <p className="mt-1 text-sm text-slate-600">{pref.notes}</p>
              ) : null}
              {pref.warden_note ? (
                <p className="mt-2 rounded bg-slate-50 px-3 py-1.5 text-xs text-slate-700">
                  Warden note: {pref.warden_note}
                </p>
              ) : null}
            </Card>
          ))
        )}
      </section>
    </main>
  );
}
