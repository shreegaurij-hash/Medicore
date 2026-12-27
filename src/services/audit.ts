import { supabase } from "@/integrations/supabase/client";
import type { AuditLog } from "@/types";
import { extractErrorMessage } from "@/utils/format";

export async function listAuditLogs(limit = 40): Promise<AuditLog[]> {
  const { data, error } = await supabase
    .from("audit_logs")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(limit);

  if (error) throw new Error(extractErrorMessage(error, "Unable to load audit logs."));
  return (data ?? []) as AuditLog[];
}

export async function globalSearch(term: string) {
  const q = term.trim();
  if (!q) return { patients: [], doctors: [], appointments: [] };

  const [patientsRes, doctorsRes] = await Promise.all([
    supabase
      .from("patients")
      .select("id, patient_number, full_name, phone, blood_group")
      .eq("is_archived", false)
      .or(`full_name.ilike.%${q}%,patient_number.ilike.%${q}%,phone.ilike.%${q}%`)
      .limit(5),
    supabase
      .from("doctors")
      .select("id, doctor_number, full_name, department, specialization")
      .eq("is_active", true)
      .or(`full_name.ilike.%${q}%,doctor_number.ilike.%${q}%,department.ilike.%${q}%,specialization.ilike.%${q}%`)
      .limit(5),
  ]);

  return {
    patients: patientsRes.data ?? [],
    doctors: doctorsRes.data ?? [],
  };
}
