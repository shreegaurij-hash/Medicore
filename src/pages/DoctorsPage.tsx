import { useEffect, useState, useCallback } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import {
  Search,
  Plus,
  Stethoscope,
  Phone,
  Mail,
  Pencil,
  Award,
  Clock,
  DollarSign,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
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
import { PageHeader } from "@/components/PageHeader";
import { AvailabilityBadge } from "@/components/StatusBadge";
import { EmptyState } from "@/components/EmptyState";
import { TableSkeleton } from "@/components/LoadingState";
import { useAuth } from "@/hooks/useAuth";
import { createDoctor, listDoctors, updateDoctor } from "@/services/doctors";
import {
  DAYS_OF_WEEK,
  DEPARTMENTS,
  type AvailabilityStatus,
  type Doctor,
} from "@/types";
import { formatCurrency, getInitials } from "@/utils/format";
import { canManageDoctors } from "@/utils/permissions";

const doctorSchema = z.object({
  full_name: z.string().min(2, "Full name is required"),
  specialization: z.string().min(2, "Specialization is required"),
  department: z.string().min(2, "Department is required"),
  phone: z.string().min(6, "Phone number is required"),
  email: z.string().email("Valid email is required"),
  consultation_fee: z.coerce.number().min(0, "Fee cannot be negative"),
  years_of_experience: z.coerce.number().min(0).max(70),
  availability: z.enum(["available", "on_duty", "in_consultation", "on_leave", "unavailable"]),
  license_number: z.string().optional(),
  bio: z.string().optional(),
});

type DoctorFormValues = z.infer<typeof doctorSchema>;

export function DoctorsPage() {
  const { configured, user, profile } = useAuth();
  const [doctors, setDoctors] = useState<Doctor[]>([]);
  const [loading, setLoading] = useState(configured);
  const [search, setSearch] = useState("");
  const [department, setDepartment] = useState("all");
  const [availability, setAvailability] = useState("all");

  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<Doctor | null>(null);
  const [selectedDays, setSelectedDays] = useState<string[]>(["Mon", "Tue", "Wed", "Thu", "Fri"]);
  const [saving, setSaving] = useState(false);

  const form = useForm<DoctorFormValues>({
    resolver: zodResolver(doctorSchema),
    defaultValues: {
      full_name: "",
      specialization: "",
      department: "Cardiology",
      phone: "",
      email: "",
      consultation_fee: 150,
      years_of_experience: 5,
      availability: "available",
      license_number: "",
      bio: "",
    },
  });

  const loadDoctors = useCallback(async () => {
    if (!configured || !user) {
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const data = await listDoctors({ search, department, availability });
      setDoctors(data);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to load doctors.");
    } finally {
      setLoading(false);
    }
  }, [configured, user, search, department, availability]);

  useEffect(() => {
    const timer = setTimeout(() => void loadDoctors(), 180);
    return () => clearTimeout(timer);
  }, [loadDoctors]);

  const openCreate = () => {
    setEditing(null);
    setSelectedDays(["Mon", "Tue", "Wed", "Thu", "Fri"]);
    form.reset({
      full_name: "",
      specialization: "",
      department: "Cardiology",
      phone: "",
      email: "",
      consultation_fee: 180,
      years_of_experience: 6,
      availability: "available",
      license_number: "",
      bio: "",
    });
    setDialogOpen(true);
  };

  const openEdit = (d: Doctor) => {
    setEditing(d);
    setSelectedDays(d.working_days ?? ["Mon", "Tue", "Wed", "Thu", "Fri"]);
    form.reset({
      full_name: d.full_name,
      specialization: d.specialization,
      department: d.department,
      phone: d.phone,
      email: d.email,
      consultation_fee: d.consultation_fee,
      years_of_experience: d.years_of_experience,
      availability: d.availability,
      license_number: d.license_number ?? "",
      bio: d.bio ?? "",
    });
    setDialogOpen(true);
  };

  const toggleDay = (day: string) => {
    setSelectedDays((prev) =>
      prev.includes(day) ? prev.filter((d) => d !== day) : [...prev, day]
    );
  };

  const onSubmit = async (values: DoctorFormValues) => {
    if (selectedDays.length === 0) {
      toast.error("Select at least one working day.");
      return;
    }
    setSaving(true);
    try {
      if (editing) {
        await updateDoctor(editing.id, { ...values, working_days: selectedDays });
        toast.success(`Updated profile for ${values.full_name}.`);
      } else {
        const created = await createDoctor({ ...values, working_days: selectedDays });
        toast.success(`Added ${created.full_name} (${created.doctor_number}).`);
      }
      setDialogOpen(false);
      await loadDoctors();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to save doctor profile.");
    } finally {
      setSaving(false);
    }
  };

  const allowManage = canManageDoctors(profile?.role);

  return (
    <div className="space-y-5 animate-fade-in">
      <PageHeader
        title="Doctors"
        description="Browse specialists, departments, consultation fees, schedules, and live availability."
        badge={
          <Badge variant="secondary" className="tabular-nums">
            {doctors.length}
          </Badge>
        }
        actions={
          <Button onClick={openCreate} disabled={!configured || !allowManage}>
            <Plus className="h-4 w-4" />
            Add Doctor
          </Button>
        }
      />

      {/* Filters */}
      <div className="rounded-xl border border-border bg-card p-3.5 shadow-card flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search doctors by name, specialty, ID, or department..."
            className="pl-9"
          />
        </div>
        <Select value={department} onValueChange={setDepartment}>
          <SelectTrigger className="sm:w-[180px]">
            <SelectValue placeholder="Department" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Departments</SelectItem>
            {DEPARTMENTS.map((dept) => (
              <SelectItem key={dept} value={dept}>
                {dept}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select value={availability} onValueChange={setAvailability}>
          <SelectTrigger className="sm:w-[170px]">
            <SelectValue placeholder="Availability" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Statuses</SelectItem>
            <SelectItem value="available">Available</SelectItem>
            <SelectItem value="on_duty">On Duty</SelectItem>
            <SelectItem value="in_consultation">In Consultation</SelectItem>
            <SelectItem value="on_leave">On Leave</SelectItem>
            <SelectItem value="unavailable">Unavailable</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {!configured ? (
        <EmptyState
          icon={Stethoscope}
          title="Supabase required for doctor directory"
          description="Connect your Supabase project to view and manage hospital clinicians."
        />
      ) : loading ? (
        <TableSkeleton rows={4} cols={4} />
      ) : doctors.length === 0 ? (
        <EmptyState
          icon={Stethoscope}
          title="No doctors match your filters"
          description="Try clearing the search query or department filter."
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {doctors.map((d) => (
            <Card
              key={d.id}
              className="group transition-all duration-150 hover:shadow-card-hover hover:border-slate-300/80"
            >
              <CardContent className="p-5 space-y-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <Avatar className="h-12 w-12 border border-coral-100">
                      <AvatarFallback className="text-sm font-semibold">
                        {getInitials(d.full_name)}
                      </AvatarFallback>
                    </Avatar>
                    <div className="min-w-0">
                      <p className="font-semibold text-foreground truncate">{d.full_name}</p>
                      <p className="text-xs text-primary font-medium truncate">
                        {d.specialization}
                      </p>
                      <p className="text-[11px] text-muted-foreground font-mono">
                        {d.doctor_number} · {d.department}
                      </p>
                    </div>
                  </div>
                  {allowManage && (
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      title="Edit doctor"
                      onClick={() => openEdit(d)}
                    >
                      <Pencil className="h-3.5 w-3.5 text-muted-foreground" />
                    </Button>
                  )}
                </div>

                <div className="flex items-center justify-between gap-2">
                  <AvailabilityBadge status={d.availability} />
                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-foreground tabular-nums">
                    <DollarSign className="h-3.5 w-3.5 text-muted-foreground" />
                    {formatCurrency(d.consultation_fee).replace("$", "")} / visit
                  </span>
                </div>

                {d.bio && (
                  <p className="text-xs text-muted-foreground line-clamp-2 leading-relaxed">
                    {d.bio}
                  </p>
                )}

                <div className="grid grid-cols-2 gap-2 pt-2 border-t border-border/70 text-xs text-muted-foreground">
                  <div className="flex items-center gap-1.5">
                    <Award className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                    <span>{d.years_of_experience} yrs experience</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <Clock className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                    <span className="truncate">{(d.working_days ?? []).join(", ")}</span>
                  </div>
                  <div className="flex items-center gap-1.5 truncate">
                    <Phone className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                    <span className="truncate tabular-nums">{d.phone}</span>
                  </div>
                  <div className="flex items-center gap-1.5 truncate">
                    <Mail className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                    <span className="truncate">{d.email}</span>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Add / Edit Doctor Modal */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-xl">
          <DialogHeader>
            <DialogTitle>{editing ? "Edit Doctor Profile" : "Add New Doctor"}</DialogTitle>
            <DialogDescription>
              {editing
                ? `Updating ${editing.doctor_number}`
                : "Administrator permission is required by database RLS policies."}
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div className="space-y-1.5 sm:col-span-2">
                <Label htmlFor="d-name">Full Name *</Label>
                <Input id="d-name" placeholder="Dr. Elena Rostova" {...form.register("full_name")} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="d-spec">Specialization *</Label>
                <Input
                  id="d-spec"
                  placeholder="Interventional Cardiology"
                  {...form.register("specialization")}
                />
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
              <div className="space-y-1.5">
                <Label htmlFor="d-phone">Phone *</Label>
                <Input id="d-phone" {...form.register("phone")} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="d-email">Email *</Label>
                <Input id="d-email" type="email" {...form.register("email")} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="d-fee">Consultation Fee ($)</Label>
                <Input id="d-fee" type="number" step="0.01" {...form.register("consultation_fee")} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="d-exp">Years of Experience</Label>
                <Input id="d-exp" type="number" {...form.register("years_of_experience")} />
              </div>
              <div className="space-y-1.5">
                <Label>Availability</Label>
                <Select
                  value={form.watch("availability")}
                  onValueChange={(v) =>
                    form.setValue("availability", v as AvailabilityStatus)
                  }
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="available">Available</SelectItem>
                    <SelectItem value="on_duty">On Duty</SelectItem>
                    <SelectItem value="in_consultation">In Consultation</SelectItem>
                    <SelectItem value="on_leave">On Leave</SelectItem>
                    <SelectItem value="unavailable">Unavailable</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="d-lic">License Number</Label>
                <Input id="d-lic" placeholder="MD-CA-12345" {...form.register("license_number")} />
              </div>
              <div className="space-y-1.5 sm:col-span-2">
                <Label>Working Days</Label>
                <div className="flex flex-wrap gap-1.5">
                  {DAYS_OF_WEEK.map((day) => {
                    const active = selectedDays.includes(day);
                    return (
                      <button
                        key={day}
                        type="button"
                        onClick={() => toggleDay(day)}
                        className={`rounded-md border px-2.5 py-1 text-xs font-medium transition-colors ${
                          active
                            ? "border-primary bg-coral-50 text-coral-700"
                            : "border-border bg-card text-muted-foreground hover:bg-muted"
                        }`}
                      >
                        {day}
                      </button>
                    );
                  })}
                </div>
              </div>
              <div className="space-y-1.5 sm:col-span-2">
                <Label htmlFor="d-bio">Short Bio</Label>
                <Textarea id="d-bio" {...form.register("bio")} />
              </div>
            </div>

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={saving}>
                {saving ? "Saving..." : editing ? "Save Changes" : "Add Doctor"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
