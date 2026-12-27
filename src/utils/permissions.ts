import type { UserRole } from "@/types";

export const ROLE_LABELS: Record<UserRole, string> = {
  admin: "Administrator",
  doctor: "Doctor",
  nurse: "Nurse",
  receptionist: "Receptionist",
  patient: "Patient",
};

export function canManageDoctors(role?: UserRole | null): boolean {
  return role === "admin";
}

export function canRegisterPatients(role?: UserRole | null): boolean {
  return role === "admin" || role === "receptionist" || role === "doctor";
}

export function canArchivePatients(role?: UserRole | null): boolean {
  return role === "admin" || role === "receptionist";
}

export function canCreateMedicalRecords(role?: UserRole | null): boolean {
  return role === "admin" || role === "doctor";
}

export function canRecordVitals(role?: UserRole | null): boolean {
  return role === "admin" || role === "doctor" || role === "nurse";
}

export function canCreatePrescriptions(role?: UserRole | null): boolean {
  return role === "admin" || role === "doctor";
}

export function canManageAdmissions(role?: UserRole | null): boolean {
  return role === "admin" || role === "doctor" || role === "receptionist";
}

export function canDischargePatients(role?: UserRole | null): boolean {
  return role === "admin" || role === "doctor" || role === "nurse" || role === "receptionist";
}

export function canManageBeds(role?: UserRole | null): boolean {
  return role === "admin";
}

export function canViewMedicalRecords(role?: UserRole | null): boolean {
  return role === "admin" || role === "doctor" || role === "nurse" || role === "patient";
}

export function isStaffRole(role?: UserRole | null): boolean {
  return role === "admin" || role === "doctor" || role === "nurse" || role === "receptionist";
}
