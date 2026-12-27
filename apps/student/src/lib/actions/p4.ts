"use server";

import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import {
  ALLOWED_UPLOAD_MIME_TYPES,
  MAX_UPLOAD_BYTES,
  STORAGE_BUCKETS,
  leaveApplicationSchema,
  uploadMetadataSchema
} from "@yukti/db";
import { z } from "zod";
import { requireApprovedStudent } from "@/lib/auth";

const signedUploadInputSchema = z.object({
  folder: z.enum(["documents", "leave"]),
  fileName: z.string().trim().min(1).max(200),
  mimeType: z.enum(ALLOWED_UPLOAD_MIME_TYPES),
  sizeBytes: z.number().int().positive().max(MAX_UPLOAD_BYTES)
});

function sanitizeFileName(raw: string): string {
  return raw.replace(/[^a-zA-Z0-9._-]/g, "_").slice(0, 120) || "file";
}

export async function createSignedUploadAction(input: {
  folder: "documents" | "leave";
  fileName: string;
  mimeType: string;
  sizeBytes: number;
}): Promise<
  | { error: string }
  | { path: string; token: string; signedUrl: string; bucket: string }
> {
  const { userId, supabase } = await requireApprovedStudent();

  const parsed = signedUploadInputSchema.safeParse(input);
  if (!parsed.success) {
    return {
      error: "Only PDF, JPG, or PNG files up to 5 MB are allowed."
    };
  }

  const safeName = sanitizeFileName(parsed.data.fileName);
  const path = `${userId}/${parsed.data.folder}/${randomUUID()}-${safeName}`;

  const { data, error } = await supabase.storage
    .from(STORAGE_BUCKETS.documents)
    .createSignedUploadUrl(path);

  if (error || !data) {
    return { error: "Could not initialize upload. Please try again." };
  }

  return {
    path: data.path,
    token: data.token,
    signedUrl: data.signedUrl,
    bucket: STORAGE_BUCKETS.documents
  };
}

export async function saveDocumentRecordAction(input: {
  docType: string;
  fileName: string;
  storagePath: string;
  mimeType: string;
  sizeBytes: number;
}): Promise<{ error?: string; success?: string }> {
  const { userId, supabase } = await requireApprovedStudent();

  const parsed = uploadMetadataSchema.safeParse({
    docType: input.docType,
    fileName: input.fileName,
    mimeType: input.mimeType,
    sizeBytes: input.sizeBytes
  });

  if (!parsed.success) {
    return { error: "Invalid document metadata." };
  }

  if (!input.storagePath.startsWith(`${userId}/documents/`)) {
    return { error: "Invalid storage path." };
  }

  const { error } = await supabase.from("documents").insert({
    student_id: userId,
    doc_type: parsed.data.docType,
    file_name: parsed.data.fileName,
    storage_path: input.storagePath,
    mime_type: parsed.data.mimeType,
    size_bytes: parsed.data.sizeBytes,
    status: "uploaded"
  });

  if (error) {
    return { error: "Unable to save document record." };
  }

  revalidatePath("/student/documents");
  return { success: "Document uploaded successfully." };
}

export async function getSignedDownloadUrlAction(
  bucket: "student-documents" | "payment-receipts" | "complaint-photos",
  path: string
): Promise<{ error?: string; url?: string }> {
  const { userId, supabase } = await requireApprovedStudent();

  if (!path.startsWith(`${userId}/`)) {
    return { error: "Access denied." };
  }

  const { data, error } = await supabase.storage
    .from(bucket)
    .createSignedUrl(path, 120);

  if (error || !data?.signedUrl) {
    return { error: "Unable to create download link." };
  }

  return { url: data.signedUrl };
}

export async function submitLeaveAction(input: {
  startDate: string;
  endDate: string;
  destination: string;
  emergencyContact: string;
  reason: string;
  attachmentPath?: string;
  attachmentName?: string;
  attachmentMime?: string;
  attachmentSize?: number;
}): Promise<{ error?: string; success?: string }> {
  const { userId, supabase } = await requireApprovedStudent();

  const parsed = leaveApplicationSchema.safeParse(input);
  if (!parsed.success) {
    return {
      error: parsed.error.issues[0]?.message ?? "Please check the leave form."
    };
  }

  if (
    parsed.data.attachmentPath &&
    !parsed.data.attachmentPath.startsWith(`${userId}/leave/`)
  ) {
    return { error: "Invalid attachment path." };
  }

  // Strictly submit-only: inserts into leave_applications with no status or approval step.
  const { error } = await supabase.from("leave_applications").insert({
    student_id: userId,
    start_date: parsed.data.startDate,
    end_date: parsed.data.endDate,
    destination: parsed.data.destination,
    emergency_contact: parsed.data.emergencyContact,
    reason: parsed.data.reason,
    attachment_path: parsed.data.attachmentPath ?? null,
    attachment_name: parsed.data.attachmentName ?? null,
    attachment_mime: parsed.data.attachmentMime ?? null,
    attachment_size: parsed.data.attachmentSize ?? null
  });

  if (error) {
    return { error: "Unable to submit leave application." };
  }

  revalidatePath("/student/leave");
  return {
    success: "Leave application submitted. This is recorded for reference only."
  };
}
