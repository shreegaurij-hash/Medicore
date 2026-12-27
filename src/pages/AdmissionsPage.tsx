import { useEffect, useState, useCallback, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { BedDouble, Plus, LogOut as DischargeIcon, CheckCircle2, Wrench } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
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
import { StatCard } from "@/components/StatCard";
import { AdmissionStatusBadge, BedStatusBadge } from "@/components/StatusBadge";
import { EmptyState } from "@/components/EmptyState";
import { TableSkeleton } from "@/components/LoadingState";
import { useAuth } from "@/hooks/useAuth";
import {
  admitPatient,
  createBed,
  dischargePatient,
  listAdmissions,
  listBeds,
  updateBedStatus,
} from "@/services/admissions";
import { listPatients } from "@/services/patients";
import { listDoctors } from "@/services/doctors";
import type { Admission, Bed, BedType, Doctor, Patient } from "@/types";
import { formatCurrency, formatDateTime } from "@/utils/format";
import { canDischargePatients, canManageAdmissions, canManageBeds } from "@/utils/permissions";

const admissionSchema = z.object({
  patient_id: z.string().min(1, "Select a patient"),
  doctor_id: z.string().min(1, "Select attending doctor"),
  bed_id: z.string().min(1, "Select an available bed"),
  reason: z.string().min(2, "Provide admission reason"),
});

const bedSchema = z.object({
  ward_name: z.string().min(2, "Ward name required"),
  room_number: z.string().min(1, "Room number required"),
  bed_number: z.string().min(1, "Bed label required"),
  floor: z.coerce.number().min(0).max(50),
  bed_type: z.enum(["standard", "icu", "pediatric", "isolation", "private", "observation"]),
  daily_rate: z.coerce.number().min(0),
});

export function AdmissionsPage() {
  const { configured, user, profile } = useAuth();
  const navigate = useNavigate();

  const [beds, setBeds] = useState<Bed[]>([]);
  const [admissions, setAdmissions] = useState<Admission[]>([]);
  const [patients, setPatients] = useState<Patient[]>([]);
  const [doctors, setDoctors] = useState<Doctor[]>([]);
  const [loading, setLoading] = useState(configured);

  const [admitOpen, setAdmitOpen] = useState(false);
  const [bedOpen, setBedOpen] = useState(false);
  const [dischargeTarget, setDischargeTarget] = useState<Admission | null>(null);
  const [dischargeSummary, setDischargeSummary] = useState("");
  const [saving, setSaving] = useState(false);

  const admissionForm = useForm<z.infer<typeof admissionSchema>>({
    resolver: zodResolver(admissionSchema),
    defaultValues: { patient_id: "", doctor_id: "", bed_id: "", reason: "" },
  });

  const bedForm = useForm<z.infer<typeof bedSchema>>({
    resolver: zodResolver(bedSchema),
    defaultValues: {
      ward_name: "General Medical Ward",
      room_number: "GM-303",
      bed_number: "A",
      floor: 3,
      bed_type: "standard",
      daily_rate: 320,
    },
  });

  const loadData = useCallback(async () => {
    if (!configured || !user) {
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const [b, adm, pts, docs] = await Promise.all([
        listBeds(),
        listAdmissions(),
        listPatients({ sortBy: "full_name", sortOrder: "asc" }),
        listDoctors(),
      ]);
      setBeds(b);
      setAdmissions(adm);
      setPatients(pts);
      setDoctors(docs);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to load admissions data.");
    } finally {
      setLoading(false);
    }
  }, [configured, user]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const availableBeds = useMemo(() => beds.filter((b) => b.status === "available"), [beds]);
  const occupiedCount = useMemo(() => beds.filter((b) => b.status === "occupied").length, [beds]);
  const maintenanceCount = useMemo(
    () => beds.filter((b) => b.status === "maintenance" || b.status === "cleaning").length,
    [beds]
  );

  const wards = useMemo(() => {
    const map = new Map<string, Bed[]>();
    for (const bed of beds) {
      const list = map.get(bed.ward_name) ?? [];
      list.push(bed);
      map.set(bed.ward_name, list);
    }
    return Array.from(map.entries());
  }, [beds]);

  const activeAdmissionByBed = useMemo(() => {
    const map = new Map<string, Admission>();
    for (const adm of admissions) {
      if (adm.status === "admitted") map.set(adm.bed_id, adm);
    }
    return map;
  }, [admissions]);

  const openAdmit = (preselectedBedId?: string) => {
    admissionForm.reset({
      patient_id: patients[0]?.id ?? "",
      doctor_id: doctors[0]?.id ?? "",
      bed_id: preselectedBedId ?? availableBeds[0]?.id ?? "",
      reason: "",
    });
    setAdmitOpen(true);
  };

  const onAdmit = async (values: z.infer<typeof admissionSchema>) => {
    const chosenBed = beds.find((b) => b.id === values.bed_id);
    if (!chosenBed) {
      toast.error("Selected bed not found.");
      return;
    }
    setSaving(true);
    try {
      await admitPatient({ ...values, ward_name: chosenBed.ward_name });
      toast.success(
        `Patient admitted to ${chosenBed.ward_name} (${chosenBed.room_number} · Bed ${chosenBed.bed_number}).`
      );
      setAdmitOpen(false);
      await loadData();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to admit patient.");
    } finally {
      setSaving(false);
    }
  };

  const onDischarge = async () => {
    if (!dischargeTarget) return;
    setSaving(true);
    try {
      await dischargePatient(dischargeTarget.id, dischargeSummary);
      toast.success("Patient discharged and bed marked available.");
      setDischargeTarget(null);
      setDischargeSummary("");
      await loadData();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to discharge patient.");
    } finally {
      setSaving(false);
    }
  };

  const onCreateBed = async (values: z.infer<typeof bedSchema>) => {
    setSaving(true);
    try {
      await createBed(values);
      toast.success(`Added ${values.room_number} · Bed ${values.bed_number}.`);
      setBedOpen(false);
      await loadData();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to add bed.");
    } finally {
      setSaving(false);
    }
  };

  const cycleBedMaintenance = async (bed: Bed) => {
    if (bed.status === "occupied") return;
    const next = bed.status === "available" ? "maintenance" : "available";
    try {
      await updateBedStatus(bed.id, next);
      toast.success(`Bed ${bed.room_number}-${bed.bed_number} marked ${next}.`);
      await loadData();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to update bed status.");
    }
  };

  const allowAdmit = canManageAdmissions(profile?.role);
  const allowDischarge = canDischargePatients(profile?.role);
  const allowAddBed = canManageBeds(profile?.role);

  return (
    <div className="space-y-5 animate-fade-in">
      <PageHeader
        title="Admissions & Wards"
        description="Manage inpatient admissions, discharges, and real-time bed allocation with database-level double-booking protection."
        actions={
          <>
            {allowAddBed && (
              <Button variant="outline" size="sm" onClick={() => setBedOpen(true)} disabled={!configured}>
                <Plus className="h-4 w-4" />
                Add Bed
              </Button>
            )}
            <Button
              size="sm"
              onClick={() => openAdmit()}
              disabled={!configured || !allowAdmit || availableBeds.length === 0}
            >
              <BedDouble className="h-4 w-4" />
              Admit Patient
            </Button>
          </>
        }
      />

      {!configured ? (
        <EmptyState
          icon={BedDouble}
          title="Supabase required for admissions & beds"
          description="Connect your Supabase project to manage ward capacity and inpatient admissions."
        />
      ) : loading ? (
        <TableSkeleton rows={5} cols={5} />
      ) : (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <StatCard label="Total Beds" value={beds.length} icon={BedDouble} tone="default" />
            <StatCard
              label="Available Beds"
              value={availableBeds.length}
              sublabel="Ready for admission"
              icon={CheckCircle2}
              tone="success"
            />
            <StatCard
              label="Occupied Beds"
              value={occupiedCount}
              sublabel="Active inpatients"
              icon={BedDouble}
              tone="coral"
            />
            <StatCard
              label="Cleaning / Maint."
              value={maintenanceCount}
              sublabel="Temporarily unavailable"
              icon={Wrench}
              tone="info"
            />
          </div>

          <Tabs defaultValue="wards">
            <TabsList>
              <TabsTrigger value="wards">Ward & Bed Map ({beds.length})</TabsTrigger>
              <TabsTrigger value="admissions">Admissions Log ({admissions.length})</TabsTrigger>
            </TabsList>

            <TabsContent value="wards" className="space-y-4">
              {wards.map(([wardName, wardBeds]) => {
                const free = wardBeds.filter((b) => b.status === "available").length;
                return (
                  <Card key={wardName}>
                    <CardHeader className="pb-3 flex flex-row items-center justify-between space-y-0">
                      <div>
                        <CardTitle>{wardName}</CardTitle>
                        <CardDescription>
                          Floor {wardBeds[0]?.floor ?? 1} · {free} of {wardBeds.length} beds available
                        </CardDescription>
                      </div>
                      <Badge variant={free > 0 ? "success" : "destructive"}>
                        {free} Available
                      </Badge>
                    </CardHeader>
                    <CardContent>
                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                        {wardBeds.map((bed) => {
                          const occupant = activeAdmissionByBed.get(bed.id);
                          return (
                            <div
                              key={bed.id}
                              className={`rounded-xl border p-3.5 space-y-2.5 transition-all ${
                                bed.status === "available"
                                  ? "border-emerald-200/70 bg-success-soft/40 hover:border-emerald-300"
                                  : bed.status === "occupied"
                                  ? "border-coral-200/80 bg-coral-50/45"
                                  : "border-border bg-muted/40"
                              }`}
                            >
                              <div className="flex items-start justify-between gap-2">
                                <div>
                                  <p className="text-sm font-semibold text-foreground">
                                    {bed.room_number} · Bed {bed.bed_number}
                                  </p>
                                  <p className="text-[11px] text-muted-foreground capitalize">
                                    {bed.bed_type} · {formatCurrency(bed.daily_rate)}/day
                                  </p>
                                </div>
                                <BedStatusBadge status={bed.status} />
                              </div>

                              {occupant ? (
                                <div className="rounded-lg bg-card/90 border border-border/70 p-2 text-xs space-y-0.5">
                                  <button
                                    type="button"
                                    onClick={() => navigate(`/patients/${occupant.patient_id}`)}
                                    className="font-semibold text-foreground hover:text-primary truncate block"
                                  >
                                    {occupant.patient?.full_name ?? "Patient"}
                                  </button>
                                  <p className="text-[11px] text-muted-foreground truncate">
                                    {occupant.doctor?.full_name ?? "Doctor"}
                                  </p>
                                  {allowDischarge && (
                                    <Button
                                      variant="ghost"
                                      size="sm"
                                      className="h-6 px-1.5 mt-1 text-[11px] text-primary hover:bg-coral-50"
                                      onClick={() => {
                                        setDischargeTarget(occupant);
                                        setDischargeSummary("");
                                      }}
                                    >
                                      <DischargeIcon className="h-3 w-3" />
                                      Discharge
                                    </Button>
                                  )}
                                </div>
                              ) : bed.status === "available" ? (
                                <div className="flex items-center gap-1.5">
                                  {allowAdmit && (
                                    <Button
                                      variant="outline"
                                      size="sm"
                                      className="h-7 text-[11px] flex-1 bg-card"
                                      onClick={() => openAdmit(bed.id)}
                                    >
                                      Assign Patient
                                    </Button>
                                  )}
                                  {allowAddBed && (
                                    <Button
                                      variant="ghost"
                                      size="icon-sm"
                                      className="h-7 w-7"
                                      title="Mark maintenance"
                                      onClick={() => void cycleBedMaintenance(bed)}
                                    >
                                      <Wrench className="h-3.5 w-3.5 text-muted-foreground" />
                                    </Button>
                                  )}
                                </div>
                              ) : (
                                allowAddBed && (
                                  <Button
                                    variant="outline"
                                    size="sm"
                                    className="h-7 text-[11px] w-full"
                                    onClick={() => void cycleBedMaintenance(bed)}
                                  >
                                    Mark Available
                                  </Button>
                                )
                              )}
                            </div>
                          );
                        })}
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
            </TabsContent>

            <TabsContent value="admissions">
              <div className="rounded-xl border border-border bg-card shadow-card overflow-hidden">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Patient</TableHead>
                      <TableHead>Ward & Bed</TableHead>
                      <TableHead>Attending Doctor</TableHead>
                      <TableHead>Admitted</TableHead>
                      <TableHead>Discharged</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead className="text-right">Action</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {admissions.map((adm) => (
                      <TableRow key={adm.id} className="text-xs">
                        <TableCell>
                          <button
                            type="button"
                            onClick={() => navigate(`/patients/${adm.patient_id}`)}
                            className="font-medium text-foreground hover:text-primary text-left"
                          >
                            {adm.patient?.full_name ?? "Patient"}
                          </button>
                          <p className="text-[11px] font-mono text-muted-foreground">
                            {adm.patient?.patient_number}
                          </p>
                        </TableCell>
                        <TableCell>
                          <p className="font-medium">{adm.ward_name}</p>
                          <p className="text-[11px] text-muted-foreground">
                            {adm.bed ? `${adm.bed.room_number} · Bed ${adm.bed.bed_number}` : "—"}
                          </p>
                        </TableCell>
                        <TableCell>{adm.doctor?.full_name ?? "—"}</TableCell>
                        <TableCell className="whitespace-nowrap">
                          {formatDateTime(adm.admission_date)}
                        </TableCell>
                        <TableCell className="whitespace-nowrap">
                          {adm.discharge_date ? formatDateTime(adm.discharge_date) : "—"}
                        </TableCell>
                        <TableCell>
                          <AdmissionStatusBadge status={adm.status} />
                        </TableCell>
                        <TableCell className="text-right">
                          {adm.status === "admitted" && allowDischarge && (
                            <Button
                              variant="outline"
                              size="sm"
                              className="h-7 text-[11px]"
                              onClick={() => {
                                setDischargeTarget(adm);
                                setDischargeSummary("");
                              }}
                            >
                              Discharge
                            </Button>
                          )}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            </TabsContent>
          </Tabs>
        </>
      )}

      {/* Admit Patient Modal */}
      <Dialog open={admitOpen} onOpenChange={setAdmitOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Admit Patient</DialogTitle>
            <DialogDescription>
              Only available beds are selectable; concurrent double allocation is blocked in PostgreSQL.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={admissionForm.handleSubmit(onAdmit)} className="space-y-3.5">
            <div className="space-y-1.5">
              <Label>Patient *</Label>
              <Select
                value={admissionForm.watch("patient_id")}
                onValueChange={(v) => admissionForm.setValue("patient_id", v)}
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
            </div>

            <div className="space-y-1.5">
              <Label>Attending Doctor *</Label>
              <Select
                value={admissionForm.watch("doctor_id")}
                onValueChange={(v) => admissionForm.setValue("doctor_id", v)}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select doctor" />
                </SelectTrigger>
                <SelectContent>
                  {doctors.map((d) => (
                    <SelectItem key={d.id} value={d.id}>
                      {d.full_name} ({d.department})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label>Available Bed *</Label>
              <Select
                value={admissionForm.watch("bed_id")}
                onValueChange={(v) => admissionForm.setValue("bed_id", v)}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select available bed" />
                </SelectTrigger>
                <SelectContent>
                  {availableBeds.map((b) => (
                    <SelectItem key={b.id} value={b.id}>
                      {b.ward_name} — {b.room_number} Bed {b.bed_number}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label>Reason for Admission *</Label>
              <Textarea
                placeholder="Clinical reason for inpatient admission..."
                {...admissionForm.register("reason")}
              />
            </div>

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setAdmitOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={saving}>
                {saving ? "Admitting..." : "Confirm Admission"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Discharge Modal */}
      <Dialog
        open={Boolean(dischargeTarget)}
        onOpenChange={(open) => !open && setDischargeTarget(null)}
      >
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Discharge Patient</DialogTitle>
            <DialogDescription>
              {dischargeTarget
                ? `Discharge ${dischargeTarget.patient?.full_name} from ${dischargeTarget.ward_name}? Their bed will automatically be marked available.`
                : ""}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-1.5">
            <Label>Discharge Summary (optional)</Label>
            <Textarea
              value={dischargeSummary}
              onChange={(e) => setDischargeSummary(e.target.value)}
              placeholder="Patient stable; follow-up instructions reviewed..."
            />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDischargeTarget(null)}>
              Cancel
            </Button>
            <Button variant="success" disabled={saving} onClick={() => void onDischarge()}>
              {saving ? "Processing..." : "Confirm Discharge"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Add Bed Modal (Admin) */}
      <Dialog open={bedOpen} onOpenChange={setBedOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Add Ward Bed</DialogTitle>
            <DialogDescription>Register a new bed into hospital inventory.</DialogDescription>
          </DialogHeader>
          <form onSubmit={bedForm.handleSubmit(onCreateBed)} className="space-y-3.5">
            <div className="space-y-1.5">
              <Label>Ward Name *</Label>
              <Input {...bedForm.register("ward_name")} />
            </div>
            <div className="grid grid-cols-3 gap-3">
              <div className="space-y-1.5">
                <Label>Room *</Label>
                <Input {...bedForm.register("room_number")} />
              </div>
              <div className="space-y-1.5">
                <Label>Bed Label *</Label>
                <Input {...bedForm.register("bed_number")} />
              </div>
              <div className="space-y-1.5">
                <Label>Floor</Label>
                <Input type="number" {...bedForm.register("floor")} />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>Type</Label>
                <Select
                  value={bedForm.watch("bed_type")}
                  onValueChange={(v) => bedForm.setValue("bed_type", v as BedType)}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="standard">Standard</SelectItem>
                    <SelectItem value="private">Private</SelectItem>
                    <SelectItem value="icu">ICU</SelectItem>
                    <SelectItem value="pediatric">Pediatric</SelectItem>
                    <SelectItem value="isolation">Isolation</SelectItem>
                    <SelectItem value="observation">Observation</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label>Daily Rate ($)</Label>
                <Input type="number" {...bedForm.register("daily_rate")} />
              </div>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setBedOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={saving}>
                {saving ? "Adding..." : "Add Bed"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
