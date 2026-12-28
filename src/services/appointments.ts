import { supabase } from "@/integrations/supabase/client";
import type { Appointment, AppointmentStatus } from "@/types";
import { extractErrorMessage } from "@/utils/format";
import { notifyCoveWebhook } from "@/services/webhooks";

export interface AppointmentInput {
  patient_id: string;
  doctor_id: string;
  appointment_date: string;
  start_time: string;
  end_time: string;
  department: string;
  reason: string;
  status?: AppointmentStatus;
  notes?: string | null;
}

export interface AppointmentFilters {
  search?: string;
  status?: string;
  doctorId?: string;
  patientId?: string;
  dateFrom?: string;
  dateTo?: string;
}

const APPOINTMENT_SELECT = `
  *,
  patient:patients(id, patient_number, full_name, phone, known_allergies),
  doctor:doctors(id, doctor_number, full_name, department, specialization)
`;

export async function listAppointments(filters: AppointmentFilters = {}): Promise<Appointment[]> {
  let query = supabase
    .from("appointments")
    .select(APPOINTMENT_SELECT)
    .order("appointment_date", { ascending: false })
    .order("start_time", { ascending: true });

  if (filters.status && filters.status !== "all") {
    query = query.eq("status", filters.status);
  }
  if (filters.doctorId && filters.doctorId !== "all") {
    query = query.eq("doctor_id", filters.doctorId);
  }
  if (filters.patientId) {
    query = query.eq("patient_id", filters.patientId);
  }
  if (filters.dateFrom) {
    query = query.gte("appointment_date", filters.dateFrom);
  }
  if (filters.dateTo) {
    query = query.lte("appointment_date", filters.dateTo);
  }

  const { data, error } = await query;
  if (error) throw new Error(extractErrorMessage(error, "Unable to load appointments."));

  let rows = (data ?? []) as Appointment[];
  if (filters.search?.trim()) {
    const q = filters.search.trim().toLowerCase();
    rows = rows.filter(
      (a) =>
        a.patient?.full_name.toLowerCase().includes(q) ||
        a.patient?.patient_number.toLowerCase().includes(q) ||
        a.doctor?.full_name.toLowerCase().includes(q) ||
        a.department.toLowerCase().includes(q) ||
        a.reason.toLowerCase().includes(q)
    );
  }
  return rows;
}

export async function createAppointment(input: AppointmentInput): Promise<Appointment> {
  const { data: userData } = await supabase.auth.getUser();
  const { data, error } = await supabase
    .from("appointments")
    .insert({
      ...input,
      status: input.status ?? "scheduled",
      notes: input.notes?.trim() || null,
      created_by: userData.user?.id ?? null,
    })
    .select(APPOINTMENT_SELECT)
    .single();

  if (error) throw new Error(extractErrorMessage(error, "Failed to book appointment."));
  notifyCoveWebhook({
    event: "appointments.created",
    table: "appointments",
    record: data as unknown as Record<string, unknown>,
  });
  return data as Appointment;
}

export async function updateAppointment(
  id: string,
  input: Partial<AppointmentInput> & { cancellation_reason?: string | null }
): Promise<Appointment> {
  const { data, error } = await supabase
    .from("appointments")
    .update({
      ...input,
      ...(input.notes !== undefined ? { notes: input.notes?.trim() || null } : {}),
    })
    .eq("id", id)
    .select(APPOINTMENT_SELECT)
    .single();

  if (error) throw new Error(extractErrorMessage(error, "Failed to update appointment."));
  notifyCoveWebhook({
    event: input.status === "cancelled" ? "appointments.cancelled" : "appointments.updated",
    table: "appointments",
    record: data as unknown as Record<string, unknown>,
  });
  return data as Appointment;
}

export async function deleteAppointment(id: string): Promise<void> {
  const { error } = await supabase.from("appointments").delete().eq("id", id);
  if (error) throw new Error(extractErrorMessage(error, "Failed to delete appointment."));
  notifyCoveWebhook({
    event: "appointments.deleted",
    table: "appointments",
    record: { id },
  });
}
