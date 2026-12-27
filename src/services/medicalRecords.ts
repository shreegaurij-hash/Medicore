import { supabase } from "@/integrations/supabase/client";
import type { MedicalRecord, Prescription, Vitals } from "@/types";
import { extractErrorMessage } from "@/utils/format";

export interface MedicalRecordInput {
  patient_id: string;
  doctor_id: string;
  appointment_id?: string | null;
  diagnosis: string;
  icd10_code?: string | null;
  symptoms?: string | null;
  clinical_notes?: string | null;
  treatment_plan?: string | null;
  follow_up_date?: string | null;
}

export interface VitalsInput {
  patient_id: string;
  medical_record_id?: string | null;
  systolic_bp?: number | null;
  diastolic_bp?: number | null;
  heart_rate?: number | null;
  temperature_c?: number | null;
  oxygen_saturation?: number | null;
  respiratory_rate?: number | null;
  notes?: string | null;
}

export interface PrescriptionInput {
  patient_id: string;
  doctor_id: string;
  medical_record_id?: string | null;
  medication_name: string;
  dosage: string;
  frequency: string;
  duration: string;
  instructions?: string | null;
  allergy_warning_acknowledged?: boolean;
  allergy_warning_note?: string | null;
}

const RECORD_SELECT = `
  *,
  patient:patients(id, patient_number, full_name, known_allergies, blood_group),
  doctor:doctors(id, doctor_number, full_name, department),
  vitals(*),
  prescriptions(*, doctor:doctors(id, doctor_number, full_name))
`;

export async function listMedicalRecords(filters: { patientId?: string; search?: string } = {}): Promise<MedicalRecord[]> {
  let query = supabase
    .from("medical_records")
    .select(RECORD_SELECT)
    .order("record_date", { ascending: false });

  if (filters.patientId) {
    query = query.eq("patient_id", filters.patientId);
  }

  const { data, error } = await query;
  if (error) throw new Error(extractErrorMessage(error, "Unable to load medical records."));

  let rows = (data ?? []) as MedicalRecord[];
  if (filters.search?.trim()) {
    const q = filters.search.trim().toLowerCase();
    rows = rows.filter(
      (r) =>
        r.diagnosis.toLowerCase().includes(q) ||
        (r.icd10_code ?? "").toLowerCase().includes(q) ||
        (r.symptoms ?? "").toLowerCase().includes(q) ||
        r.patient?.full_name.toLowerCase().includes(q) ||
        r.patient?.patient_number.toLowerCase().includes(q) ||
        r.doctor?.full_name.toLowerCase().includes(q)
    );
  }
  return rows;
}

export async function createMedicalRecord(input: MedicalRecordInput): Promise<MedicalRecord> {
  const { data: userData } = await supabase.auth.getUser();
  const { data, error } = await supabase
    .from("medical_records")
    .insert({
      ...input,
      appointment_id: input.appointment_id || null,
      icd10_code: input.icd10_code?.trim().toUpperCase() || null,
      symptoms: input.symptoms?.trim() || null,
      clinical_notes: input.clinical_notes?.trim() || null,
      treatment_plan: input.treatment_plan?.trim() || null,
      follow_up_date: input.follow_up_date || null,
      created_by: userData.user?.id ?? null,
    })
    .select(RECORD_SELECT)
    .single();

  if (error) throw new Error(extractErrorMessage(error, "Failed to create medical record."));
  return data as MedicalRecord;
}

export async function listVitals(patientId?: string): Promise<Vitals[]> {
  let query = supabase
    .from("vitals")
    .select("*, patient:patients(id, patient_number, full_name)")
    .order("recorded_at", { ascending: false });

  if (patientId) query = query.eq("patient_id", patientId);
  const { data, error } = await query;
  if (error) throw new Error(extractErrorMessage(error, "Unable to load vitals."));
  return (data ?? []) as Vitals[];
}

export async function recordVitals(input: VitalsInput): Promise<Vitals> {
  const { data: userData } = await supabase.auth.getUser();
  const { data, error } = await supabase
    .from("vitals")
    .insert({
      ...input,
      medical_record_id: input.medical_record_id || null,
      notes: input.notes?.trim() || null,
      recorded_by: userData.user?.id ?? null,
    })
    .select("*, patient:patients(id, patient_number, full_name)")
    .single();

  if (error) throw new Error(extractErrorMessage(error, "Failed to record vitals."));
  return data as Vitals;
}

export async function listPrescriptions(patientId?: string): Promise<Prescription[]> {
  let query = supabase
    .from("prescriptions")
    .select(
      "*, patient:patients(id, patient_number, full_name, known_allergies), doctor:doctors(id, doctor_number, full_name)"
    )
    .order("prescribed_at", { ascending: false });

  if (patientId) query = query.eq("patient_id", patientId);
  const { data, error } = await query;
  if (error) throw new Error(extractErrorMessage(error, "Unable to load prescriptions."));
  return (data ?? []) as Prescription[];
}

export async function createPrescription(input: PrescriptionInput): Promise<Prescription> {
  const { data, error } = await supabase
    .from("prescriptions")
    .insert({
      ...input,
      medical_record_id: input.medical_record_id || null,
      instructions: input.instructions?.trim() || null,
      allergy_warning_acknowledged: Boolean(input.allergy_warning_acknowledged),
      allergy_warning_note: input.allergy_warning_note?.trim() || null,
    })
    .select(
      "*, patient:patients(id, patient_number, full_name, known_allergies), doctor:doctors(id, doctor_number, full_name)"
    )
    .single();

  if (error) throw new Error(extractErrorMessage(error, "Failed to create prescription."));
  return data as Prescription;
}
