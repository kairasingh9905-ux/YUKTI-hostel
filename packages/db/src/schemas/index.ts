import { z } from "zod";
import {
  ALLOWED_COMPLAINT_PHOTO_MIME_TYPES,
  ALLOWED_UPLOAD_MIME_TYPES,
  COMPLAINT_CATEGORIES,
  COMPLAINT_PRIORITIES,
  MAX_UPLOAD_BYTES,
  USER_ROLES
} from "../constants";

export const loginSchema = z.object({
  identifier: z
    .string()
    .trim()
    .min(3, "Enter your email or roll number")
    .max(160),
  password: z.string().min(1, "Enter your password").max(200)
});

export const registerSchema = z.object({
  fullName: z.string().trim().min(2, "Enter your full name").max(120),
  rollNumber: z
    .string()
    .trim()
    .toUpperCase()
    .regex(/^[A-Z0-9]{6,20}$/, "Enter a valid roll number (6–20 letters/digits)"),
  email: z.string().trim().email("Enter a valid email address").max(160),
  phone: z
    .string()
    .trim()
    .regex(/^[0-9+\-\s]{10,15}$/, "Enter a valid phone number"),
  course: z.string().trim().min(2, "Select your course").max(60),
  branch: z.string().trim().min(2, "Enter your branch").max(80),
  year: z.coerce
    .number()
    .int("Year must be a whole number")
    .min(1, "Select a valid year")
    .max(6, "Select a valid year"),
  password: z
    .string()
    .min(10, "Password must be at least 10 characters")
    .max(200)
});

export const forgotPasswordSchema = z.object({
  email: z.string().trim().email("Enter a valid email address").max(160)
});

export const resetPasswordSchema = z
  .object({
    password: z
      .string()
      .min(10, "Password must be at least 10 characters")
      .max(200),
    confirmPassword: z.string().min(1, "Confirm your password").max(200)
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords do not match",
    path: ["confirmPassword"]
  });

export const leaveApplicationSchema = z
  .object({
    reason: z.string().trim().min(5, "Provide a reason").max(1000),
    destination: z.string().trim().min(2, "Provide a destination").max(200),
    emergencyContact: z
      .string()
      .trim()
      .min(10, "Provide emergency contact")
      .max(20),
    startDate: z.string().date("Invalid start date"),
    endDate: z.string().date("Invalid end date"),
    attachmentPath: z.string().trim().max(400).optional(),
    attachmentName: z.string().trim().max(200).optional(),
    attachmentMime: z.enum(ALLOWED_UPLOAD_MIME_TYPES).optional(),
    attachmentSize: z.number().int().positive().max(MAX_UPLOAD_BYTES).optional()
  })
  .refine((data) => data.endDate >= data.startDate, {
    message: "End date must be on or after start date",
    path: ["endDate"]
  });

export const complaintSchema = z.object({
  category: z.enum(COMPLAINT_CATEGORIES),
  subject: z.string().trim().min(4).max(160),
  description: z.string().trim().min(10).max(2000),
  priority: z.enum(COMPLAINT_PRIORITIES).default("normal"),
  photoPath: z.string().trim().max(400).optional(),
  photoName: z.string().trim().max(200).optional(),
  photoMime: z.enum(ALLOWED_COMPLAINT_PHOTO_MIME_TYPES).optional(),
  photoSize: z.number().int().positive().max(MAX_UPLOAD_BYTES).optional()
});

export const assignRoleSchema = z.object({
  userId: z.string().uuid(),
  role: z.enum(USER_ROLES)
});

export const uploadMetadataSchema = z.object({
  docType: z.string().trim().min(2).max(60),
  fileName: z.string().trim().min(1).max(200),
  mimeType: z.enum(ALLOWED_UPLOAD_MIME_TYPES),
  sizeBytes: z.number().int().positive().max(MAX_UPLOAD_BYTES)
});

export const approvalDecisionSchema = z
  .object({
    studentId: z.string().uuid(),
    decision: z.enum(["approved", "rejected"]),
    rejectionReason: z.string().trim().max(500).optional()
  })
  .refine(
    (data) =>
      data.decision !== "rejected" ||
      (data.rejectionReason && data.rejectionReason.length >= 3),
    {
      message: "Provide a reason when rejecting an account.",
      path: ["rejectionReason"]
    }
  );

export const updateProfileSchema = z.object({
  phone: z
    .string()
    .trim()
    .regex(/^[0-9+\-\s]{10,15}$/, "Enter a valid phone number"),
  course: z.string().trim().min(2, "Select your course").max(60),
  branch: z.string().trim().min(2, "Enter your branch").max(80),
  year: z.coerce
    .number()
    .int("Year must be a whole number")
    .min(1, "Select a valid year")
    .max(6, "Select a valid year")
});

export const roomPreferenceSchema = z.object({
  preferredHostelId: z.string().uuid().optional().or(z.literal("")),
  preferredRoomType: z.enum(["single", "double", "triple", "any"]),
  preferredRoommateRoll: z
    .string()
    .trim()
    .toUpperCase()
    .max(20)
    .optional()
    .or(z.literal("")),
  notes: z.string().trim().max(500).optional().or(z.literal(""))
});

export const upsertMealSchema = z.object({
  mealDate: z.string().date("Select a valid date"),
  mealType: z.enum(["breakfast", "lunch", "dinner"]),
  menuText: z.string().trim().min(3, "Enter the menu").max(500),
  isAvailable: z.boolean().default(true)
});

export const mealResponseSchema = z.object({
  mealId: z.string().uuid(),
  willEat: z.boolean()
});

export const messFeedbackSchema = z.object({
  mealId: z.string().uuid(),
  rating: z.coerce.number().int().min(1).max(5),
  comment: z.string().trim().max(500).optional().or(z.literal(""))
});

export const wasteLogSchema = z.object({
  mealId: z.string().uuid(),
  wastedKg: z.coerce.number().min(0, "Cannot be negative").max(5000),
  notes: z.string().trim().max(500).optional().or(z.literal(""))
});

export const renewalRequestSchema = z.object({
  academicYear: z.string().trim().min(4, "Enter academic year").max(20),
  semester: z.coerce.number().int().min(1).max(12),
  preferredHostelId: z.string().uuid().optional().or(z.literal(""))
});

export const clearanceRequestSchema = z.object({
  academicYear: z.string().trim().min(4, "Enter academic year").max(20),
  reason: z.string().trim().min(5, "Provide a reason").max(1000)
});

export const reviewRenewalSchema = z.object({
  renewalId: z.string().uuid(),
  studentId: z.string().uuid(),
  decision: z.enum(["approved", "rejected"]),
  wardenNote: z.string().trim().max(500).optional().or(z.literal(""))
});

export const reviewClearanceSchema = z
  .object({
    clearanceId: z.string().uuid(),
    studentId: z.string().uuid(),
    duesCleared: z.boolean(),
    roomInspected: z.boolean(),
    keysReturned: z.boolean(),
    decision: z.enum(["pending", "approved", "rejected"]),
    wardenNote: z.string().trim().max(500).optional().or(z.literal(""))
  })
  .refine(
    (data) =>
      data.decision !== "approved" ||
      (data.duesCleared && data.roomInspected && data.keysReturned),
    {
      message:
        "All three checklist items (dues cleared, room inspected, keys returned) must be checked before approving clearance.",
      path: ["decision"]
    }
  );
