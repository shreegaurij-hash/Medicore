import { supabase } from "@/integrations/supabase/client";
import type { BloodGroupType, GenderType, Patient } from "@/types";
import { extractErrorMessage } from "@/utils/format";

export interface PatientInput {
  full_name: string;
  date_of_birth: string;
  gender: GenderType;
  blood_group: BloodGroupType;
  phone: string;
  email?: string | null;
  address?: string | null;
  emergency_contact_name?: string | null;
  emergency_contact_phone?: string | null;
  known_allergies: string[];
  chronic_conditions?: string | null;
  notes?: string | null;
}

export interface PatientFilters {
  search?: string;
  bloodGroup?: string;
  gender?: string;
  includeArchived?: boolean;
  sortBy?: "full_name" | "registration_date" | "patient_number";
  sortOrder?: "asc" | "desc";
}

export async function listPatients(filters: PatientFilters = {}): Promise<Patient[]> {
  let query = supabase.from("patients").select("*");

  if (!filters.includeArchived) {
    query = query.eq("is_archived", false);
  }
  if (filters.bloodGroup && filters.bloodGroup !== "all") {
    query = query.eq("blood_group", filters.bloodGroup);
  }
  if (filters.gender && filters.gender !== "all") {
    query = query.eq("gender", filters.gender);
  }
  if (filters.search?.trim()) {
    const q = filters.search.trim();
    query = query.or(
      `full_name.ilike.%${q}%,patient_number.ilike.%${q}%,phone.ilike.%${q}%,email.ilike.%${q}%`
    );
  }

  const sortBy = filters.sortBy ?? "registration_date";
  const ascending = filters.sortOrder === "asc";
  query = query.order(sortBy, { ascending });

  const { data, error } = await query;
  if (error) throw new Error(extractErrorMessage(error, "Unable to load patients."));
  return (data ?? []) as Patient[];
}

export async function getPatientById(id: string): Promise<Patient> {
  const { data, error } = await supabase
    .from("patients")
    .select("*")
    .eq("id", id)
    .single();
  if (error) throw new Error(extractErrorMessage(error, "Unable to load patient details."));
  return data as Patient;
}

export async function createPatient(input: PatientInput): Promise<Patient> {
  const { data: userData } = await supabase.auth.getUser();
  const payload = {
    ...input,
    email: input.email?.trim() || null,
    address: input.address?.trim() || null,
    emergency_contact_name: input.emergency_contact_name?.trim() || null,
    emergency_contact_phone: input.emergency_contact_phone?.trim() || null,
    chronic_conditions: input.chronic_conditions?.trim() || null,
    notes: input.notes?.trim() || null,
    created_by: userData.user?.id ?? null,
  };

  const { data, error } = await supabase
    .from("patients")
    .insert(payload)
    .select("*")
    .single();

  if (error) throw new Error(extractErrorMessage(error, "Failed to register patient."));
  return data as Patient;
}

export async function updatePatient(id: string, input: Partial<PatientInput>): Promise<Patient> {
  const payload = {
    ...input,
    ...(input.email !== undefined ? { email: input.email?.trim() || null } : {}),
    ...(input.address !== undefined ? { address: input.address?.trim() || null } : {}),
    ...(input.emergency_contact_name !== undefined
      ? { emergency_contact_name: input.emergency_contact_name?.trim() || null }
      : {}),
    ...(input.emergency_contact_phone !== undefined
      ? { emergency_contact_phone: input.emergency_contact_phone?.trim() || null }
      : {}),
    ...(input.chronic_conditions !== undefined
      ? { chronic_conditions: input.chronic_conditions?.trim() || null }
      : {}),
    ...(input.notes !== undefined ? { notes: input.notes?.trim() || null } : {}),
  };

  const { data, error } = await supabase
    .from("patients")
    .update(payload)
    .eq("id", id)
    .select("*")
    .single();

  if (error) throw new Error(extractErrorMessage(error, "Failed to update patient."));
  return data as Patient;
}

export async function setPatientArchived(id: string, archived: boolean): Promise<Patient> {
  const { data, error } = await supabase
    .from("patients")
    .update({ is_archived: archived })
    .eq("id", id)
    .select("*")
    .single();

  if (error) {
    throw new Error(
      extractErrorMessage(error, archived ? "Failed to archive patient." : "Failed to restore patient.")
    );
  }
  return data as Patient;
}
