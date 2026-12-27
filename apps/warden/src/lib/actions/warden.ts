"use server";

import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import {
  ALLOWED_UPLOAD_MIME_TYPES,
  COMPLAINT_STATUSES,
  MAX_UPLOAD_BYTES,
  STORAGE_BUCKETS
} from "@yukti/db";
import { z } from "zod";
import { requireWarden } from "@/lib/auth";

export interface WardenActionState {
  error?: string;
  success?: string;
}

function sanitizeFileName(raw: string): string {
  return raw.replace(/[^a-zA-Z0-9._-]/g, "_").slice(0, 120) || "receipt";
}

export async function getWardenSignedUrlAction(
  bucket: "student-documents" | "payment-receipts" | "complaint-photos",
  path: string
): Promise<{ error?: string; url?: string }> {
  const { supabase } = await requireWarden();
  if (!path || path.includes("..")) {
    return { error: "Invalid file path." };
  }

  const { data, error } = await supabase.storage
    .from(bucket)
    .createSignedUrl(path, 120);

  if (error || !data?.signedUrl) {
    return { error: "Unable to generate download link." };
  }

  return { url: data.signedUrl };
}

export async function verifyDocumentAction(formData: FormData): Promise<void> {
  const { userId, supabase } = await requireWarden();
  const parsed = z
    .object({
      documentId: z.string().uuid(),
      studentId: z.string().uuid(),
      decision: z.enum(["verified", "rejected"]),
      note: z.string().trim().max(500).optional()
    })
    .safeParse({
      documentId: formData.get("documentId"),
      studentId: formData.get("studentId"),
      decision: formData.get("decision"),
      note: formData.get("note") ?? undefined
    });

  if (!parsed.success) return;

  await supabase
    .from("documents")
    .update({
      status: parsed.data.decision,
      warden_note: parsed.data.note || null,
      verified_by: userId,
      verified_at: new Date().toISOString()
    })
    .eq("id", parsed.data.documentId);

  await supabase.from("audit_logs").insert({
    actor_id: userId,
    actor_role: "warden",
    action: `document_${parsed.data.decision}`,
    target_table: "documents",
    target_id: parsed.data.documentId,
    metadata: { student_id: parsed.data.studentId, note: parsed.data.note ?? null }
  });

  await supabase.from("notifications").insert({
    recipient_id: parsed.data.studentId,
    target_role: "direct",
    title: `Document ${parsed.data.decision}`,
    body: `Your uploaded document was marked ${parsed.data.decision}.${parsed.data.note ? ` Note: ${parsed.data.note}` : ""}`,
    category: "document",
    created_by: userId
  });

  revalidatePath(`/warden/students/${parsed.data.studentId}`);
}

export async function reviewRoomPreferenceAction(
  _prevState: WardenActionState,
  formData: FormData
): Promise<WardenActionState> {
  const { userId, supabase } = await requireWarden();

  const parsed = z
    .object({
      preferenceId: z.string().uuid(),
      studentId: z.string().uuid(),
      decision: z.enum(["approved", "rejected"]),
      wardenNote: z.string().trim().max(500).optional()
    })
    .safeParse({
      preferenceId: formData.get("preferenceId"),
      studentId: formData.get("studentId"),
      decision: formData.get("decision"),
      wardenNote: formData.get("wardenNote") ?? undefined
    });

  if (!parsed.success) {
    return { error: "Invalid room preference decision." };
  }

  const { error } = await supabase
    .from("room_preferences")
    .update({
      status: parsed.data.decision,
      warden_note: parsed.data.wardenNote || null,
      reviewed_by: userId,
      reviewed_at: new Date().toISOString()
    })
    .eq("id", parsed.data.preferenceId);

  if (error) {
    return { error: "Unable to update room preference." };
  }

  await supabase.from("audit_logs").insert({
    actor_id: userId,
    actor_role: "warden",
    action: `room_preference_${parsed.data.decision}`,
    target_table: "room_preferences",
    target_id: parsed.data.preferenceId,
    metadata: { student_id: parsed.data.studentId }
  });

  await supabase.from("notifications").insert({
    recipient_id: parsed.data.studentId,
    target_role: "direct",
    title: `Room request ${parsed.data.decision}`,
    body: `Your room preference request has been ${parsed.data.decision}.${parsed.data.wardenNote ? ` Note: ${parsed.data.wardenNote}` : ""}`,
    category: "room",
    created_by: userId
  });

  revalidatePath("/warden/rooms");
  return { success: `Request marked ${parsed.data.decision}.` };
}

