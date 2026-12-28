import { supabase } from "@/integrations/supabase/client";
import type { AvailabilityStatus, Doctor } from "@/types";
import { extractErrorMessage } from "@/utils/format";
import { notifyCoveWebhook } from "@/services/webhooks";

export interface DoctorInput {
  full_name: string;
  specialization: string;
  department: string;
  phone: string;
  email: string;
  consultation_fee: number;
  years_of_experience: number;
  availability: AvailabilityStatus;
  working_days: string[];
  license_number?: string | null;
  bio?: string | null;
}

export interface DoctorFilters {
  search?: string;
  department?: string;
  availability?: string;
  includeInactive?: boolean;
}

export async function listDoctors(filters: DoctorFilters = {}): Promise<Doctor[]> {
  let query = supabase.from("doctors").select("*");

  if (!filters.includeInactive) {
    query = query.eq("is_active", true);
  }
  if (filters.department && filters.department !== "all") {
    query = query.eq("department", filters.department);
  }
  if (filters.availability && filters.availability !== "all") {
    query = query.eq("availability", filters.availability);
  }
  if (filters.search?.trim()) {
    const q = filters.search.trim();
    query = query.or(
      `full_name.ilike.%${q}%,doctor_number.ilike.%${q}%,specialization.ilike.%${q}%,department.ilike.%${q}%,email.ilike.%${q}%`
    );
  }

  query = query.order("full_name", { ascending: true });

  const { data, error } = await query;
  if (error) throw new Error(extractErrorMessage(error, "Unable to load doctors."));
  return (data ?? []) as Doctor[];
}

export async function createDoctor(input: DoctorInput): Promise<Doctor> {
  const { data, error } = await supabase
    .from("doctors")
    .insert({
      ...input,
      license_number: input.license_number?.trim() || null,
      bio: input.bio?.trim() || null,
    })
    .select("*")
    .single();

  if (error) throw new Error(extractErrorMessage(error, "Failed to add doctor."));
  return data as Doctor;
}

export async function updateDoctor(id: string, input: Partial<DoctorInput> & { is_active?: boolean }): Promise<Doctor> {
  const { data, error } = await supabase
    .from("doctors")
    .update({
      ...input,
      ...(input.license_number !== undefined
        ? { license_number: input.license_number?.trim() || null }
        : {}),
      ...(input.bio !== undefined ? { bio: input.bio?.trim() || null } : {}),
    })
    .eq("id", id)
    .select("*")
    .single();

  if (error) throw new Error(extractErrorMessage(error, "Failed to update doctor."));
  if (input.availability !== undefined || input.is_active !== undefined) {
    notifyCoveWebhook({
      event: "doctors.availability_updated",
      table: "doctors",
      record: data as unknown as Record<string, unknown>,
    });
  }
  return data as Doctor;
}
