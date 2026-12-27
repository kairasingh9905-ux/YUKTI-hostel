import { STAFF_ROLES, type AccountStatus, type UserRole } from "./constants";

export interface ClaimsUser {
  id: string;
  email?: string;
}

export interface ProfileAccess {
  id: string;
  role: UserRole;
  status: AccountStatus;
}

export function isApprovedStudent(profile: ProfileAccess | null): boolean {
  return (
    profile !== null &&
    profile.role === "student" &&
    profile.status === "approved"
  );
}

export function isApprovedWarden(profile: ProfileAccess | null): boolean {
  return (
    profile !== null &&
    (profile.role === "warden" || profile.role === "admin") &&
    profile.status === "approved"
  );
}

export function isApprovedAdmin(profile: ProfileAccess | null): boolean {
  return (
    profile !== null &&
    profile.role === "admin" &&
    profile.status === "approved"
  );
}

export function isApprovedStaff(profile: ProfileAccess | null): boolean {
  return (
    profile !== null &&
    profile.status === "approved" &&
    (STAFF_ROLES as readonly string[]).includes(profile.role)
  );
}

export function redirectPathForProfile(profile: ProfileAccess | null): string {
  if (!profile) return "/login";
  if (profile.status !== "approved") return "/status";
  if (profile.role === "student") return "/student";
  if (profile.role === "mess_manager") return "/warden/mess";
  if (profile.role === "guard") return "/warden/leave";
  if (profile.role === "accountant") return "/warden/payments";
  return "/warden";
}
