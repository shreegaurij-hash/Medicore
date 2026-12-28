import { supabase } from "@/integrations/supabase/client";
import type { Admission, Bed, BedStatus, BedType } from "@/types";
import { extractErrorMessage } from "@/utils/format";
import { notifyCoveWebhook } from "@/services/webhooks";

export interface AdmissionInput {
  patient_id: string;
  doctor_id: string;
  bed_id: string;
  ward_name: string;
  reason: string;
  admission_date?: string;
}

export interface BedInput {
  ward_name: string;
  room_number: string;
  bed_number: string;
  floor: number;
  bed_type: BedType;
  daily_rate: number;
  status?: BedStatus;
  notes?: string | null;
}

const ADMISSION_SELECT = `
  *,
  patient:patients(id, patient_number, full_name, blood_group, known_allergies),
  doctor:doctors(id, doctor_number, full_name, department),
  bed:beds(id, ward_name, room_number, bed_number, bed_type, floor, status)
`;

export async function listBeds(): Promise<Bed[]> {
  const { data, error } = await supabase
    .from("beds")
    .select("*")
    .order("ward_name", { ascending: true })
    .order("room_number", { ascending: true })
    .order("bed_number", { ascending: true });

  if (error) throw new Error(extractErrorMessage(error, "Unable to load beds."));
  return (data ?? []) as Bed[];
}

export async function createBed(input: BedInput): Promise<Bed> {
  const { data, error } = await supabase
    .from("beds")
    .insert({
      ...input,
      status: input.status ?? "available",
      notes: input.notes?.trim() || null,
    })
    .select("*")
    .single();
  if (error) throw new Error(extractErrorMessage(error, "Failed to add bed."));
  return data as Bed;
}

export async function updateBedStatus(id: string, status: BedStatus): Promise<Bed> {
  const { data, error } = await supabase
    .from("beds")
    .update({ status })
    .eq("id", id)
    .select("*")
    .single();
  if (error) throw new Error(extractErrorMessage(error, "Failed to update bed status."));
  notifyCoveWebhook({
    event: "beds.updated",
    table: "beds",
    record: data as unknown as Record<string, unknown>,
  });
  return data as Bed;
}

export async function listAdmissions(filters: { status?: string; patientId?: string } = {}): Promise<Admission[]> {
  let query = supabase
    .from("admissions")
    .select(ADMISSION_SELECT)
    .order("admission_date", { ascending: false });

  if (filters.status && filters.status !== "all") {
    query = query.eq("status", filters.status);
  }
  if (filters.patientId) {
    query = query.eq("patient_id", filters.patientId);
  }

  const { data, error } = await query;
  if (error) throw new Error(extractErrorMessage(error, "Unable to load admissions."));
  return (data ?? []) as Admission[];
}

export async function admitPatient(input: AdmissionInput): Promise<Admission> {
  const { data: userData } = await supabase.auth.getUser();
  const { data, error } = await supabase
    .from("admissions")
    .insert({
      ...input,
      status: "admitted",
      admission_date: input.admission_date ?? new Date().toISOString(),
      created_by: userData.user?.id ?? null,
    })
    .select(ADMISSION_SELECT)
    .single();

  if (error) throw new Error(extractErrorMessage(error, "Failed to admit patient."));
  notifyCoveWebhook({
    event: "admissions.created",
    table: "admissions",
    record: data as unknown as Record<string, unknown>,
  });
  return data as Admission;
}

export async function dischargePatient(id: string, dischargeSummary?: string): Promise<Admission> {
  const { data, error } = await supabase
    .from("admissions")
    .update({
      status: "discharged",
      discharge_date: new Date().toISOString(),
      discharge_summary: dischargeSummary?.trim() || null,
    })
    .eq("id", id)
    .select(ADMISSION_SELECT)
    .single();

  if (error) throw new Error(extractErrorMessage(error, "Failed to discharge patient."));
  notifyCoveWebhook({
    event: "admissions.updated",
    table: "admissions",
    record: data as unknown as Record<string, unknown>,
  });
  return data as Admission;
}