export async function assignRoomAllocationAction(
  _prevState: WardenActionState,
  formData: FormData
): Promise<WardenActionState> {
  const { userId, supabase } = await requireWarden();

  const parsed = z
    .object({
      studentId: z.string().uuid(),
      roomId: z.string().uuid(),
      academicYear: z.string().trim().min(4).max(20),
      semester: z.coerce.number().int().min(1).max(12).optional()
    })
    .safeParse({
      studentId: formData.get("studentId"),
      roomId: formData.get("roomId"),
      academicYear: formData.get("academicYear"),
      semester: formData.get("semester") || undefined
    });

  if (!parsed.success) {
    return { error: "Select a valid student, room, and academic year." };
  }

  const { data: room } = await supabase
    .from("rooms")
    .select("id, hostel_id, room_number")
    .eq("id", parsed.data.roomId)
    .maybeSingle<{ id: string; hostel_id: string; room_number: string }>();

  if (!room) {
    return { error: "Selected room not found." };
  }

  await supabase
    .from("allocations")
    .update({ is_active: false, allocated_to: new Date().toISOString().slice(0, 10) })
    .eq("student_id", parsed.data.studentId)
    .eq("is_active", true);

  const { data: allocation, error } = await supabase
    .from("allocations")
    .insert({
      student_id: parsed.data.studentId,
      hostel_id: room.hostel_id,
      room_id: room.id,
      academic_year: parsed.data.academicYear,
      semester: parsed.data.semester ?? null,
      is_active: true,
      allocated_by: userId
    })
    .select("id")
    .maybeSingle<{ id: string }>();

  if (error) {
    return { error: "Unable to assign room allocation." };
  }

  await supabase
    .from("profiles")
    .update({ hostel_id: room.hostel_id, room_id: room.id })
    .eq("id", parsed.data.studentId);

  await supabase.from("audit_logs").insert({
    actor_id: userId,
    actor_role: "warden",
    action: "room_allocated",
    target_table: "allocations",
    target_id: allocation?.id ?? null,
    metadata: {
      student_id: parsed.data.studentId,
      room_id: room.id,
      room_number: room.room_number
    }
  });

  await supabase.from("notifications").insert({
    recipient_id: parsed.data.studentId,
    target_role: "direct",
    title: "Room allotted",
    body: `You have been allotted room ${room.room_number} for ${parsed.data.academicYear}.`,
    category: "room",
    created_by: userId
  });

  revalidatePath("/warden/rooms");
  return { success: `Assigned room ${room.room_number}.` };
}

export async function replyComplaintAction(
  _prevState: WardenActionState,
  formData: FormData
): Promise<WardenActionState> {
  const { userId, supabase } = await requireWarden();

  const parsed = z
    .object({
      complaintId: z.string().uuid(),
      studentId: z.string().uuid(),
      status: z.enum(COMPLAINT_STATUSES),
      wardenResponse: z.string().trim().min(2, "Enter a response").max(2000)
    })
    .safeParse({
      complaintId: formData.get("complaintId"),
      studentId: formData.get("studentId"),
      status: formData.get("status"),
      wardenResponse: formData.get("wardenResponse")
    });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid reply." };
  }

  const resolved =
    parsed.data.status === "resolved" || parsed.data.status === "closed";

  const { error } = await supabase
    .from("complaints")
    .update({
      status: parsed.data.status,
      warden_response: parsed.data.wardenResponse,
      resolved_by: resolved ? userId : null,
      resolved_at: resolved ? new Date().toISOString() : null
    })
    .eq("id", parsed.data.complaintId);

  if (error) {
    return { error: "Unable to update complaint." };
  }

  await supabase.from("audit_logs").insert({
    actor_id: userId,
    actor_role: "warden",
    action: "complaint_replied",
    target_table: "complaints",
    target_id: parsed.data.complaintId,
    metadata: { status: parsed.data.status }
  });

  await supabase.from("notifications").insert({
    recipient_id: parsed.data.studentId,
    target_role: "direct",
    title: `Complaint updated (${parsed.data.status})`,
    body: parsed.data.wardenResponse,
    category: "complaint",
    created_by: userId
  });

  revalidatePath("/warden/complaints");
  return { success: "Complaint updated and student notified." };
}

