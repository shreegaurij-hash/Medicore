import { Badge } from "@/components/ui/badge";
import type {
  AdmissionStatus,
  AppointmentStatus,
  AvailabilityStatus,
  BedStatus,
  LabParameterFlag,
  LabReportStatus,
  PaymentStatus,
  UserRole,
} from "@/types";
import { ROLE_LABELS } from "@/utils/permissions";

export function AppointmentStatusBadge({ status }: { status: AppointmentStatus }) {
  const map: Record<AppointmentStatus, { label: string; variant: "info" | "success" | "muted" | "destructive" | "warning"; dot: string }> = {
    scheduled: { label: "Scheduled", variant: "info", dot: "bg-info" },
    confirmed: { label: "Confirmed", variant: "success", dot: "bg-success" },
    completed: { label: "Completed", variant: "muted", dot: "bg-emerald-600" },
    cancelled: { label: "Cancelled", variant: "destructive", dot: "bg-destructive" },
    no_show: { label: "No-show", variant: "warning", dot: "bg-warning" },
  };
  const cfg = map[status] ?? map.scheduled;
  return (
    <Badge variant={cfg.variant}>
      <span className={`h-1.5 w-1.5 rounded-full ${cfg.dot}`} />
      {cfg.label}
    </Badge>
  );
}

export function BedStatusBadge({ status }: { status: BedStatus }) {
  const map: Record<BedStatus, { label: string; variant: "success" | "default" | "warning" | "muted"; dot: string }> = {
    available: { label: "Available", variant: "success", dot: "bg-success" },
    occupied: { label: "Occupied", variant: "default", dot: "bg-primary" },
    cleaning: { label: "Cleaning", variant: "warning", dot: "bg-warning" },
    maintenance: { label: "Maintenance", variant: "muted", dot: "bg-slate-400" },
  };
  const cfg = map[status] ?? map.available;
  return (
    <Badge variant={cfg.variant}>
      <span className={`h-1.5 w-1.5 rounded-full ${cfg.dot}`} />
      {cfg.label}
    </Badge>
  );
}

export function AdmissionStatusBadge({ status }: { status: AdmissionStatus }) {
  const map: Record<AdmissionStatus, { label: string; variant: "default" | "success" | "info" }> = {
    admitted: { label: "Admitted", variant: "default" },
    discharged: { label: "Discharged", variant: "success" },
    transferred: { label: "Transferred", variant: "info" },
  };
  const cfg = map[status] ?? map.admitted;
  return <Badge variant={cfg.variant}>{cfg.label}</Badge>;
}

export function AvailabilityBadge({ status }: { status: AvailabilityStatus }) {
  const map: Record<AvailabilityStatus, { label: string; variant: "success" | "info" | "warning" | "muted" | "destructive"; dot: string }> = {
    available: { label: "Available", variant: "success", dot: "bg-success" },
    on_duty: { label: "On Duty", variant: "info", dot: "bg-info" },
    in_consultation: { label: "In Consultation", variant: "warning", dot: "bg-warning" },
    on_leave: { label: "On Leave", variant: "muted", dot: "bg-slate-400" },
    unavailable: { label: "Unavailable", variant: "destructive", dot: "bg-destructive" },
  };
  const cfg = map[status] ?? map.available;
  return (
    <Badge variant={cfg.variant}>
      <span className={`h-1.5 w-1.5 rounded-full ${cfg.dot}`} />
      {cfg.label}
    </Badge>
  );
}

export function RoleBadge({ role }: { role: UserRole }) {
  const variantMap: Record<UserRole, "default" | "info" | "success" | "warning" | "muted"> = {
    admin: "default",
    doctor: "info",
    nurse: "success",
    receptionist: "warning",
    patient: "muted",
  };
  return <Badge variant={variantMap[role] ?? "muted"}>{ROLE_LABELS[role] ?? role}</Badge>;
}

export function PaymentStatusBadge({ status }: { status: PaymentStatus }) {
  const map: Record<PaymentStatus, { label: string; variant: "success" | "warning" | "destructive"; dot: string }> = {
    paid: { label: "Paid", variant: "success", dot: "bg-success" },
    partially_paid: { label: "Partially Paid", variant: "warning", dot: "bg-warning" },
    pending: { label: "Pending", variant: "destructive", dot: "bg-destructive" },
  };
  const cfg = map[status] ?? map.pending;
  return (
    <Badge variant={cfg.variant}>
      <span className={`h-1.5 w-1.5 rounded-full ${cfg.dot}`} />
      {cfg.label}
    </Badge>
  );
}

export function LabStatusBadge({ status }: { status: LabReportStatus }) {
  const map: Record<LabReportStatus, { label: string; variant: "success" | "info" | "warning"; dot: string }> = {
    completed: { label: "Completed", variant: "success", dot: "bg-success" },
    processing: { label: "Processing", variant: "info", dot: "bg-info" },
    pending: { label: "Pending", variant: "warning", dot: "bg-warning" },
  };
  const cfg = map[status] ?? map.pending;
  return (
    <Badge variant={cfg.variant}>
      <span className={`h-1.5 w-1.5 rounded-full ${cfg.dot}`} />
      {cfg.label}
    </Badge>
  );
}

export function LabFlagBadge({ flag }: { flag: LabParameterFlag }) {
  const map: Record<LabParameterFlag, { variant: "success" | "destructive" | "warning" }> = {
    Normal: { variant: "success" },
    High: { variant: "destructive" },
    Low: { variant: "warning" },
  };
  const cfg = map[flag] ?? map.Normal;
  return (
    <Badge variant={cfg.variant} className="text-[11px] py-0">
      {flag}
    </Badge>
  );
}
