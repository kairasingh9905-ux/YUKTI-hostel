/**
 * Idempotent demo seed script for Yukti AI.
 * Run with: pnpm seed
 * Requires NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SECRET_KEY in environment.
 */
import { createClient } from "@supabase/supabase-js";

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL;
const SUPABASE_SECRET_KEY = process.env.SUPABASE_SECRET_KEY;

if (!SUPABASE_URL || !SUPABASE_SECRET_KEY) {
  console.error(
    "Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SECRET_KEY. Load .env.local before running pnpm seed."
  );
  process.exit(1);
}

const admin = createClient(SUPABASE_URL, SUPABASE_SECRET_KEY, {
  auth: { persistSession: false, autoRefreshToken: false }
});

const DEMO_USERS = [
  {
    email: "warden@yukti.test",
    password: "YuktiWarden#2026",
    fullName: "Dr. Meera Verma",
    role: "warden" as const,
    status: "approved" as const,
    rollNumber: null
  },
  {
    email: "aarav@yukti.test",
    password: "YuktiStudent#2026",
    fullName: "Aarav Sharma",
    role: "student" as const,
    status: "approved" as const,
    rollNumber: "YK2026001"
  },
  {
    email: "diya@yukti.test",
    password: "YuktiStudent#2026",
    fullName: "Diya Patel",
    role: "student" as const,
    status: "approved" as const,
    rollNumber: "YK2026002"
  },
  {
    email: "kabir@yukti.test",
    password: "YuktiStudent#2026",
    fullName: "Kabir Singh",
    role: "student" as const,
    status: "pending" as const,
    rollNumber: "YK2026003"
  }
];

async function upsertDemoUser(user: (typeof DEMO_USERS)[number]): Promise<string> {
  const { data: listData, error: listError } = await admin.auth.admin.listUsers();
  if (listError) throw listError;

  const existing = listData.users.find(
    (u) => u.email?.toLowerCase() === user.email.toLowerCase()
  );

  let userId = existing?.id;
  if (!userId) {
    const { data, error } = await admin.auth.admin.createUser({
      email: user.email,
      password: user.password,
      email_confirm: true,
      user_metadata: {
        full_name: user.fullName,
        roll_number: user.rollNumber ?? undefined
      }
    });
    if (error) throw error;
    userId = data.user.id;
  }

  // Trigger always sets student/pending; seed elevates demo warden/approved accounts via service_role.
  const { error: profileError } = await admin
    .from("profiles")
    .update({
      role: user.role,
      status: user.status,
      full_name: user.fullName,
      roll_number: user.rollNumber,
      approved_at: user.status === "approved" ? new Date().toISOString() : null
    })
    .eq("id", userId);

  if (profileError) throw profileError;
  return userId;
}

async function ensureSingleRow(
  table: string,
  studentId: string,
  payload: Record<string, unknown>
) {
  const { count } = await admin
    .from(table)
    .select("id", { count: "exact", head: true })
    .eq("student_id", studentId);
  if ((count ?? 0) === 0) {
    const { error } = await admin.from(table).insert(payload);
    if (error) throw error;
  }
}

async function main() {
  console.log("Seeding demo accounts...");
  const ids: Record<string, string> = {};
  for (const user of DEMO_USERS) {
    ids[user.email] = await upsertDemoUser(user);
    console.log(`  OK: ${user.email} (${user.role}/${user.status})`);
  }

  const wardenId = ids["warden@yukti.test"]!;
  const aaravId = ids["aarav@yukti.test"]!;
  const diyaId = ids["diya@yukti.test"]!;

  console.log("Seeding hostels & rooms...");
  const { data: hostels, error: hostelError } = await admin
    .from("hostels")
    .upsert(
      [
        { name: "Raman Hostel", code: "RMN", gender_type: "boys", total_floors: 3 },
        { name: "Sarojini Hostel", code: "SRJ", gender_type: "girls", total_floors: 3 }
      ],
      { onConflict: "code" }
    )
    .select("id, code");
  if (hostelError) throw hostelError;

  const raman = hostels.find((h) => h.code === "RMN")!;
  const sarojini = hostels.find((h) => h.code === "SRJ")!;

  const { data: rooms, error: roomError } = await admin
    .from("rooms")
    .upsert(
      [
        { hostel_id: raman.id, room_number: "101", floor: 1, capacity: 2 },
        { hostel_id: raman.id, room_number: "102", floor: 1, capacity: 2 },
        { hostel_id: sarojini.id, room_number: "201", floor: 2, capacity: 2 }
      ],
      { onConflict: "hostel_id,room_number" }
    )
    .select("id, hostel_id, room_number");
  if (roomError) throw roomError;

  const room101 = rooms.find((r) => r.room_number === "101")!;
  const room201 = rooms.find((r) => r.room_number === "201")!;

  await admin
    .from("profiles")
    .update({ hostel_id: raman.id, room_id: room101.id })
    .eq("id", aaravId);

  await admin
    .from("profiles")
    .update({ hostel_id: sarojini.id, room_id: room201.id })
    .eq("id", diyaId);

  console.log("Seeding allocations & sample student-owned rows...");
  await ensureSingleRow("allocations", aaravId, {
    student_id: aaravId,
    hostel_id: raman.id,
    room_id: room101.id,
    academic_year: "2026-27",
    semester: 1,
    is_active: true,
    allocated_by: wardenId
  });
  await ensureSingleRow("allocations", diyaId, {
    student_id: diyaId,
    hostel_id: sarojini.id,
    room_id: room201.id,
    academic_year: "2026-27",
    semester: 1,
    is_active: true,
    allocated_by: wardenId
  });

  await ensureSingleRow("room_preferences", aaravId, {
    student_id: aaravId,
    preferred_hostel_id: raman.id,
    preferred_room_type: "double",
    notes: "Prefer ground or first floor"
  });
  await ensureSingleRow("room_preferences", diyaId, {
    student_id: diyaId,
    preferred_hostel_id: sarojini.id,
    preferred_room_type: "double",
    notes: "Quiet study wing"
  });

  await ensureSingleRow("complaints", aaravId, {
    student_id: aaravId,
    category: "maintenance",
    subject: "Tube light flickering in room 101",
    description: "The main tube light flickers continuously in the evening.",
    priority: "normal"
  });
  await ensureSingleRow("complaints", diyaId, {
    student_id: diyaId,
    category: "hostel",
    subject: "Water cooler filter check",
    description: "Second floor water cooler needs routine filter replacement.",
    priority: "low"
  });

  await ensureSingleRow("fees", aaravId, {
    student_id: aaravId,
    title: "Semester 1 Hostel Fee",
    category: "hostel_fee",
    amount_paise: 1500000,
    due_date: "2027-01-31",
    semester: 1,
    status: "unpaid",
    created_by: wardenId
  });
  await ensureSingleRow("fees", diyaId, {
    student_id: diyaId,
    title: "Semester 1 Hostel Fee",
    category: "hostel_fee",
    amount_paise: 1500000,
    due_date: "2027-01-31",
    semester: 1,
    status: "unpaid",
    created_by: wardenId
  });

  const { count: notifCount } = await admin
    .from("notifications")
    .select("id", { count: "exact", head: true });

  if ((notifCount ?? 0) === 0) {
    await admin.from("notifications").insert({
      target_role: "student",
      title: "Welcome to Yukti AI",
      body: "Use this portal to manage room requests, complaints, mess meals, and leave submissions.",
      category: "announcement",
      created_by: wardenId
    });
  }

  console.log("Seed complete.");
}

main().catch((err) => {
  console.error("Seed failed:", err);
  process.exit(1);
});
