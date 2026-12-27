/**
 * Access isolation tests for Yukti AI RLS policies.
 * Run with: pnpm test:rls
 * Requires NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY
 * plus a seeded demo database. Tests skip cleanly if env vars are absent.
 */
import assert from "node:assert/strict";
import test from "node:test";
import { createClient } from "@supabase/supabase-js";

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL;
const PUBLISHABLE_KEY = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

const hasEnv = Boolean(SUPABASE_URL && PUBLISHABLE_KEY);

const STUDENT_OWNED_TABLES = [
  "allocations",
  "room_preferences",
  "complaints",
  "fees",
  "payments",
  "documents",
  "leave_applications",
  "meal_responses",
  "mess_feedback",
  "renewals",
  "clearances"
];

function makeAnonClient() {
  return createClient(SUPABASE_URL, PUBLISHABLE_KEY, {
    auth: { persistSession: false, autoRefreshToken: false }
  });
}

async function signInAs(email, password) {
  const client = makeAnonClient();
  const { data, error } = await client.auth.signInWithPassword({ email, password });
  assert.equal(error, null, `Sign-in failed for ${email}: ${error?.message}`);
  assert.ok(data.user?.id);
  return { client, userId: data.user.id };
}

test("anon cannot read any protected table", { skip: !hasEnv }, async () => {
  const anon = makeAnonClient();
  for (const table of ["profiles", "rate_limits", "audit_logs", ...STUDENT_OWNED_TABLES]) {
    const { data } = await anon.from(table).select("id");
    assert.deepEqual(data ?? [], [], `anon must not read ${table}`);
  }
});

test("pending student sees only own profile and zero hostel data", { skip: !hasEnv }, async () => {
  const { client, userId } = await signInAs("kabir@yukti.test", "YuktiStudent#2026");

  const { data: profiles } = await client.from("profiles").select("id, status");
  assert.equal(profiles?.length, 1);
  assert.equal(profiles?.[0]?.id, userId);
  assert.equal(profiles?.[0]?.status, "pending");

  for (const table of ["hostels", "rooms", "audit_logs", ...STUDENT_OWNED_TABLES]) {
    const { data } = await client.from(table).select("id");
    assert.deepEqual(data ?? [], [], `pending student must not read ${table}`);
  }
});

test("approved student A cannot read student B rows across all student tables", { skip: !hasEnv }, async () => {
  const aarav = await signInAs("aarav@yukti.test", "YuktiStudent#2026");
  const diya = await signInAs("diya@yukti.test", "YuktiStudent#2026");

  const { data: profiles } = await aarav.client.from("profiles").select("id");
  assert.equal(profiles?.length, 1);
  assert.equal(profiles?.[0]?.id, aarav.userId);
  assert.notEqual(profiles?.[0]?.id, diya.userId);

  for (const table of STUDENT_OWNED_TABLES) {
    const { data: aaravRows } = await aarav.client
      .from(table)
      .select("id, student_id")
      .eq("student_id", diya.userId);
    assert.deepEqual(aaravRows ?? [], [], `student A must not read student B rows in ${table}`);
  }

  const { data: auditRows } = await aarav.client.from("audit_logs").select("id");
  assert.deepEqual(auditRows ?? [], [], "students must not read audit_logs");

  const { error: elevateErr } = await aarav.client
    .from("profiles")
    .update({ role: "warden" })
    .eq("id", aarav.userId);
  assert.ok(elevateErr, "Student must not be able to change role to warden");
});

test("leave applications are submit-only even for warden", { skip: !hasEnv }, async () => {
  const aarav = await signInAs("aarav@yukti.test", "YuktiStudent#2026");
  const warden = await signInAs("warden@yukti.test", "YuktiWarden#2026");

  const { data: inserted, error: insertErr } = await aarav.client
    .from("leave_applications")
    .insert({
      student_id: aarav.userId,
      reason: "RLS isolation test leave",
      destination: "Home",
      emergency_contact: "9999999999",
      start_date: "2027-02-01",
      end_date: "2027-02-02"
    })
    .select("id")
    .single();
  assert.equal(insertErr, null);
  assert.ok(inserted?.id);

  const { data: seenByWarden } = await warden.client
    .from("leave_applications")
    .select("id")
    .eq("id", inserted.id);
  assert.equal(seenByWarden?.length, 1);

  const { data: updatedByWarden } = await warden.client
    .from("leave_applications")
    .update({ reason: "tampered" })
    .eq("id", inserted.id)
    .select("id");
  assert.deepEqual(updatedByWarden ?? [], []);
});

test("neither student nor warden can assign admin role", { skip: !hasEnv }, async () => {
  const aarav = await signInAs("aarav@yukti.test", "YuktiStudent#2026");
  const warden = await signInAs("warden@yukti.test", "YuktiWarden#2026");

  const { error: studentErr } = await aarav.client
    .from("profiles")
    .update({ role: "admin" })
    .eq("id", aarav.userId);
  assert.ok(studentErr, "Student must not be able to self-assign admin");

  const { error: wardenErr } = await warden.client
    .from("profiles")
    .update({ role: "admin" })
    .eq("id", aarav.userId);
  assert.ok(wardenErr, "Warden must not be able to assign admin role");
});

test("student A cannot list or read student B complaint-photos", { skip: !hasEnv }, async () => {
  const aarav = await signInAs("aarav@yukti.test", "YuktiStudent#2026");
  const diya = await signInAs("diya@yukti.test", "YuktiStudent#2026");

  const { data } = await aarav.client.storage
    .from("complaint-photos")
    .list(diya.userId);
  assert.deepEqual(data ?? [], [], "Student A must not list student B complaint photos");
});

