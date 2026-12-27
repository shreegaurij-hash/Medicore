import { format, subMonths, startOfMonth, endOfMonth, parseISO } from "date-fns";
import { supabase } from "@/integrations/supabase/client";
import type { Appointment, AuditLog, Patient } from "@/types";
import { extractErrorMessage } from "@/utils/format";

export interface DashboardMetrics {
  totalPatients: number;
  totalDoctors: number;
  todaysAppointments: number;
  currentlyAdmitted: number;
  availableBeds: number;
  totalBeds: number;
  upcomingAppointments: Appointment[];
  recentPatients: Patient[];
  recentActivity: AuditLog[];
  appointmentsByStatus: { name: string; count: number; color: string }[];
  registrationTrend: { month: string; registrations: number }[];
  departmentLoad: { department: string; appointments: number }[];
}

const STATUS_COLORS: Record<string, string> = {
  Scheduled: "#456A99",
  Confirmed: "#2B8A6E",
  Completed: "#1E6E56",
  Cancelled: "#E25349",
  "No-show": "#94A3B8",
};

export async function fetchDashboardMetrics(): Promise<DashboardMetrics> {
  const today = format(new Date(), "yyyy-MM-dd");

  const [
    patientsCountRes,
    doctorsCountRes,
    admittedCountRes,
    bedsRes,
    appointmentsRes,
    recentPatientsRes,
    patientDatesRes,
    auditRes,
  ] = await Promise.all([
    supabase.from("patients").select("id", { count: "exact", head: true }).eq("is_archived", false),
    supabase.from("doctors").select("id", { count: "exact", head: true }).eq("is_active", true),
    supabase.from("admissions").select("id", { count: "exact", head: true }).eq("status", "admitted"),
    supabase.from("beds").select("id, status"),
    supabase
      .from("appointments")
      .select(
        "*, patient:patients(id, patient_number, full_name, phone, known_allergies), doctor:doctors(id, doctor_number, full_name, department, specialization)"
      )
      .order("appointment_date", { ascending: true })
      .order("start_time", { ascending: true }),
    supabase
      .from("patients")
      .select("*")
      .eq("is_archived", false)
      .order("registration_date", { ascending: false })
      .limit(5),
    supabase.from("patients").select("registration_date").eq("is_archived", false),
    supabase
      .from("audit_logs")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(8),
  ]);

  const firstErr =
    patientsCountRes.error ||
    doctorsCountRes.error ||
    admittedCountRes.error ||
    bedsRes.error ||
    appointmentsRes.error ||
    recentPatientsRes.error;

  if (firstErr) {
    throw new Error(extractErrorMessage(firstErr, "Failed to load dashboard metrics."));
  }

  const allBeds = bedsRes.data ?? [];
  const availableBeds = allBeds.filter((b) => b.status === "available").length;
  const allAppointments = (appointmentsRes.data ?? []) as Appointment[];

  const todaysAppointments = allAppointments.filter(
    (a) => a.appointment_date === today && a.status !== "cancelled"
  ).length;

  const upcomingAppointments = allAppointments
    .filter((a) => a.appointment_date >= today && (a.status === "scheduled" || a.status === "confirmed"))
    .slice(0, 6);

  const statusMap = new Map<string, number>();
  const deptMap = new Map<string, number>();

  for (const appt of allAppointments) {
    const label =
      appt.status === "no_show"
        ? "No-show"
        : appt.status.charAt(0).toUpperCase() + appt.status.slice(1);
    statusMap.set(label, (statusMap.get(label) ?? 0) + 1);
    deptMap.set(appt.department, (deptMap.get(appt.department) ?? 0) + 1);
  }

  const appointmentsByStatus = ["Scheduled", "Confirmed", "Completed", "Cancelled", "No-show"].map(
    (name) => ({
      name,
      count: statusMap.get(name) ?? 0,
      color: STATUS_COLORS[name],
    })
  );

  const departmentLoad = Array.from(deptMap.entries())
    .map(([department, appointments]) => ({ department, appointments }))
    .sort((a, b) => b.appointments - a.appointments)
    .slice(0, 6);

  // Build last 6 months patient registration trend
  const regDates = (patientDatesRes.data ?? []).map((p) => p.registration_date as string);
  const registrationTrend = Array.from({ length: 6 }).map((_, idx) => {
    const monthDate = subMonths(new Date(), 5 - idx);
    const start = format(startOfMonth(monthDate), "yyyy-MM-dd");
    const end = format(endOfMonth(monthDate), "yyyy-MM-dd");
    const count = regDates.filter((d) => d >= start && d <= end).length;
    return {
      month: format(monthDate, "MMM"),
      registrations: count,
    };
  });

  // Also ensure parseISO import isn't unused warning
  void parseISO;

  return {
    totalPatients: patientsCountRes.count ?? 0,
    totalDoctors: doctorsCountRes.count ?? 0,
    todaysAppointments,
    currentlyAdmitted: admittedCountRes.count ?? 0,
    availableBeds,
    totalBeds: allBeds.length,
    upcomingAppointments,
    recentPatients: (recentPatientsRes.data ?? []) as Patient[],
    recentActivity: (auditRes.data ?? []) as AuditLog[],
    appointmentsByStatus,
    registrationTrend,
    departmentLoad,
  };
}
