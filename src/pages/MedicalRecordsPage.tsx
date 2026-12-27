import { useEffect, useState, useCallback, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import {
  FileText,
  Search,
  Plus,
  HeartPulse,
  Pill,
  AlertTriangle,
  Thermometer,
  Activity,
  Wind,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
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
import { EmptyState } from "@/components/EmptyState";
import { TableSkeleton } from "@/components/LoadingState";
import { useAuth } from "@/hooks/useAuth";
import {
  createMedicalRecord,
  createPrescription,
  listMedicalRecords,
  recordVitals,
} from "@/services/medicalRecords";
import { listPatients } from "@/services/patients";
import { listDoctors } from "@/services/doctors";
import type { Doctor, MedicalRecord, Patient } from "@/types";
import { checkAllergyMatch, formatDate, formatDateTime } from "@/utils/format";
import {
  canCreateMedicalRecords,
  canCreatePrescriptions,
  canRecordVitals,
} from "@/utils/permissions";

const recordSchema = z.object({
  patient_id: z.string().min(1, "Select a patient"),
  doctor_id: z.string().min(1, "Select a doctor"),
  diagnosis: z.string().min(2, "Diagnosis is required"),
  icd10_code: z.string().optional(),
  symptoms: z.string().optional(),
  clinical_notes: z.string().optional(),
  treatment_plan: z.string().optional(),
  follow_up_date: z.string().optional(),
});

const vitalsSchema = z.object({
  patient_id: z.string().min(1, "Select a patient"),
  medical_record_id: z.string().optional(),
  systolic_bp: z.coerce.number().min(40).max(300).optional(),
  diastolic_bp: z.coerce.number().min(20).max(200).optional(),
  heart_rate: z.coerce.number().min(20).max(250).optional(),
  temperature_c: z.coerce.number().min(30).max(45).optional(),
  oxygen_saturation: z.coerce.number().min(50).max(100).optional(),
  respiratory_rate: z.coerce.number().min(4).max(60).optional(),
  notes: z.string().optional(),
});

const prescriptionSchema = z.object({
  patient_id: z.string().min(1, "Select a patient"),
  doctor_id: z.string().min(1, "Select a doctor"),
  medical_record_id: z.string().optional(),
  medication_name: z.string().min(2, "Medication name is required"),
  dosage: z.string().min(1, "Dosage is required"),
  frequency: z.string().min(1, "Frequency is required"),
  duration: z.string().min(1, "Duration is required"),
  instructions: z.string().optional(),
});

export function MedicalRecordsPage() {
  const { configured, user, profile } = useAuth();
  const navigate = useNavigate();

  const [records, setRecords] = useState<MedicalRecord[]>([]);
  const [patients, setPatients] = useState<Patient[]>([]);
  const [doctors, setDoctors] = useState<Doctor[]>([]);
  const [loading, setLoading] = useState(configured);
  const [search, setSearch] = useState("");

  const [recordOpen, setRecordOpen] = useState(false);
  const [vitalsOpen, setVitalsOpen] = useState(false);
  const [rxOpen, setRxOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [allergyAck, setAllergyAck] = useState(false);

  const recordForm = useForm<z.infer<typeof recordSchema>>({
    resolver: zodResolver(recordSchema),
    defaultValues: {
      patient_id: "",
      doctor_id: "",
      diagnosis: "",
      icd10_code: "",
      symptoms: "",
      clinical_notes: "",
      treatment_plan: "",
      follow_up_date: "",
    },
  });

  const vitalsForm = useForm<z.infer<typeof vitalsSchema>>({
    resolver: zodResolver(vitalsSchema),
    defaultValues: {
      patient_id: "",
      medical_record_id: "",
      systolic_bp: 120,
      diastolic_bp: 80,
      heart_rate: 72,
      temperature_c: 36.7,
      oxygen_saturation: 98,
      respiratory_rate: 16,
      notes: "",
    },
  });

  const rxForm = useForm<z.infer<typeof prescriptionSchema>>({
    resolver: zodResolver(prescriptionSchema),
    defaultValues: {
      patient_id: "",
      doctor_id: "",
      medical_record_id: "",
      medication_name: "",
      dosage: "",
      frequency: "",
      duration: "",
      instructions: "",
    },
  });

  const loadData = useCallback(async () => {
    if (!configured || !user) {
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const [recs, pts, docs] = await Promise.all([
        listMedicalRecords({ search }),
        listPatients({ sortBy: "full_name", sortOrder: "asc" }),
        listDoctors(),
      ]);
      setRecords(recs);
      setPatients(pts);
      setDoctors(docs);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to load medical records.");
    } finally {
      setLoading(false);
    }
  }, [configured, user, search]);

  useEffect(() => {
    const timer = setTimeout(() => void loadData(), 180);
    return () => clearTimeout(timer);
  }, [loadData]);

  // Live documented-allergy warning check for prescriptions
  const rxPatientId = rxForm.watch("patient_id");
  const rxMedication = rxForm.watch("medication_name");
  const rxPatient = useMemo(
    () => patients.find((p) => p.id === rxPatientId) ?? null,
    [patients, rxPatientId]
  );
  const allergyMatches = useMemo(() => {
    if (!rxPatient || !rxPatient.known_allergies?.length) return [];
    return checkAllergyMatch(rxMedication ?? "", rxPatient.known_allergies);
  }, [rxPatient, rxMedication]);

  const openNewRecord = () => {
    recordForm.reset({
      patient_id: patients[0]?.id ?? "",
      doctor_id: doctors[0]?.id ?? "",
      diagnosis: "",
      icd10_code: "",
      symptoms: "",
      clinical_notes: "",
      treatment_plan: "",
      follow_up_date: "",
    });
    setRecordOpen(true);
  };

  const openVitalsFor = (patientId?: string, recordId?: string) => {
    vitalsForm.reset({
      patient_id: patientId ?? patients[0]?.id ?? "",
      medical_record_id: recordId ?? "",
      systolic_bp: 120,
      diastolic_bp: 80,
      heart_rate: 72,
      temperature_c: 36.7,
      oxygen_saturation: 98,
      respiratory_rate: 16,
      notes: "",
    });
    setVitalsOpen(true);
  };

  const openRxFor = (patientId?: string, recordId?: string, doctorId?: string) => {
    setAllergyAck(false);
    rxForm.reset({
      patient_id: patientId ?? patients[0]?.id ?? "",
      doctor_id: doctorId ?? doctors[0]?.id ?? "",
      medical_record_id: recordId ?? "",
      medication_name: "",
      dosage: "",
      frequency: "",
      duration: "",
      instructions: "",
    });
    setRxOpen(true);
  };

  const submitRecord = async (values: z.infer<typeof recordSchema>) => {
    setSaving(true);
    try {
      await createMedicalRecord(values);
      toast.success("Medical record created.");
      setRecordOpen(false);
      await loadData();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to save medical record.");
    } finally {
      setSaving(false);
    }
  };

  const submitVitals = async (values: z.infer<typeof vitalsSchema>) => {
    setSaving(true);
    try {
      await recordVitals(values);
      toast.success("Patient vitals recorded.");
      setVitalsOpen(false);
      await loadData();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to record vitals.");
    } finally {
      setSaving(false);
    }
  };

  const submitRx = async (values: z.infer<typeof prescriptionSchema>) => {
    if (allergyMatches.length > 0 && !allergyAck) {
      toast.error("Acknowledge the documented allergy warning before issuing this prescription.");
      return;
    }
    setSaving(true);
    try {
      await createPrescription({
        ...values,
        allergy_warning_acknowledged: allergyMatches.length > 0 && allergyAck,
        allergy_warning_note:
          allergyMatches.length > 0
            ? `Clinician acknowledged documented allergy match: ${allergyMatches.join(", ")}`
            : null,
      });
      toast.success(`Prescription for ${values.medication_name} saved.`);
      setRxOpen(false);
      await loadData();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to create prescription.");
    } finally {
      setSaving(false);
    }
  };

  const allowRecord = canCreateMedicalRecords(profile?.role);
  const allowVitals = canRecordVitals(profile?.role);
  const allowRx = canCreatePrescriptions(profile?.role);

  return (
    <div className="space-y-5 animate-fade-in">
      <PageHeader
        title="Medical Records"
        description="Chronological clinical timeline with diagnoses, ICD-10 codes, vitals, and allergy-aware prescriptions."
        actions={
          <>
            <Button
              variant="outline"
              size="sm"
              onClick={() => openVitalsFor()}
              disabled={!configured || !allowVitals}
            >
              <HeartPulse className="h-4 w-4 text-primary" />
              Record Vitals
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => openRxFor()}
              disabled={!configured || !allowRx}
            >
              <Pill className="h-4 w-4 text-success" />
              New Prescription
            </Button>
            <Button size="sm" onClick={openNewRecord} disabled={!configured || !allowRecord}>
              <Plus className="h-4 w-4" />
              New Record
            </Button>
          </>
        }
      />

      {/* Disclaimer Banner */}
      <div className="rounded-lg border border-border bg-card px-4 py-2.5 text-xs text-muted-foreground flex items-center gap-2">
        <AlertTriangle className="h-3.5 w-3.5 text-warning shrink-0" />
        <span>
          Prescription prompts check <strong className="text-foreground">documented patient allergies only</strong> for testing workflows and do not provide comprehensive drug-interaction checking.
        </span>
      </div>

      {/* Search */}
      <div className="relative max-w-lg">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search diagnosis, ICD-10 code, patient, or doctor..."
          className="pl-9 bg-card"
        />
      </div>

      {!configured ? (
        <EmptyState
          icon={FileText}
          title="Supabase required for medical records"
          description="Connect your Supabase project to manage clinical records, vitals, and prescriptions."
        />
      ) : loading ? (
        <TableSkeleton rows={4} cols={4} />
      ) : records.length === 0 ? (
        <EmptyState
          icon={FileText}
          title="No medical records found"
          description="Create a new clinical record to start building the chronological patient timeline."
        />
      ) : (
        <div className="space-y-4">
          {records.map((rec) => (
            <Card key={rec.id} className="overflow-hidden">
              <CardHeader className="bg-muted/25 border-b border-border/60 pb-3.5">
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <CardTitle className="text-base">{rec.diagnosis}</CardTitle>
                      {rec.icd10_code && (
                        <Badge variant="outline" className="font-mono text-[11px]">
                          {rec.icd10_code}
                        </Badge>
                      )}
                    </div>
                    <CardDescription className="flex flex-wrap items-center gap-x-2">
                      <button
                        type="button"
                        onClick={() => navigate(`/patients/${rec.patient_id}`)}
                        className="font-medium text-primary hover:underline"
                      >
                        {rec.patient?.full_name ?? "Patient"} ({rec.patient?.patient_number})
                      </button>
                      <span>·</span>
                      <span>{rec.doctor?.full_name ?? "Clinician"}</span>
                      <span>·</span>
                      <span>{formatDateTime(rec.record_date)}</span>
                    </CardDescription>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    {allowVitals && (
                      <Button
                        variant="outline"
                        size="sm"
                        className="h-7 text-[11px]"
                        onClick={() => openVitalsFor(rec.patient_id, rec.id)}
                      >
                        <HeartPulse className="h-3 w-3" />
                        Add Vitals
                      </Button>
                    )}
                    {allowRx && (
                      <Button
                        variant="outline"
                        size="sm"
                        className="h-7 text-[11px]"
                        onClick={() => openRxFor(rec.patient_id, rec.id, rec.doctor_id)}
                      >
                        <Pill className="h-3 w-3" />
                        Prescribe
                      </Button>
                    )}
                  </div>
                </div>
              </CardHeader>

              <CardContent className="p-5 space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
                  <div className="space-y-1">
                    <p className="font-semibold text-foreground uppercase tracking-wider text-[10.5px]">
                      Symptoms
                    </p>
                    <p className="text-muted-foreground leading-relaxed">
                      {rec.symptoms || "None recorded"}
                    </p>
                  </div>
                  <div className="space-y-1">
                    <p className="font-semibold text-foreground uppercase tracking-wider text-[10.5px]">
                      Clinical Notes
                    </p>
                    <p className="text-muted-foreground leading-relaxed">
                      {rec.clinical_notes || "None recorded"}
                    </p>
                  </div>
                  <div className="space-y-1">
                    <p className="font-semibold text-foreground uppercase tracking-wider text-[10.5px]">
                      Treatment Plan
                    </p>
                    <p className="text-muted-foreground leading-relaxed">
                      {rec.treatment_plan || "None recorded"}
                    </p>
                    {rec.follow_up_date && (
                      <p className="text-[11px] font-medium text-primary pt-1">
                        Follow-up: {formatDate(rec.follow_up_date)}
                      </p>
                    )}
                  </div>
                </div>

                {/* Vitals Snapshot */}
                {rec.vitals && rec.vitals.length > 0 && (
                  <div className="rounded-lg border border-border/80 bg-muted/25 p-3 space-y-2">
                    <p className="text-[10.5px] font-semibold uppercase tracking-wider text-muted-foreground">
                      Recorded Vitals ({rec.vitals.length})
                    </p>
                    <div className="flex flex-wrap gap-3 text-xs tabular-nums">
                      {rec.vitals.slice(0, 2).map((v) => (
                        <div
                          key={v.id}
                          className="flex flex-wrap items-center gap-3 rounded-md border border-border bg-card px-3 py-1.5"
                        >
                          <span className="inline-flex items-center gap-1">
                            <Activity className="h-3 w-3 text-primary" />
                            <strong>BP:</strong> {v.systolic_bp}/{v.diastolic_bp}
                          </span>
                          <span>
                            <strong>HR:</strong> {v.heart_rate ?? "—"} bpm
                          </span>
                          <span className="inline-flex items-center gap-1">
                            <Thermometer className="h-3 w-3 text-warning" />
                            {v.temperature_c ?? "—"}°C
                          </span>
                          <span>
                            <strong>SpO2:</strong> {v.oxygen_saturation ?? "—"}%
                          </span>
                          <span className="inline-flex items-center gap-1">
                            <Wind className="h-3 w-3 text-info" />
                            {v.respiratory_rate ?? "—"}/min
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Linked Prescriptions */}
                {rec.prescriptions && rec.prescriptions.length > 0 && (
                  <div className="space-y-1.5">
                    <p className="text-[10.5px] font-semibold uppercase tracking-wider text-muted-foreground">
                      Prescriptions ({rec.prescriptions.length})
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {rec.prescriptions.map((rx) => (
                        <div
                          key={rx.id}
                          className="inline-flex items-center gap-2 rounded-lg border border-emerald-200/70 bg-success-soft px-3 py-1.5 text-xs"
                        >
                          <Pill className="h-3.5 w-3.5 text-success shrink-0" />
                          <span className="font-semibold text-foreground">{rx.medication_name}</span>
                          <span className="text-muted-foreground">
                            {rx.dosage} · {rx.frequency} · {rx.duration}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* New Medical Record Modal */}
      <Dialog open={recordOpen} onOpenChange={setRecordOpen}>
        <DialogContent className="max-w-xl">
          <DialogHeader>
            <DialogTitle>Create Medical Record</DialogTitle>
            <DialogDescription>
              Document diagnosis, ICD-10 code, clinical observations, and treatment plan.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={recordForm.handleSubmit(submitRecord)} className="space-y-3.5">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div className="space-y-1.5">
                <Label>Patient *</Label>
                <Select
                  value={recordForm.watch("patient_id")}
                  onValueChange={(v) => recordForm.setValue("patient_id", v)}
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
                  value={recordForm.watch("doctor_id")}
                  onValueChange={(v) => recordForm.setValue("doctor_id", v)}
                >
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
              <div className="space-y-1.5 sm:col-span-2">
                <Label htmlFor="mr-diag">Diagnosis *</Label>
                <Input
                  id="mr-diag"
                  placeholder="e.g. Acute bronchitis"
                  {...recordForm.register("diagnosis")}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="mr-icd">ICD-10 Code</Label>
                <Input id="mr-icd" placeholder="e.g. J20.9" {...recordForm.register("icd10_code")} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="mr-fu">Follow-up Date</Label>
                <Input id="mr-fu" type="date" {...recordForm.register("follow_up_date")} />
              </div>
              <div className="space-y-1.5 sm:col-span-2">
                <Label htmlFor="mr-sym">Symptoms</Label>
                <Textarea id="mr-sym" {...recordForm.register("symptoms")} />
              </div>
              <div className="space-y-1.5 sm:col-span-2">
                <Label htmlFor="mr-notes">Clinical Notes</Label>
                <Textarea id="mr-notes" {...recordForm.register("clinical_notes")} />
              </div>
              <div className="space-y-1.5 sm:col-span-2">
                <Label htmlFor="mr-plan">Treatment Plan</Label>
                <Textarea id="mr-plan" {...recordForm.register("treatment_plan")} />
              </div>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setRecordOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={saving}>
                {saving ? "Saving..." : "Save Record"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Record Vitals Modal */}
      <Dialog open={vitalsOpen} onOpenChange={setVitalsOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Record Patient Vitals</DialogTitle>
            <DialogDescription>Capture a timestamped vital signs snapshot.</DialogDescription>
          </DialogHeader>
          <form onSubmit={vitalsForm.handleSubmit(submitVitals)} className="space-y-3.5">
            <div className="space-y-1.5">
              <Label>Patient *</Label>
              <Select
                value={vitalsForm.watch("patient_id")}
                onValueChange={(v) => vitalsForm.setValue("patient_id", v)}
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
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>Systolic BP (mmHg)</Label>
                <Input type="number" {...vitalsForm.register("systolic_bp")} />
              </div>
              <div className="space-y-1.5">
                <Label>Diastolic BP (mmHg)</Label>
                <Input type="number" {...vitalsForm.register("diastolic_bp")} />
              </div>
              <div className="space-y-1.5">
                <Label>Heart Rate (bpm)</Label>
                <Input type="number" {...vitalsForm.register("heart_rate")} />
              </div>
              <div className="space-y-1.5">
                <Label>Temperature (°C)</Label>
                <Input type="number" step="0.1" {...vitalsForm.register("temperature_c")} />
              </div>
              <div className="space-y-1.5">
                <Label>Oxygen Sat. (%)</Label>
                <Input type="number" {...vitalsForm.register("oxygen_saturation")} />
              </div>
              <div className="space-y-1.5">
                <Label>Resp. Rate (/min)</Label>
                <Input type="number" {...vitalsForm.register("respiratory_rate")} />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label>Notes</Label>
              <Input placeholder="e.g. Resting, room air" {...vitalsForm.register("notes")} />
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setVitalsOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={saving}>
                {saving ? "Saving..." : "Record Vitals"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* New Prescription Modal with Allergy Warning */}
      <Dialog open={rxOpen} onOpenChange={setRxOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Create Prescription</DialogTitle>
            <DialogDescription>
              Documented allergies for the selected patient are checked automatically.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={rxForm.handleSubmit(submitRx)} className="space-y-3.5">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>Patient *</Label>
                <Select
                  value={rxForm.watch("patient_id")}
                  onValueChange={(v) => {
                    rxForm.setValue("patient_id", v);
                    setAllergyAck(false);
                  }}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select patient" />
                  </SelectTrigger>
                  <SelectContent>
                    {patients.map((p) => (
                      <SelectItem key={p.id} value={p.id}>
                        {p.full_name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label>Prescribing Doctor *</Label>
                <Select
                  value={rxForm.watch("doctor_id")}
                  onValueChange={(v) => rxForm.setValue("doctor_id", v)}
                >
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
            </div>

            {rxPatient && rxPatient.known_allergies?.length > 0 && (
              <div className="rounded-lg border border-amber-200 bg-warning-soft px-3 py-2 text-xs text-amber-900">
                <strong>Documented allergies:</strong> {rxPatient.known_allergies.join(", ")}
              </div>
            )}

            <div className="space-y-1.5">
              <Label htmlFor="rx-med">Medication Name *</Label>
              <Input
                id="rx-med"
                placeholder="e.g. Amoxicillin, Metformin, Ibuprofen"
                {...rxForm.register("medication_name")}
              />
            </div>

            {allergyMatches.length > 0 && (
              <div className="rounded-lg border border-red-300 bg-red-50 p-3 space-y-2 text-xs text-red-900">
                <div className="flex items-start gap-2">
                  <AlertTriangle className="h-4 w-4 text-destructive shrink-0 mt-0.5" />
                  <div>
                    <p className="font-semibold">Potential Documented Allergy Warning</p>
                    <p className="mt-0.5">
                      “{rxMedication}” may conflict with this patient&apos;s documented allergy:{" "}
                      <strong>{allergyMatches.join(", ")}</strong>. (Checks documented allergies only — not full drug-interaction screening.)
                    </p>
                  </div>
                </div>
                <label className="flex items-center gap-2 cursor-pointer font-medium">
                  <input
                    type="checkbox"
                    checked={allergyAck}
                    onChange={(e) => setAllergyAck(e.target.checked)}
                    className="rounded border-red-400"
                  />
                  I have reviewed this allergy warning and confirm clinical intent
                </label>
              </div>
            )}

            <div className="grid grid-cols-3 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="rx-dose">Dosage *</Label>
                <Input id="rx-dose" placeholder="500 mg" {...rxForm.register("dosage")} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="rx-freq">Frequency *</Label>
                <Input id="rx-freq" placeholder="Twice daily" {...rxForm.register("frequency")} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="rx-dur">Duration *</Label>
                <Input id="rx-dur" placeholder="7 days" {...rxForm.register("duration")} />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="rx-inst">Instructions</Label>
              <Textarea id="rx-inst" placeholder="Take after meals..." {...rxForm.register("instructions")} />
            </div>

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setRxOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={saving}>
                {saving ? "Saving..." : "Issue Prescription"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
