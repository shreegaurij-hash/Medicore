import { useEffect, useState, useCallback, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { format, startOfWeek, addDays, parseISO } from "date-fns";
import {
  CalendarDays,
  CalendarPlus,
  Search,
  List,
  Calendar as CalendarIcon,
  CheckCircle2,
  XCircle,
  Clock,
  ChevronLeft,
  ChevronRight,
  RefreshCcw,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { PageHeader } from "@/components/PageHeader";
import { AppointmentStatusBadge } from "@/components/StatusBadge";
import { EmptyState } from "@/components/EmptyState";
import { TableSkeleton } from "@/components/LoadingState";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { useAuth } from "@/hooks/useAuth";
import {
  createAppointment,
  listAppointments,
  updateAppointment,
} from "@/services/appointments";
import { listPatients } from "@/services/patients";
import { listDoctors } from "@/services/doctors";
import {
  DEPARTMENTS,
  type Appointment,
  type AppointmentStatus,
  type Doctor,
  type Patient,
} from "@/types";
import { formatDate, formatTime } from "@/utils/format";

const appointmentSchema = z
  .object({
    patient_id: z.string().min(1, "Select a patient"),
    doctor_id: z.string().min(1, "Select a doctor"),
    appointment_date: z.string().min(1, "Select a date"),
    start_time: z.string().min(1, "Select start time"),
    end_time: z.string().min(1, "Select end time"),
    department: z.string().min(1, "Select department"),
    reason: z.string().min(2, "Provide a reason for visit"),
    notes: z.string().optional(),
  })
  .refine((v) => v.end_time > v.start_time, {
    message: "End time must be after start time",
    path: ["end_time"],
  });

type AppointmentFormValues = z.infer<typeof appointmentSchema>;

export function AppointmentsPage() {
  const { configured, user } = useAuth();
  const navigate = useNavigate();

  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [patients, setPatients] = useState<Patient[]>([]);
  const [doctors, setDoctors] = useState<Doctor[]>([]);
  const [loading, setLoading] = useState(configured);

  const [view, setView] = useState<"table" | "calendar">("table");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [doctorFilter, setDoctorFilter] = useState("all");
  const [weekAnchor, setWeekAnchor] = useState<Date>(startOfWeek(new Date(), { weekStartsOn: 1 }));

  const [dialogOpen, setDialogOpen] = useState(false);
  const [rescheduling, setRescheduling] = useState<Appointment | null>(null);
  const [saving, setSaving] = useState(false);

  const [cancelTarget, setCancelTarget] = useState<Appointment | null>(null);
  const [cancelling, setCancelling] = useState(false);

  const form = useForm<AppointmentFormValues>({
    resolver: zodResolver(appointmentSchema),
    defaultValues: {
      patient_id: "",
      doctor_id: "",
      appointment_date: format(new Date(), "yyyy-MM-dd"),
      start_time: "09:00",
      end_time: "09:30",
      department: "Cardiology",
      reason: "",
      notes: "",
    },
  });

  const loadData = useCallback(async () => {
    if (!configured || !user) {
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const [appts, pts, docs] = await Promise.all([
        listAppointments({
          search,
          status: statusFilter,
          doctorId: doctorFilter,
        }),
        listPatients({ sortBy: "full_name", sortOrder: "asc" }),
        listDoctors(),
      ]);
      setAppointments(appts);
      setPatients(pts);
      setDoctors(docs);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to load appointments.");
    } finally {
      setLoading(false);
    }
  }, [configured, user, search, statusFilter, doctorFilter]);

  useEffect(() => {
    const timer = setTimeout(() => void loadData(), 160);
    return () => clearTimeout(timer);
  }, [loadData]);

  const openBook = () => {
    setRescheduling(null);
    form.reset({
      patient_id: patients[0]?.id ?? "",
      doctor_id: doctors[0]?.id ?? "",
      appointment_date: format(new Date(), "yyyy-MM-dd"),
      start_time: "10:00",
      end_time: "10:30",
      department: doctors[0]?.department ?? "Cardiology",
      reason: "",
      notes: "",
    });
    setDialogOpen(true);
  };

  const openReschedule = (appt: Appointment) => {
    setRescheduling(appt);
    form.reset({
      patient_id: appt.patient_id,
      doctor_id: appt.doctor_id,
      appointment_date: appt.appointment_date,
      start_time: appt.start_time.slice(0, 5),
      end_time: appt.end_time.slice(0, 5),
      department: appt.department,
      reason: appt.reason,
      notes: appt.notes ?? "",
    });
    setDialogOpen(true);
  };

  const onDoctorChange = (doctorId: string) => {
    form.setValue("doctor_id", doctorId);
    const doc = doctors.find((d) => d.id === doctorId);
    if (doc) form.setValue("department", doc.department);
  };

  const onSubmit = async (values: AppointmentFormValues) => {
    setSaving(true);
    try {
      if (rescheduling) {
        await updateAppointment(rescheduling.id, values);
        toast.success("Appointment rescheduled.");
      } else {
        await createAppointment(values);
        toast.success("Appointment booked successfully.");
      }
      setDialogOpen(false);
      await loadData();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not save appointment.");
    } finally {
      setSaving(false);
    }
  };

  const handleStatusUpdate = async (appt: Appointment, nextStatus: AppointmentStatus) => {
    try {
      await updateAppointment(appt.id, { status: nextStatus });
      toast.success(`Appointment marked as ${nextStatus.replace("_", "-")}.`);
      await loadData();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to update status.");
    }
  };

  const handleConfirmCancel = async () => {
    if (!cancelTarget) return;
    setCancelling(true);
    try {
      await updateAppointment(cancelTarget.id, {
        status: "cancelled",
        cancellation_reason: "Cancelled from scheduling dashboard",
      });
      toast.success("Appointment cancelled. Time slot is now free.");
      setCancelTarget(null);
      await loadData();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to cancel appointment.");
    } finally {
      setCancelling(false);
    }
  };

  const weekDays = useMemo(
    () => Array.from({ length: 7 }).map((_, i) => addDays(weekAnchor, i)),
    [weekAnchor]
  );

  return (
    <div className="space-y-5 animate-fade-in">
      <PageHeader
        title="Appointments"
        description="Schedule, reschedule, and track visits with database-enforced conflict prevention."
        badge={
          <Badge variant="secondary" className="tabular-nums">
            {appointments.length}
          </Badge>
        }
        actions={
          <>
            <div className="inline-flex rounded-lg border border-border bg-card p-0.5 shadow-sm">
              <button
                type="button"
                onClick={() => setView("table")}
                className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors ${
                  view === "table"
                    ? "bg-muted text-foreground"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                <List className="h-3.5 w-3.5" />
                Table
              </button>
              <button
                type="button"
                onClick={() => setView("calendar")}
                className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors ${
                  view === "calendar"
                    ? "bg-muted text-foreground"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                <CalendarIcon className="h-3.5 w-3.5" />
                Week View
              </button>
            </div>
            <Button onClick={openBook} disabled={!configured}>
              <CalendarPlus className="h-4 w-4" />
              Book Appointment
            </Button>
          </>
        }
      />

      {/* Toolbar */}
      <div className="rounded-xl border border-border bg-card p-3.5 shadow-card flex flex-col lg:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by patient, doctor, department, or reason..."
            className="pl-9"
          />
        </div>
        <Select value={statusFilter} onValueChange={setStatusFilter}>
          <SelectTrigger className="lg:w-[165px]">
            <SelectValue placeholder="Status" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Statuses</SelectItem>
            <SelectItem value="scheduled">Scheduled</SelectItem>
            <SelectItem value="confirmed">Confirmed</SelectItem>
            <SelectItem value="completed">Completed</SelectItem>
            <SelectItem value="cancelled">Cancelled</SelectItem>
            <SelectItem value="no_show">No-show</SelectItem>
          </SelectContent>
        </Select>
        <Select value={doctorFilter} onValueChange={setDoctorFilter}>
          <SelectTrigger className="lg:w-[210px]">
            <SelectValue placeholder="Doctor" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Doctors</SelectItem>
            {doctors.map((d) => (
              <SelectItem key={d.id} value={d.id}>
                {d.full_name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {!configured ? (
        <EmptyState
          icon={CalendarDays}
          title="Supabase required for scheduling"
          description="Connect your Supabase project to book appointments and enforce doctor slot availability."
        />
      ) : loading ? (
        <TableSkeleton rows={6} cols={6} />
      ) : view === "calendar" ? (
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-foreground">
              {format(weekDays[0], "MMM d")} – {format(weekDays[6], "MMM d, yyyy")}
            </h3>
            <div className="flex items-center gap-1.5">
              <Button
                variant="outline"
                size="icon-sm"
                onClick={() => setWeekAnchor(addDays(weekAnchor, -7))}
              >
                <ChevronLeft className="h-4 w-4" />
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setWeekAnchor(startOfWeek(new Date(), { weekStartsOn: 1 }))}
              >
                Today
              </Button>
              <Button
                variant="outline"
                size="icon-sm"
                onClick={() => setWeekAnchor(addDays(weekAnchor, 7))}
              >
                <ChevronRight className="h-4 w-4" />
              </Button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-7 gap-3">
            {weekDays.map((day) => {
              const iso = format(day, "yyyy-MM-dd");
              const isToday = iso === format(new Date(), "yyyy-MM-dd");
              const dayAppts = appointments
                .filter((a) => a.appointment_date === iso)
                .sort((a, b) => a.start_time.localeCompare(b.start_time));

              return (
                <Card
                  key={iso}
                  className={`min-h-[220px] p-3 flex flex-col gap-2 ${
                    isToday ? "ring-1 ring-primary/50 border-primary/40" : ""
                  }`}
                >
                  <div className="flex items-center justify-between pb-2 border-b border-border/60">
                    <span className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                      {format(day, "EEE")}
                    </span>
                    <span
                      className={`flex h-6 w-6 items-center justify-center rounded-full text-xs font-semibold tabular-nums ${
                        isToday ? "bg-primary text-white" : "text-foreground"
                      }`}
                    >
                      {format(day, "d")}
                    </span>
                  </div>
                  {dayAppts.length === 0 ? (
                    <p className="text-[11px] text-muted-foreground/70 text-center my-auto">
                      No visits
                    </p>
                  ) : (
                    <div className="space-y-2">
                      {dayAppts.map((a) => (
                        <button
                          key={a.id}
                          type="button"
                          onClick={() => openReschedule(a)}
                          className="w-full rounded-lg border border-border bg-background/80 p-2 text-left transition-all hover:border-primary/40 hover:bg-coral-50/40"
                        >
                          <p className="text-[11px] font-semibold text-primary tabular-nums">
                            {formatTime(a.start_time)}
                          </p>
                          <p className="text-xs font-medium text-foreground truncate">
                            {a.patient?.full_name ?? "Patient"}
                          </p>
                          <p className="text-[10.5px] text-muted-foreground truncate">
                            {a.doctor?.full_name ?? "Doctor"}
                          </p>
                        </button>
                      ))}
                    </div>
                  )}
                </Card>
              );
            })}
          </div>
        </div>
      ) : appointments.length === 0 ? (
        <EmptyState
          icon={CalendarDays}
          title="No appointments found"
          description="Book a new appointment or adjust your status and doctor filters."
          action={
            <Button size="sm" onClick={openBook}>
              <CalendarPlus className="h-4 w-4" />
              Book Appointment
            </Button>
          }
        />
      ) : (
        <div className="rounded-xl border border-border bg-card shadow-card overflow-hidden">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Date & Time</TableHead>
                <TableHead>Patient</TableHead>
                <TableHead>Doctor & Dept</TableHead>
                <TableHead>Reason</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {appointments.map((a) => (
                <TableRow key={a.id}>
                  <TableCell className="whitespace-nowrap">
                    <p className="text-xs font-semibold text-foreground">
                      {formatDate(a.appointment_date)}
                    </p>
                    <p className="text-[11px] text-muted-foreground tabular-nums flex items-center gap-1">
                      <Clock className="h-3 w-3" />
                      {formatTime(a.start_time)} – {formatTime(a.end_time)}
                    </p>
                  </TableCell>
                  <TableCell>
                    <button
                      type="button"
                      onClick={() => navigate(`/patients/${a.patient_id}`)}
                      className="text-left group"
                    >
                      <p className="text-xs font-medium text-foreground group-hover:text-primary">
                        {a.patient?.full_name ?? "Patient"}
                      </p>
                      <p className="text-[11px] font-mono text-muted-foreground">
                        {a.patient?.patient_number}
                      </p>
                    </button>
                  </TableCell>
                  <TableCell>
                    <p className="text-xs font-medium text-foreground">
                      {a.doctor?.full_name ?? "Doctor"}
                    </p>
                    <p className="text-[11px] text-muted-foreground">{a.department}</p>
                  </TableCell>
                  <TableCell className="text-xs text-muted-foreground max-w-[230px]">
                    <p className="line-clamp-2">{a.reason}</p>
                  </TableCell>
                  <TableCell>
                    <AppointmentStatusBadge status={a.status} />
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="inline-flex items-center gap-1">
                      {a.status === "scheduled" && (
                        <Button
                          variant="ghost"
                          size="icon-sm"
                          title="Confirm appointment"
                          onClick={() => void handleStatusUpdate(a, "confirmed")}
                        >
                          <CheckCircle2 className="h-4 w-4 text-success" />
                        </Button>
                      )}
                      {(a.status === "scheduled" || a.status === "confirmed") && (
                        <>
                          <Button
                            variant="ghost"
                            size="sm"
                            className="h-7 px-2 text-[11px]"
                            onClick={() => void handleStatusUpdate(a, "completed")}
                          >
                            Complete
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon-sm"
                            title="Reschedule"
                            onClick={() => openReschedule(a)}
                          >
                            <RefreshCcw className="h-3.5 w-3.5 text-muted-foreground" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon-sm"
                            title="Cancel appointment"
                            onClick={() => setCancelTarget(a)}
                          >
                            <XCircle className="h-4 w-4 text-destructive" />
                          </Button>
                        </>
                      )}
                      {a.status === "confirmed" && (
                        <Button
                          variant="ghost"
                          size="sm"
                          className="h-7 px-2 text-[11px] text-muted-foreground"
                          onClick={() => void handleStatusUpdate(a, "no_show")}
                        >
                          No-show
                        </Button>
                      )}
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}

      {/* Book / Reschedule Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>
              {rescheduling ? "Reschedule Appointment" : "Book New Appointment"}
            </DialogTitle>
            <DialogDescription>
              Overlapping bookings for the same doctor and time slot are blocked automatically by the database.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <div className="space-y-1.5">
              <Label>Patient *</Label>
              <Select
                value={form.watch("patient_id")}
                onValueChange={(v) => form.setValue("patient_id", v)}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select patient" />
                </SelectTrigger>
                <SelectContent>
                  {patients.map((p) => (
                    <SelectItem key={p.id} value={p.id}>
                      {p.full_name} ({p.patient_number})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {form.formState.errors.patient_id && (
                <p className="text-xs text-destructive">
                  {form.formState.errors.patient_id.message}
                </p>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div className="space-y-1.5">
                <Label>Doctor *</Label>
                <Select value={form.watch("doctor_id")} onValueChange={onDoctorChange}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select doctor" />
                  </SelectTrigger>
                  <SelectContent>
                    {doctors.map((d) => (
                      <SelectItem key={d.id} value={d.id}>
                        {d.full_name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label>Department *</Label>
                <Select
                  value={form.watch("department")}
                  onValueChange={(v) => form.setValue("department", v)}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {DEPARTMENTS.map((dept) => (
                      <SelectItem key={dept} value={dept}>
                        {dept}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div className="space-y-1.5 col-span-3 sm:col-span-1">
                <Label htmlFor="a-date">Date *</Label>
                <Input id="a-date" type="date" {...form.register("appointment_date")} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="a-start">Start *</Label>
                <Input id="a-start" type="time" {...form.register("start_time")} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="a-end">End *</Label>
                <Input id="a-end" type="time" {...form.register("end_time")} />
              </div>
            </div>
            {form.formState.errors.end_time && (
              <p className="text-xs text-destructive -mt-2">
                {form.formState.errors.end_time.message}
              </p>
            )}

            <div className="space-y-1.5">
              <Label htmlFor="a-reason">Reason for Visit *</Label>
              <Input
                id="a-reason"
                placeholder="e.g. Follow-up blood pressure check"
                {...form.register("reason")}
              />
              {form.formState.errors.reason && (
                <p className="text-xs text-destructive">{form.formState.errors.reason.message}</p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="a-notes">Notes</Label>
              <Textarea id="a-notes" placeholder="Optional instructions..." {...form.register("notes")} />
            </div>

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={saving}>
                {saving
                  ? "Saving..."
                  : rescheduling
                  ? "Save New Time"
                  : "Confirm Booking"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={Boolean(cancelTarget)}
        onOpenChange={(open) => !open && setCancelTarget(null)}
        title="Cancel this appointment?"
        description={
          cancelTarget
            ? `Cancel ${cancelTarget.patient?.full_name}'s visit with ${cancelTarget.doctor?.full_name} on ${formatDate(cancelTarget.appointment_date)} at ${formatTime(cancelTarget.start_time)}?`
            : ""
        }
        confirmLabel="Cancel Appointment"
        destructive
        loading={cancelling}
        onConfirm={handleConfirmCancel}
      />
    </div>
  );
}

// Keep unused parseISO import avoided cleanly
void parseISO;