export async function createFeeAction(
  _prevState: WardenActionState,
  formData: FormData
): Promise<WardenActionState> {
  const { userId, supabase } = await requireWarden();

  const parsed = z
    .object({
      studentId: z.string().uuid(),
      title: z.string().trim().min(3).max(160),
      category: z.string().trim().min(2).max(60),
      amountRupees: z.coerce.number().positive().max(1000000),
      dueDate: z.string().date(),
      semester: z.coerce.number().int().min(1).max(12).optional()
    })
    .safeParse({
      studentId: formData.get("studentId"),
      title: formData.get("title"),
      category: formData.get("category"),
      amountRupees: formData.get("amountRupees"),
      dueDate: formData.get("dueDate"),
      semester: formData.get("semester") || undefined
    });

  if (!parsed.success) {
    return { error: "Please enter valid fee details." };
  }

  const amountPaise = Math.round(parsed.data.amountRupees * 100);

  const { data: fee, error } = await supabase
    .from("fees")
    .insert({
      student_id: parsed.data.studentId,
      title: parsed.data.title,
      category: parsed.data.category,
      amount_paise: amountPaise,
      due_date: parsed.data.dueDate,
      semester: parsed.data.semester ?? null,
      status: "unpaid",
      created_by: userId
    })
    .select("id")
    .maybeSingle<{ id: string }>();

  if (error) {
    return { error: "Unable to create fee record." };
  }

  await supabase.from("audit_logs").insert({
    actor_id: userId,
    actor_role: "warden",
    action: "fee_created",
    target_table: "fees",
    target_id: fee?.id ?? null,
    metadata: { student_id: parsed.data.studentId, amount_paise: amountPaise }
  });

  await supabase.from("notifications").insert({
    recipient_id: parsed.data.studentId,
    target_role: "direct",
    title: "New fee due issued",
    body: `${parsed.data.title} (Rs. ${parsed.data.amountRupees}) due by ${parsed.data.dueDate}.`,
    category: "fee",
    created_by: userId
  });

  revalidatePath("/warden/payments");
  return { success: "Fee due created." };
}

export async function recordOfflinePaymentAction(
  _prevState: WardenActionState,
  formData: FormData
): Promise<WardenActionState> {
  const { userId, supabase } = await requireWarden();

  const parsed = z
    .object({
      feeId: z.string().uuid(),
      paymentMethod: z.string().trim().min(2).max(60),
      referenceNo: z.string().trim().max(120).optional()
    })
    .safeParse({
      feeId: formData.get("feeId"),
      paymentMethod: formData.get("paymentMethod"),
      referenceNo: formData.get("referenceNo") || undefined
    });

  if (!parsed.success) {
    return { error: "Invalid payment details." };
  }

  const { data: fee } = await supabase
    .from("fees")
    .select("id, student_id, amount_paise, title")
    .eq("id", parsed.data.feeId)
    .maybeSingle<{ id: string; student_id: string; amount_paise: number; title: string }>();

  if (!fee) {
    return { error: "Fee not found." };
  }

  const { data: payment, error } = await supabase
    .from("payments")
    .insert({
      fee_id: fee.id,
      student_id: fee.student_id,
      amount_paise: fee.amount_paise,
      payment_method: parsed.data.paymentMethod,
      reference_no: parsed.data.referenceNo || null,
      status: "succeeded",
      paid_at: new Date().toISOString(),
      recorded_by: userId
    })
    .select("id")
    .maybeSingle<{ id: string }>();

  if (error) {
    return { error: "Unable to record payment. Reference number may already exist." };
  }

  await supabase.from("fees").update({ status: "paid" }).eq("id", fee.id);

  await supabase.from("audit_logs").insert({
    actor_id: userId,
    actor_role: "warden",
    action: "offline_payment_recorded",
    target_table: "payments",
    target_id: payment?.id ?? null,
    metadata: { fee_id: fee.id, student_id: fee.student_id, amount_paise: fee.amount_paise }
  });

  await supabase.from("notifications").insert({
    recipient_id: fee.student_id,
    target_role: "direct",
    title: "Payment recorded",
    body: `Your offline payment for "${fee.title}" has been verified and recorded.`,
    category: "payment",
    created_by: userId
  });

  revalidatePath("/warden/payments");
  return { success: "Offline payment recorded and fee marked paid." };
}

export async function createReceiptSignedUploadAction(input: {
  studentId: string;
  receiptNumber: string;
  fileName: string;
  mimeType: string;
  sizeBytes: number;
}): Promise<
  | { error: string }
  | { path: string; token: string; bucket: string }
> {
  const { supabase } = await requireWarden();

  const parsed = z
    .object({
      studentId: z.string().uuid(),
      receiptNumber: z.string().trim().min(2).max(60),
      fileName: z.string().trim().min(1).max(200),
      mimeType: z.enum(ALLOWED_UPLOAD_MIME_TYPES),
      sizeBytes: z.number().int().positive().max(MAX_UPLOAD_BYTES)
    })
    .safeParse(input);

  if (!parsed.success) {
    return { error: "Receipt must be PDF, JPG, or PNG up to 5 MB." };
  }

  const safeReceipt = sanitizeFileName(parsed.data.receiptNumber);
  const safeName = sanitizeFileName(parsed.data.fileName);
  const path = `${parsed.data.studentId}/${safeReceipt}-${randomUUID()}-${safeName}`;

  const { data, error } = await supabase.storage
    .from(STORAGE_BUCKETS.receipts)
    .createSignedUploadUrl(path);

  if (error || !data) {
    return { error: "Could not prepare receipt upload." };
  }

  return {
    path: data.path,
    token: data.token,
    bucket: STORAGE_BUCKETS.receipts
  };
}

