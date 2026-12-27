import { useEffect, useState, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import {
  Search,
  UserPlus,
  Users,
  Eye,
  Pencil,
  Archive,
  RotateCcw,
  AlertTriangle,
  ArrowUpDown,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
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
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Switch } from "@/components/ui/switch";
import { PageHeader } from "@/components/PageHeader";
import { EmptyState } from "@/components/EmptyState";
import { TableSkeleton } from "@/components/LoadingState";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { useAuth } from "@/hooks/useAuth";
import {
  createPatient,
  listPatients,
  setPatientArchived,
  updatePatient,
} from "@/services/patients";
import { BLOOD_GROUPS, type BloodGroupType, type GenderType, type Patient } from "@/types";
import { formatDate, getAge, getInitials } from "@/utils/format";
import { canArchivePatients, canRegisterPatients } from "@/utils/permissions";

const patientSchema = z.object({
  full_name: z.string().min(2, "Full name is required"),
  date_of_birth: z.string().min(1, "Date of birth is required"),
  gender: z.enum(["male", "female", "other", "prefer_not_to_say"]),
  blood_group: z.enum(["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-", "Unknown"]),
  phone: z.string().min(6, "Valid phone number is required"),
  email: z.string().email("Invalid email").optional().or(z.literal("")),
  address: z.string().optional(),
  emergency_contact_name: z.string().optional(),
  emergency_contact_phone: z.string().optional(),
  allergies_text: z.string().optional(),
  chronic_conditions: z.string().optional(),
  notes: z.string().optional(),
});

type PatientFormValues = z.infer<typeof patientSchema>;

export function PatientsPage() {
  const { configured, user, profile } = useAuth();
  const navigate = useNavigate();

  const [patients, setPatients] = useState<Patient[]>([]);
  const [loading, setLoading] = useState(configured);
  const [search, setSearch] = useState("");
  const [bloodGroup, setBloodGroup] = useState("all");
  const [gender, setGender] = useState("all");
  const [includeArchived, setIncludeArchived] = useState(false);
  const [sortBy, setSortBy] = useState<"registration_date" | "full_name" | "patient_number">(
    "registration_date"
  );
  const [sortOrder, setSortOrder] = useState<"asc" | "desc">("desc");

  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingPatient, setEditingPatient] = useState<Patient | null>(null);
  const [saving, setSaving] = useState(false);

  const [archiveTarget, setArchiveTarget] = useState<Patient | null>(null);
  const [archiving, setArchiving] = useState(false);

  const form = useForm<PatientFormValues>({
    resolver: zodResolver(patientSchema),
    defaultValues: {
      full_name: "",
      date_of_birth: "",
      gender: "prefer_not_to_say",
      blood_group: "Unknown",
      phone: "",
      email: "",
      address: "",
      emergency_contact_name: "",
      emergency_contact_phone: "",
      allergies_text: "",
      chronic_conditions: "",
      notes: "",
    },
  });

  const fetchPatients = useCallback(async () => {
    if (!configured || !user) {
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const data = await listPatients({
        search,
        bloodGroup,
        gender,
        includeArchived,
        sortBy,
        sortOrder,
      });
      setPatients(data);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to load patients.");
    } finally {
      setLoading(false);
    }
  }, [configured, user, search, bloodGroup, gender, includeArchived, sortBy, sortOrder]);

  useEffect(() => {
    const timer = setTimeout(() => {
      void fetchPatients();
    }, 180);
    return () => clearTimeout(timer);
  }, [fetchPatients]);

  const openCreate = () => {
    setEditingPatient(null);
    form.reset({
      full_name: "",
      date_of_birth: "",
      gender: "prefer_not_to_say",
      blood_group: "Unknown",
      phone: "",
      email: "",
      address: "",
      emergency_contact_name: "",
      emergency_contact_phone: "",
      allergies_text: "",
      chronic_conditions: "",
      notes: "",
    });
    setDialogOpen(true);
  };

  const openEdit = (p: Patient) => {
    setEditingPatient(p);
    form.reset({
      full_name: p.full_name,
      date_of_birth: p.date_of_birth,
      gender: p.gender,
      blood_group: p.blood_group,
      phone: p.phone,
      email: p.email ?? "",
      address: p.address ?? "",
      emergency_contact_name: p.emergency_contact_name ?? "",
      emergency_contact_phone: p.emergency_contact_phone ?? "",
      allergies_text: (p.known_allergies ?? []).join(", "),
      chronic_conditions: p.chronic_conditions ?? "",
      notes: p.notes ?? "",
    });
    setDialogOpen(true);
  };

  const onSubmit = async (values: PatientFormValues) => {
    setSaving(true);
    const known_allergies = (values.allergies_text ?? "")
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);

    const payload = {
      full_name: values.full_name.trim(),
      date_of_birth: values.date_of_birth,
      gender: values.gender as GenderType,
      blood_group: values.blood_group as BloodGroupType,
      phone: values.phone.trim(),
      email: values.email || null,
      address: values.address || null,
      emergency_contact_name: values.emergency_contact_name || null,
      emergency_contact_phone: values.emergency_contact_phone || null,
      known_allergies,
      chronic_conditions: values.chronic_conditions || null,
      notes: values.notes || null,
    };

    try {
      if (editingPatient) {
        await updatePatient(editingPatient.id, payload);
        toast.success(`Updated record for ${payload.full_name}.`);
      } else {
        const created = await createPatient(payload);
        toast.success(`Registered ${created.full_name} (${created.patient_number}).`);
      }
      setDialogOpen(false);
      await fetchPatients();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Unable to save patient.");
    } finally {
      setSaving(false);
    }
  };

  const handleToggleArchive = async () => {
    if (!archiveTarget) return;
    setArchiving(true);
    try {
      const next = !archiveTarget.is_archived;
      await setPatientArchived(archiveTarget.id, next);
      toast.success(
        next
          ? `${archiveTarget.full_name} archived.`
          : `${archiveTarget.full_name} restored to active directory.`
      );
      setArchiveTarget(null);
      await fetchPatients();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Action failed.");
    } finally {
      setArchiving(false);
    }
  };

  const toggleSort = (col: "registration_date" | "full_name" | "patient_number") => {
    if (sortBy === col) {
      setSortOrder((prev) => (prev === "asc" ? "desc" : "asc"));
    } else {
      setSortBy(col);
      setSortOrder("asc");
    }
  };

  const allowWrite = canRegisterPatients(profile?.role);
  const allowArchive = canArchivePatients(profile?.role);

  return (
    <div className="space-y-5 animate-fade-in">
      <PageHeader
        title="Patients"
        description="Register, search, and maintain patient demographics, allergies, and medical dossiers."
        badge={
          <Badge variant="secondary" className="tabular-nums">
            {patients.length}
          </Badge>
        }
        actions={
          <Button onClick={openCreate} disabled={!configured || !allowWrite}>
            <UserPlus className="h-4 w-4" />
            Register Patient
          </Button>
        }
      />

      {/* Filter toolbar */}
      <div className="rounded-xl border border-border bg-card p-3.5 shadow-card flex flex-col lg:flex-row lg:items-center gap-3">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by name, patient ID, phone, or email..."
            className="pl-9"
          />
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <Select value={bloodGroup} onValueChange={setBloodGroup}>
            <SelectTrigger className="w-[140px]">
              <SelectValue placeholder="Blood Group" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Blood Groups</SelectItem>
              {BLOOD_GROUPS.map((bg) => (
                <SelectItem key={bg} value={bg}>
                  {bg}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Select value={gender} onValueChange={setGender}>
            <SelectTrigger className="w-[135px]">
              <SelectValue placeholder="Gender" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Genders</SelectItem>
              <SelectItem value="female">Female</SelectItem>
              <SelectItem value="male">Male</SelectItem>
              <SelectItem value="other">Other</SelectItem>
              <SelectItem value="prefer_not_to_say">Not specified</SelectItem>
            </SelectContent>
          </Select>

          <label className="flex items-center gap-2 rounded-lg border border-border bg-background px-3 h-9 text-xs text-muted-foreground cursor-pointer">
            <Switch checked={includeArchived} onCheckedChange={setIncludeArchived} />
            Show archived
          </label>
        </div>
      </div>

      {/* Directory Table */}
      {!configured ? (
        <EmptyState
          icon={Users}
          title="Supabase required for patient directory"
          description="Connect your Supabase project to register and manage persistent patient records."
        />
      ) : loading ? (
        <TableSkeleton rows={6} cols={6} />
      ) : patients.length === 0 ? (
        <EmptyState
          icon={Users}
          title="No patients found"
          description={
            search || bloodGroup !== "all" || gender !== "all"
              ? "Try adjusting your search or filter criteria."
              : "Get started by registering your first patient."
          }
          action={
            allowWrite ? (
              <Button size="sm" onClick={openCreate}>
                <UserPlus className="h-4 w-4" />
                Register Patient
              </Button>
            ) : undefined
          }
        />
      ) : (
        <div className="rounded-xl border border-border bg-card shadow-card overflow-hidden">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>
                  <button
                    type="button"
                    onClick={() => toggleSort("patient_number")}
                    className="inline-flex items-center gap-1 hover:text-foreground"
                  >
                    Patient ID
                    <ArrowUpDown className="h-3 w-3" />
                  </button>
                </TableHead>
                <TableHead>
                  <button
                    type="button"
                    onClick={() => toggleSort("full_name")}
                    className="inline-flex items-center gap-1 hover:text-foreground"
                  >
                    Patient
                    <ArrowUpDown className="h-3 w-3" />
                  </button>
                </TableHead>
                <TableHead>Blood</TableHead>
                <TableHead>Contact</TableHead>
                <TableHead>Allergies</TableHead>
                <TableHead>
                  <button
                    type="button"
                    onClick={() => toggleSort("registration_date")}
                    className="inline-flex items-center gap-1 hover:text-foreground"
                  >
                    Registered
                    <ArrowUpDown className="h-3 w-3" />
                  </button>
                </TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {patients.map((p) => {
                const age = getAge(p.date_of_birth);
                return (
                  <TableRow key={p.id} className={p.is_archived ? "opacity-60" : undefined}>
                    <TableCell className="font-mono text-xs font-medium text-muted-foreground">
                      {p.patient_number}
                    </TableCell>
                    <TableCell>
                      <button
                        type="button"
                        onClick={() => navigate(`/patients/${p.id}`)}
                        className="flex items-center gap-3 text-left group"
                      >
                        <Avatar className="h-8 w-8 border border-border">
                          <AvatarFallback>{getInitials(p.full_name)}</AvatarFallback>
                        </Avatar>
                        <div>
                          <div className="flex items-center gap-1.5">
                            <span className="font-medium text-foreground group-hover:text-primary transition-colors">
                              {p.full_name}
                            </span>
                            {p.is_archived && <Badge variant="muted">Archived</Badge>}
                          </div>
                          <p className="text-xs text-muted-foreground capitalize">
                            {age !== null ? `${age} yrs` : "—"} · {p.gender.replace(/_/g, " ")}
                          </p>
                        </div>
                      </button>
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline" className="font-semibold tabular-nums">
                        {p.blood_group}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <div className="text-xs">
                        <p className="text-foreground tabular-nums">{p.phone}</p>
                        <p className="text-muted-foreground truncate max-w-[180px]">
                          {p.email || "—"}
                        </p>
                      </div>
                    </TableCell>
                    <TableCell>
                      {p.known_allergies && p.known_allergies.length > 0 ? (
                        <div className="flex flex-wrap gap-1 max-w-[180px]">
                          {p.known_allergies.slice(0, 2).map((allergy) => (
                            <Badge key={allergy} variant="destructive" className="text-[11px] py-0">
                              <AlertTriangle className="h-3 w-3" />
                              {allergy}
                            </Badge>
                          ))}
                          {p.known_allergies.length > 2 && (
                            <Badge variant="muted" className="text-[11px] py-0">
                              +{p.known_allergies.length - 2}
                            </Badge>
                          )}
                        </div>
                      ) : (
                        <span className="text-xs text-muted-foreground">None documented</span>
                      )}
                    </TableCell>
                    <TableCell className="text-xs text-muted-foreground whitespace-nowrap">
                      {formatDate(p.registration_date)}
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="inline-flex items-center gap-1">
                        <Button
                          variant="ghost"
                          size="icon-sm"
                          title="View profile"
                          onClick={() => navigate(`/patients/${p.id}`)}
                        >
                          <Eye className="h-4 w-4 text-muted-foreground" />
                        </Button>
                        {allowWrite && (
                          <Button
                            variant="ghost"
                            size="icon-sm"
                            title="Edit patient"
                            onClick={() => openEdit(p)}
                          >
                            <Pencil className="h-4 w-4 text-muted-foreground" />
                          </Button>
                        )}
                        {allowArchive && (
                          <Button
                            variant="ghost"
                            size="icon-sm"
                            title={p.is_archived ? "Restore patient" : "Archive patient"}
                            onClick={() => setArchiveTarget(p)}
                          >
                            {p.is_archived ? (
                              <RotateCcw className="h-4 w-4 text-success" />
                            ) : (
                              <Archive className="h-4 w-4 text-muted-foreground" />
                            )}
                          </Button>
                        )}
                      </div>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </div>
      )}

      {/* Register / Edit Modal */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>
              {editingPatient ? "Edit Patient Profile" : "Register New Patient"}
            </DialogTitle>
            <DialogDescription>
              {editingPatient
                ? `Updating ${editingPatient.patient_number} — ${editingPatient.full_name}`
                : "A unique human-readable patient ID will be generated automatically."}
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5 sm:col-span-2">
                <Label htmlFor="p-name">Full Name *</Label>
                <Input id="p-name" placeholder="e.g. Clara Jenkins" {...form.register("full_name")} />
                {form.formState.errors.full_name && (
                  <p className="text-xs text-destructive">{form.formState.errors.full_name.message}</p>
                )}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="p-dob">Date of Birth *</Label>
                <Input id="p-dob" type="date" {...form.register("date_of_birth")} />
                {form.formState.errors.date_of_birth && (
                  <p className="text-xs text-destructive">
                    {form.formState.errors.date_of_birth.message}
                  </p>
                )}
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label>Gender</Label>
                  <Select
                    value={form.watch("gender")}
                    onValueChange={(v) => form.setValue("gender", v as GenderType)}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="female">Female</SelectItem>
                      <SelectItem value="male">Male</SelectItem>
                      <SelectItem value="other">Other</SelectItem>
                      <SelectItem value="prefer_not_to_say">Not specified</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1.5">
                  <Label>Blood Group</Label>
                  <Select
                    value={form.watch("blood_group")}
                    onValueChange={(v) => form.setValue("blood_group", v as BloodGroupType)}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {BLOOD_GROUPS.map((bg) => (
                        <SelectItem key={bg} value={bg}>
                          {bg}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="p-phone">Phone *</Label>
                <Input id="p-phone" placeholder="+1-555-0192" {...form.register("phone")} />
                {form.formState.errors.phone && (
                  <p className="text-xs text-destructive">{form.formState.errors.phone.message}</p>
                )}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="p-email">Email</Label>
                <Input id="p-email" type="email" placeholder="patient@example.test" {...form.register("email")} />
                {form.formState.errors.email && (
                  <p className="text-xs text-destructive">{form.formState.errors.email.message}</p>
                )}
              </div>

              <div className="space-y-1.5 sm:col-span-2">
                <Label htmlFor="p-address">Address</Label>
                <Input id="p-address" placeholder="Street, apartment, city" {...form.register("address")} />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="p-ec-name">Emergency Contact Name</Label>
                <Input id="p-ec-name" placeholder="Full name" {...form.register("emergency_contact_name")} />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="p-ec-phone">Emergency Contact Phone</Label>
                <Input id="p-ec-phone" placeholder="+1-555-0299" {...form.register("emergency_contact_phone")} />
              </div>

              <div className="space-y-1.5 sm:col-span-2">
                <Label htmlFor="p-allergies">Known Allergies (comma-separated)</Label>
                <Input
                  id="p-allergies"
                  placeholder="e.g. Penicillin, Latex, Aspirin"
                  {...form.register("allergies_text")}
                />
              </div>

              <div className="space-y-1.5 sm:col-span-2">
                <Label htmlFor="p-chronic">Chronic Conditions / Medical History</Label>
                <Input
                  id="p-chronic"
                  placeholder="e.g. Hypertension, Type 2 Diabetes"
                  {...form.register("chronic_conditions")}
                />
              </div>

              <div className="space-y-1.5 sm:col-span-2">
                <Label htmlFor="p-notes">Notes</Label>
                <Textarea id="p-notes" placeholder="Optional intake notes..." {...form.register("notes")} />
              </div>
            </div>

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={saving}>
                {saving
                  ? "Saving..."
                  : editingPatient
                  ? "Save Changes"
                  : "Register Patient"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Archive / Restore Confirmation */}
      <ConfirmDialog
        open={Boolean(archiveTarget)}
        onOpenChange={(open) => !open && setArchiveTarget(null)}
        title={archiveTarget?.is_archived ? "Restore patient record?" : "Archive patient record?"}
        description={
          archiveTarget?.is_archived
            ? `${archiveTarget.full_name} will return to the active patient directory.`
            : `${archiveTarget?.full_name} will be hidden from the active directory while preserving their medical, appointment, and admission history.`
        }
        confirmLabel={archiveTarget?.is_archived ? "Restore" : "Archive"}
        destructive={!archiveTarget?.is_archived}
        loading={archiving}
        onConfirm={handleToggleArchive}
      />
    </div>
  );
}
