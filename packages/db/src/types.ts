import type {
  AccountStatus,
  ComplaintCategory,
  ComplaintPriority,
  ComplaintStatus,
  DocumentStatus,
  DueStatus,
  MealType,
  NotificationTarget,
  RequestStatus,
  TransactionStatus,
  UserRole
} from "./constants";

export interface Profile {
  id: string;
  role: UserRole;
  status: AccountStatus;
  full_name: string;
  email: string;
  roll_number: string | null;
  phone: string | null;
  course: string | null;
  branch: string | null;
  year: number | null;
  semester: number | null;
  hostel_id: string | null;
  room_id: string | null;
  rejection_reason: string | null;
  approved_by: string | null;
  approved_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface Hostel {
  id: string;
  name: string;
  code: string;
  gender_type: string | null;
  total_floors: number;
  created_at: string;
}

export interface Room {
  id: string;
  hostel_id: string;
  room_number: string;
  floor: number;
  capacity: number;
  is_active: boolean;
  created_at: string;
}

export interface Allocation {
  id: string;
  student_id: string;
  hostel_id: string;
  room_id: string;
  academic_year: string;
  semester: number | null;
  allocated_from: string;
  allocated_to: string | null;
  is_active: boolean;
  allocated_by: string | null;
  created_at: string;
  updated_at: string;
}

export interface RoomPreference {
  id: string;
  student_id: string;
  preferred_hostel_id: string | null;
  preferred_room_type: string | null;
  preferred_roommate_roll: string | null;
  preferred_roommate_id: string | null;
  notes: string | null;
  status: RequestStatus;
  warden_note: string | null;
  reviewed_by: string | null;
  reviewed_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface Complaint {
  id: string;
  student_id: string;
  category: ComplaintCategory;
  subject: string;
  description: string;
  priority: ComplaintPriority;
  status: ComplaintStatus;
  photo_path: string | null;
  photo_name: string | null;
  photo_mime: string | null;
  photo_size: number | null;
  warden_response: string | null;
  resolved_by: string | null;
  resolved_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface StudentDocument {
  id: string;
  student_id: string;
  doc_type: string;
  file_name: string;
  storage_path: string;
  mime_type: string;
  size_bytes: number;
  status: DocumentStatus;
  warden_note: string | null;
  verified_by: string | null;
  verified_at: string | null;
  created_at: string;
}

export interface LeaveApplication {
  id: string;
  student_id: string;
  reason: string;
  destination: string;
  emergency_contact: string;
  start_date: string;
  end_date: string;
  attachment_path: string | null;
  attachment_name: string | null;
  attachment_mime: string | null;
  attachment_size: number | null;
  created_at: string;
}

export interface Fee {
  id: string;
  student_id: string;
  title: string;
  category: string;
  amount_paise: number;
  due_date: string;
  semester: number | null;
  status: DueStatus;
  created_by: string;
  created_at: string;
  updated_at: string;
}

export interface Payment {
  id: string;
  fee_id: string;
  student_id: string;
  amount_paise: number;
  payment_method: string;
  reference_no: string | null;
  status: TransactionStatus;
  paid_at: string | null;
  recorded_by: string | null;
  created_at: string;
}

export interface Receipt {
  id: string;
  payment_id: string | null;
  student_id: string;
  receipt_number: string;
  storage_path: string;
  mime_type: string;
  size_bytes: number;
  notes: string | null;
  issued_by: string;
  issued_at: string;
}

export interface Meal {
  id: string;
  meal_date: string;
  meal_type: MealType;
  menu_text: string;
  is_available: boolean;
  cutoff_at: string;
  created_by: string;
  created_at: string;
  updated_at: string;
}

export interface MealResponse {
  id: string;
  meal_id: string;
  student_id: string;
  will_eat: boolean;
  updated_at: string;
}

export interface MessFeedback {
  id: string;
  meal_id: string;
  student_id: string;
  rating: number;
  comment: string | null;
  created_at: string;
}

export interface WasteLog {
  id: string;
  meal_id: string;
  wasted_kg: number;
  notes: string | null;
  logged_by: string;
  created_at: string;
}

export interface Notification {
  id: string;
  recipient_id: string | null;
  target_role: NotificationTarget;
  title: string;
  body: string;
  category: string;
  created_by: string | null;
  created_at: string;
}

export interface Renewal {
  id: string;
  student_id: string;
  academic_year: string;
  semester: number;
  preferred_hostel_id: string | null;
  status: RequestStatus;
  warden_note: string | null;
  reviewed_by: string | null;
  reviewed_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface Clearance {
  id: string;
  student_id: string;
  academic_year: string;
  reason: string;
  dues_cleared: boolean;
  room_inspected: boolean;
  keys_returned: boolean;
  status: RequestStatus;
  warden_note: string | null;
  reviewed_by: string | null;
  reviewed_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface AuditLog {
  id: string;
  actor_id: string;
  actor_role: string;
  action: string;
  target_table: string;
  target_id: string | null;
  metadata: Record<string, unknown>;
  created_at: string;
}