export async function saveReceiptRecordAction(input: {
  studentId: string;
  paymentId?: string;
  receiptNumber: string;
  storagePath: string;
  mimeType: string;
  sizeBytes: number;
  notes?: string;
}): Promise<WardenActionState> {
  const { userId, supabase } = await requireWarden();

  const parsed = z
    .object({
      studentId: z.string().uuid(),
      paymentId: z.string().uuid().optional(),
      receiptNumber: z.string().trim().min(2).max(60),
      storagePath: z.string().trim().min(3).max(400),
      mimeType: z.enum(ALLOWED_UPLOAD_MIME_TYPES),
      sizeBytes: z.number().int().positive().max(MAX_UPLOAD_BYTES),
      notes: z.string().trim().max(500).optional()
    })
    .safeParse(input);

  if (!parsed.success) {
    return { error: "Invalid receipt details." };
  }

  if (!parsed.data.storagePath.startsWith(`${parsed.data.studentId}/`)) {
    return { error: "Invalid receipt storage path." };
  }

  const { data: receipt, error } = await supabase
    .from("receipts")
    .insert({
      student_id: parsed.data.studentId,
      payment_id: parsed.data.paymentId ?? null,
      receipt_number: parsed.data.receiptNumber,
      storage_path: parsed.data.storagePath,
      mime_type: parsed.data.mimeType,
      size_bytes: parsed.data.sizeBytes,
      notes: parsed.data.notes || null,
      issued_by: userId
    })
    .select("id")
    .maybeSingle<{ id: string }>();

  if (error) {
    return { error: "Unable to save receipt. Receipt number must be unique." };
  }

  await supabase.from("audit_logs").insert({
    actor_id: userId,
    actor_role: "warden",
    action: "receipt_shared",
    target_table: "receipts",
    target_id: receipt?.id ?? null,
    metadata: {
      student_id: parsed.data.studentId,
      receipt_number: parsed.data.receiptNumber
    }
  });

  await supabase.from("notifications").insert({
    recipient_id: parsed.data.studentId,
    target_role: "direct",
    title: `Receipt #${parsed.data.receiptNumber} issued`,
    body: "A new payment receipt is available to view and print in your Dues & Receipts page.",
    category: "payment",
    created_by: userId
  });

  revalidatePath("/warden/payments");
  return { success: `Receipt #${parsed.data.receiptNumber} shared with student.` };
}

export async function sendNotificationAction(
  _prevState: WardenActionState,
  formData: FormData
): Promise<WardenActionState> {
  const { userId, supabase } = await requireWarden();

  const parsed = z
    .object({
      targetRole: z.enum(["student", "all", "direct"]),
      recipientRoll: z.string().trim().toUpperCase().max(20).optional(),
      title: z.string().trim().min(3).max(160),
      body: z.string().trim().min(5).max(2000),
      category: z.string().trim().min(2).max(40).default("announcement")
    })
    .safeParse({
      targetRole: formData.get("targetRole"),
      recipientRoll: formData.get("recipientRoll") || undefined,
      title: formData.get("title"),
      body: formData.get("body"),
      category: formData.get("category") || "announcement"
    });

  if (!parsed.success) {
    return { error: "Please check the notification fields." };
  }

  let recipientId: string | null = null;
  if (parsed.data.targetRole === "direct") {
    if (!parsed.data.recipientRoll) {
      return { error: "Enter a student roll number for direct notifications." };
    }
    const { data: student } = await supabase
      .from("profiles")
      .select("id")
      .eq("roll_number", parsed.data.recipientRoll)
      .maybeSingle<{ id: string }>();
    if (!student) {
      return { error: "No student found with that roll number." };
    }
    recipientId = student.id;
  }

  const { data: notif, error } = await supabase
    .from("notifications")
    .insert({
      target_role: parsed.data.targetRole,
      recipient_id: recipientId,
      title: parsed.data.title,
      body: parsed.data.body,
      category: parsed.data.category,
      created_by: userId
    })
    .select("id")
    .maybeSingle<{ id: string }>();

  if (error) {
    return { error: "Unable to send notification." };
  }

  await supabase.from("audit_logs").insert({
    actor_id: userId,
    actor_role: "warden",
    action: "notification_sent",
    target_table: "notifications",
    target_id: notif?.id ?? null,
    metadata: {
      target_role: parsed.data.targetRole,
      recipient_id: recipientId
    }
  });

  revalidatePath("/warden/notifications");
  return { success: "Notification sent." };
}
