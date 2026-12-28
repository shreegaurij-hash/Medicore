import { supabase } from "@/integrations/supabase/client";
import type { LabReport } from "@/types";
import { extractErrorMessage } from "@/utils/format";

const LAB_REPORT_SELECT = `
  *,
  patient:patients(id, patient_number, full_name, date_of_birth, gender, blood_group, phone),
  doctor:doctors(id, doctor_number, full_name, department, specialization)
`;

export interface LabReportFilters {
  search?: string;
  status?: string;
  testName?: string;
  patientId?: string;
}

export interface LabSummary {
  totalReports: number;
  completedCount: number;
  processingCount: number;
  pendingCount: number;
}

export async function listLabReports(filters: LabReportFilters = {}): Promise<LabReport[]> {
  let query = supabase
    .from("lab_reports")
    .select(LAB_REPORT_SELECT)
    .order("test_date", { ascending: false })
    .order("report_number", { ascending: false });

  if (filters.status && filters.status !== "all") {
    query = query.eq("status", filters.status);
  }
  if (filters.testName && filters.testName !== "all") {
    query = query.eq("test_name", filters.testName);
  }
  if (filters.patientId) {
    query = query.eq("patient_id", filters.patientId);
  }

  const { data, error } = await query;
  if (error) {
    throw new Error(extractErrorMessage(error, "Unable to load laboratory reports."));
  }

  let rows = (data ?? []) as LabReport[];
  if (filters.search?.trim()) {
    const q = filters.search.trim().toLowerCase();
    rows = rows.filter(
      (r) =>
        r.report_number.toLowerCase().includes(q) ||
        r.test_name.toLowerCase().includes(q) ||
        r.patient?.full_name.toLowerCase().includes(q) ||
        r.patient?.patient_number.toLowerCase().includes(q) ||
        r.doctor?.full_name.toLowerCase().includes(q)
    );
  }
  return rows;
}

export function computeLabSummary(reports: LabReport[]): LabSummary {
  let completedCount = 0;
  let processingCount = 0;
  let pendingCount = 0;

  for (const r of reports) {
    if (r.status === "completed") completedCount += 1;
    else if (r.status === "processing") processingCount += 1;
    else if (r.status === "pending") pendingCount += 1;
  }

  return {
    totalReports: reports.length,
    completedCount,
    processingCount,
    pendingCount,
  };
}
