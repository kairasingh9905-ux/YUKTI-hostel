export const USER_ROLES = [
  "student",
  "warden",
  "mess_manager",
  "guard",
  "accountant",
  "admin"
] as const;
export type UserRole = (typeof USER_ROLES)[number];

export const STAFF_ROLES = [
  "warden",
  "mess_manager",
  "guard",
  "accountant",
  "admin"
] as const;
export type StaffRole = (typeof STAFF_ROLES)[number];

export const ACCOUNT_STATUSES = ["pending", "approved", "rejected"] as const;
export type AccountStatus = (typeof ACCOUNT_STATUSES)[number];

export const COMPLAINT_CATEGORIES = [
  "hostel",
  "query",
  "mess",
  "maintenance"
] as const;
export type ComplaintCategory = (typeof COMPLAINT_CATEGORIES)[number];

export const COMPLAINT_PRIORITIES = ["low", "normal", "high"] as const;
export type ComplaintPriority = (typeof COMPLAINT_PRIORITIES)[number];

export const COMPLAINT_STATUSES = [
  "open",
  "in_progress",
  "resolved",
  "closed"
] as const;
export type ComplaintStatus = (typeof COMPLAINT_STATUSES)[number];

export const REQUEST_STATUSES = ["pending", "approved", "rejected"] as const;
export type RequestStatus = (typeof REQUEST_STATUSES)[number];

export const DOCUMENT_STATUSES = ["uploaded", "verified", "rejected"] as const;
export type DocumentStatus = (typeof DOCUMENT_STATUSES)[number];

export const DUE_STATUSES = [
  "unpaid",
  "partially_paid",
  "paid",
  "waived"
] as const;
export type DueStatus = (typeof DUE_STATUSES)[number];

export const TRANSACTION_STATUSES = [
  "pending",
  "succeeded",
  "failed",
  "refunded"
] as const;
export type TransactionStatus = (typeof TRANSACTION_STATUSES)[number];

export const MEAL_TYPES = ["breakfast", "lunch", "snacks", "dinner"] as const;
export type MealType = (typeof MEAL_TYPES)[number];

export const NOTIFICATION_TARGETS = [
  "student",
  "warden",
  "all",
  "direct"
] as const;
export type NotificationTarget = (typeof NOTIFICATION_TARGETS)[number];

export const ALLOWED_UPLOAD_MIME_TYPES = [
  "application/pdf",
  "image/jpeg",
  "image/png"
] as const;
export type AllowedUploadMimeType = (typeof ALLOWED_UPLOAD_MIME_TYPES)[number];

export const ALLOWED_COMPLAINT_PHOTO_MIME_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp"
] as const;
export type AllowedComplaintPhotoMimeType =
  (typeof ALLOWED_COMPLAINT_PHOTO_MIME_TYPES)[number];

export const MAX_UPLOAD_BYTES = 5 * 1024 * 1024; // 5 MB

export const STORAGE_BUCKETS = {
  documents: "student-documents",
  receipts: "payment-receipts",
  complaintPhotos: "complaint-photos"
} as const;
