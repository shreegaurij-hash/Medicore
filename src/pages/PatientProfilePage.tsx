import { useEffect, useState, useCallback } from "react";
import { useParams, useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  Phone,
  Mail,
  MapPin,
  AlertTriangle,
  HeartPulse,
  CalendarDays,
  FileText,
  BedDouble,
  Pill,
  ShieldAlert,
  ReceiptIndianRupee,
  FlaskConical,
  Eye,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  AdmissionStatusBadge,
  AppointmentStatusBadge,
  LabStatusBadge,
  PaymentStatusBadge,
} from "@/components/StatusBadge";
import { InvoiceModal } from "@/components/InvoiceModal";
import { LabReportModal } from "@/components/LabReportModal";
import { TableSkeleton } from "@/components/LoadingState";
import { EmptyState } from "@/components/EmptyState";
import { getPatientById } from "@/services/patients";
import { listAppointments } from "@/services/appointments";
import { listMedicalRecords, listPrescriptions, listVitals } from "@/services/medicalRecords";
import { listAdmissions } from "@/services/admissions";
import { computeBillingSummary, listInvoices } from "@/services/billing";
import { listLabReports } from "@/services/labReports";
import {
  PAYMENT_METHOD_LABELS,
  type Admission,
  type Appointment,
  type BillingInvoice,
  type LabReport,
  type MedicalRecord,
  type Patient,
  type Prescription,
  type Vitals,
} from "@/types";
import { formatDate, formatDateTime, formatINR, formatTime, getAge, getInitials } from "@/utils/format";

export function PatientProfilePage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const [patient, setPatient] = useState<Patient | null>(null);
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [records, setRecords] = useState<MedicalRecord[]>([]);
  const [vitals, setVitals] = useState<Vitals[]>([]);
  const [prescriptions, setPrescriptions] = useState<Prescription[]>([]);
  const [admissions, setAdmissions] = useState<Admission[]>([]);
  const [invoices, setInvoices] = useState<BillingInvoice[]>([]);
  const [labReports, setLabReports] = useState<LabReport[]>([]);
  const [selectedInvoice, setSelectedInvoice] = useState<BillingInvoice | null>(null);
  const [selectedReport, setSelectedReport] = useState<LabReport | null>(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    if (!id) return;
    setLoading(true);
    try {
      const [p, appts, recs, vit, rxs, adms, invs, labs] = await Promise.all([
        getPatientById(id),
        listAppointments({ patientId: id }),
        listMedicalRecords({ patientId: id }),
        listVitals(id),
        listPrescriptions(id),
        listAdmissions({ patientId: id }),
        listInvoices({ patientId: id }).catch(() => [] as BillingInvoice[]),
        listLabReports({ patientId: id }).catch(() => [] as LabReport[]),
      ]);
      setPatient(p);
      setAppointments(appts);
      setRecords(recs);
      setVitals(vit);
      setPrescriptions(rxs);
      setAdmissions(adms);
      setInvoices(invs);
      setLabReports(labs);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to load patient profile.");
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    void load();
  }, [load]);

  if (loading) return <TableSkeleton rows={6} cols={4} />;

  if (!patient) {
    return (
      <EmptyState
        icon={ShieldAlert}
        title="Patient record not found"
        description="This patient may have been removed or you may not have permission to view their record."
        action={
          <Button variant="outline" size="sm" onClick={() => navigate("/patients")}>
            <ArrowLeft className="h-4 w-4" />
            Back to Patients
          </Button>
        }
      />
    );
  }

  const age = getAge(patient.date_of_birth);
  const activeAdmission = admissions.find((a) => a.status === "admitted");

  return (
    <div className="space-y-5 animate-fade-in">
      <div className="flex items-center justify-between gap-3">
        <Button variant="ghost" size="sm" onClick={() => navigate("/patients")}>
          <ArrowLeft className="h-4 w-4" />
          Back to Directory
        </Button>
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => navigate("/appointments")}
          >
            <CalendarDays className="h-3.5 w-3.5" />
            Book Appointment
          </Button>
          <Button
            size="sm"
            onClick={() => navigate("/medical-records")}
          >
            <FileText className="h-3.5 w-3.5" />
            Add Medical Record
          </Button>
        </div>
      </div>

      {/* Allergy Alert Banner */}
      {patient.known_allergies && patient.known_allergies.length > 0 && (
        <div className="flex items-start gap-3 rounded-xl border border-red-200 bg-red-50/80 px-4 py-3 text-sm text-red-900">
          <AlertTriangle className="h-4 w-4 text-destructive shrink-0 mt-0.5" />
          <div>
            <span className="font-semibold">Documented Allergies: </span>
            <span>{patient.known_allergies.join(", ")}</span>
          </div>
        </div>
      )}

      {/* Header Dossier Card */}
      <Card>
        <CardContent className="p-6">
          <div className="flex flex-col md:flex-row md:items-start gap-5">
            <Avatar className="h-16 w-16 border-2 border-coral-100 text-lg">
              <AvatarFallback className="text-lg">{getInitials(patient.full_name)}</AvatarFallback>
            </Avatar>
            <div className="flex-1 space-y-3">
              <div className="flex flex-wrap items-center gap-2.5">
                <h1 className="text-2xl font-bold tracking-tight text-foreground">
                  {patient.full_name}
                </h1>
                <Badge variant="outline" className="font-mono text-xs">
                  {patient.patient_number}
                </Badge>
                <Badge variant="secondary" className="font-semibold">
                  {patient.blood_group}
                </Badge>
                {activeAdmission && (
                  <Badge variant="default">
                    <BedDouble className="h-3 w-3" />
                    Admitted · {activeAdmission.ward_name}
                  </Badge>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs text-muted-foreground">
                <div className="flex items-center gap-2">
                  <HeartPulse className="h-4 w-4 text-primary shrink-0" />
                  <span className="capitalize">
                    {age !== null ? `${age} yrs` : "—"} · {patient.gender.replace(/_/g, " ")} · DOB{" "}
                    {formatDate(patient.date_of_birth)}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <Phone className="h-4 w-4 text-slate-400 shrink-0" />
                  <span className="tabular-nums">{patient.phone}</span>
                </div>
                <div className="flex items-center gap-2">
                  <Mail className="h-4 w-4 text-slate-400 shrink-0" />
                  <span className="truncate">{patient.email || "No email"}</span>
                </div>
                <div className="flex items-center gap-2">
                  <MapPin className="h-4 w-4 text-slate-400 shrink-0" />
                  <span className="truncate">{patient.address || "No address"}</span>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 border-t border-border/70 text-xs">
                <div>
                  <span className="text-muted-foreground block">Emergency Contact</span>
                  <span className="font-medium text-foreground">
                    {patient.emergency_contact_name || "—"}{" "}
                    {patient.emergency_contact_phone ? `(${patient.emergency_contact_phone})` : ""}
                  </span>
                </div>
                <div>
                  <span className="text-muted-foreground block">Chronic Conditions</span>
                  <span className="font-medium text-foreground">
                    {patient.chronic_conditions || "None documented"}
                  </span>
                </div>
                <div>
                  <span className="text-muted-foreground block">Registration Date</span>
                  <span className="font-medium text-foreground">
                    {formatDate(patient.registration_date)}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Tabbed History */}
      <Tabs defaultValue="appointments">
        <TabsList>
          <TabsTrigger value="appointments">
            Appointments ({appointments.length})
          </TabsTrigger>
          <TabsTrigger value="records">
            Medical Records ({records.length})
          </TabsTrigger>
          <TabsTrigger value="vitals">
            Vitals ({vitals.length})
          </TabsTrigger>
          <TabsTrigger value="prescriptions">
            Prescriptions ({prescriptions.length})
          </TabsTrigger>
          <TabsTrigger value="admissions">
            Admissions ({admissions.length})
          </TabsTrigger>
          <TabsTrigger value="billing">
            Billing ({invoices.length})
          </TabsTrigger>
          <TabsTrigger value="labs">
            Lab Reports ({labReports.length})
          </TabsTrigger>
        </TabsList>

        <TabsContent value="appointments">
          <Card>
            <CardContent className="p-0">
              {appointments.length === 0 ? (
                <p className="py-10 text-center text-xs text-muted-foreground">
                  No appointments recorded for this patient.
                </p>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Date & Time</TableHead>
                      <TableHead>Doctor</TableHead>
                      <TableHead>Department</TableHead>
                      <TableHead>Reason</TableHead>
                      <TableHead>Status</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {appointments.map((a) => (
                      <TableRow key={a.id}>
                        <TableCell className="whitespace-nowrap text-xs">
                          <p className="font-medium text-foreground">
                            {formatDate(a.appointment_date)}
                          </p>
                          <p className="text-muted-foreground">
                            {formatTime(a.start_time)} – {formatTime(a.end_time)}
                          </p>
                        </TableCell>
                        <TableCell className="text-xs font-medium">
                          {a.doctor?.full_name ?? "—"}
                        </TableCell>
                        <TableCell className="text-xs">{a.department}</TableCell>
                        <TableCell className="text-xs text-muted-foreground max-w-[260px]">
                          {a.reason}
                        </TableCell>
                        <TableCell>
                          <AppointmentStatusBadge status={a.status} />
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="records" className="space-y-3">
          {records.length === 0 ? (
            <EmptyState
              icon={FileText}
              title="No medical records yet"
              description="Clinical diagnoses, notes, and treatment plans will appear here chronologically."
            />
          ) : (
            records.map((rec) => (
              <Card key={rec.id}>
                <CardHeader className="pb-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <CardTitle>{rec.diagnosis}</CardTitle>
                      {rec.icd10_code && (
                        <Badge variant="outline" className="font-mono text-[11px]">
                          ICD-10: {rec.icd10_code}
                        </Badge>
                      )}
                    </div>
                    <span className="text-xs text-muted-foreground">
                      {formatDateTime(rec.record_date)}
                    </span>
                  </div>
                  <CardDescription>
                    Recorded by {rec.doctor?.full_name ?? "Clinician"} ·{" "}
                    {rec.doctor?.department ?? "General"}
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-2 text-xs leading-relaxed">
                  {rec.symptoms && (
                    <p>
                      <strong className="text-foreground">Symptoms:</strong>{" "}
                      <span className="text-muted-foreground">{rec.symptoms}</span>
                    </p>
                  )}
                  {rec.clinical_notes && (
                    <p>
                      <strong className="text-foreground">Clinical Notes:</strong>{" "}
                      <span className="text-muted-foreground">{rec.clinical_notes}</span>
                    </p>
                  )}
                  {rec.treatment_plan && (
                    <p>
                      <strong className="text-foreground">Treatment Plan:</strong>{" "}
                      <span className="text-muted-foreground">{rec.treatment_plan}</span>
                    </p>
                  )}
                </CardContent>
              </Card>
            ))
          )}
        </TabsContent>

        <TabsContent value="vitals">
          <Card>
            <CardContent className="p-0">
              {vitals.length === 0 ? (
                <p className="py-10 text-center text-xs text-muted-foreground">
                  No vitals recorded yet.
                </p>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Recorded</TableHead>
                      <TableHead>BP (mmHg)</TableHead>
                      <TableHead>Heart Rate</TableHead>
                      <TableHead>Temp (°C)</TableHead>
                      <TableHead>SpO2 (%)</TableHead>
                      <TableHead>Resp. Rate</TableHead>
                      <TableHead>Notes</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {vitals.map((v) => (
                      <TableRow key={v.id} className="text-xs tabular-nums">
                        <TableCell className="whitespace-nowrap">
                          {formatDateTime(v.recorded_at)}
                        </TableCell>
                        <TableCell className="font-medium">
                          {v.systolic_bp && v.diastolic_bp
                            ? `${v.systolic_bp}/${v.diastolic_bp}`
                            : "—"}
                        </TableCell>
                        <TableCell>{v.heart_rate ? `${v.heart_rate} bpm` : "—"}</TableCell>
                        <TableCell>{v.temperature_c ? `${v.temperature_c}°C` : "—"}</TableCell>
                        <TableCell>{v.oxygen_saturation ? `${v.oxygen_saturation}%` : "—"}</TableCell>
                        <TableCell>{v.respiratory_rate ? `${v.respiratory_rate}/min` : "—"}</TableCell>
                        <TableCell className="text-muted-foreground">{v.notes || "—"}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="prescriptions">
          <Card>
            <CardContent className="p-0">
              {prescriptions.length === 0 ? (
                <p className="py-10 text-center text-xs text-muted-foreground">
                  No prescriptions recorded for this patient.
                </p>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Medication</TableHead>
                      <TableHead>Dosage</TableHead>
                      <TableHead>Frequency</TableHead>
                      <TableHead>Duration</TableHead>
                      <TableHead>Prescriber</TableHead>
                      <TableHead>Date</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {prescriptions.map((rx) => (
                      <TableRow key={rx.id} className="text-xs">
                        <TableCell className="font-medium">
                          <div className="flex items-center gap-1.5">
                            <Pill className="h-3.5 w-3.5 text-primary" />
                            <span>{rx.medication_name}</span>
                          </div>
                          {rx.allergy_warning_acknowledged && (
                            <Badge variant="warning" className="mt-1 text-[10px] py-0">
                              Allergy warning acknowledged
                            </Badge>
                          )}
                        </TableCell>
                        <TableCell>{rx.dosage}</TableCell>
                        <TableCell>{rx.frequency}</TableCell>
                        <TableCell>{rx.duration}</TableCell>
                        <TableCell>{rx.doctor?.full_name ?? "—"}</TableCell>
                        <TableCell className="text-muted-foreground whitespace-nowrap">
                          {formatDate(rx.prescribed_at)}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="admissions">
          <Card>
            <CardContent className="p-0">
              {admissions.length === 0 ? (
                <p className="py-10 text-center text-xs text-muted-foreground">
                  No hospital admissions on file.
                </p>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Ward & Bed</TableHead>
                      <TableHead>Attending Doctor</TableHead>
                      <TableHead>Admitted</TableHead>
                      <TableHead>Discharged</TableHead>
                      <TableHead>Reason</TableHead>
                      <TableHead>Status</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {admissions.map((adm) => (
                      <TableRow key={adm.id} className="text-xs">
                        <TableCell>
                          <p className="font-medium text-foreground">{adm.ward_name}</p>
                          <p className="text-muted-foreground">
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
                        <TableCell className="max-w-[240px] text-muted-foreground">
                          {adm.reason}
                        </TableCell>
                        <TableCell>
                          <AdmissionStatusBadge status={adm.status} />
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="billing" className="space-y-4">
          {invoices.length === 0 ? (
            <EmptyState
              icon={ReceiptIndianRupee}
              title="No billing invoices found"
              description="Invoices linked to this patient will appear here once generated."
            />
          ) : (
            <>
              {(() => {
                const s = computeBillingSummary(invoices);
                return (
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <Card className="p-4">
                      <p className="text-[11px] uppercase tracking-wider text-muted-foreground font-medium">
                        Total Billed
                      </p>
                      <p className="text-xl font-bold tabular-nums mt-0.5">
                        {formatINR(s.totalBilled)}
                      </p>
                    </Card>
                    <Card className="p-4">
                      <p className="text-[11px] uppercase tracking-wider text-muted-foreground font-medium">
                        Total Paid
                      </p>
                      <p className="text-xl font-bold text-success tabular-nums mt-0.5">
                        {formatINR(s.totalCollected)}
                      </p>
                    </Card>
                    <Card className="p-4">
                      <p className="text-[11px] uppercase tracking-wider text-muted-foreground font-medium">
                        Outstanding Balance
                      </p>
                      <p
                        className={`text-xl font-bold tabular-nums mt-0.5 ${
                          s.totalOutstanding > 0 ? "text-primary" : "text-success"
                        }`}
                      >
                        {formatINR(s.totalOutstanding)}
                      </p>
                    </Card>
                  </div>
                );
              })()}
              <Card>
                <CardContent className="p-0">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Invoice #</TableHead>
                        <TableHead>Date</TableHead>
                        <TableHead className="text-right">Total</TableHead>
                        <TableHead className="text-right">Paid</TableHead>
                        <TableHead className="text-right">Balance</TableHead>
                        <TableHead>Method</TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead className="text-right">Action</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {invoices.map((inv) => (
                        <TableRow key={inv.id} className="text-xs">
                          <TableCell className="font-mono font-semibold">
                            {inv.invoice_number}
                          </TableCell>
                          <TableCell className="whitespace-nowrap">
                            {formatDate(inv.invoice_date)}
                          </TableCell>
                          <TableCell className="text-right font-semibold tabular-nums">
                            {formatINR(inv.total_amount)}
                          </TableCell>
                          <TableCell className="text-right text-success tabular-nums">
                            {formatINR(inv.amount_paid)}
                          </TableCell>
                          <TableCell className="text-right font-semibold tabular-nums">
                            {formatINR(inv.balance_due)}
                          </TableCell>
                          <TableCell className="text-muted-foreground">
                            {inv.payment_method ? PAYMENT_METHOD_LABELS[inv.payment_method] : "—"}
                          </TableCell>
                          <TableCell>
                            <PaymentStatusBadge status={inv.payment_status} />
                          </TableCell>
                          <TableCell className="text-right">
                            <Button
                              variant="outline"
                              size="sm"
                              className="h-7 text-[11px]"
                              onClick={() => setSelectedInvoice(inv)}
                            >
                              <Eye className="h-3.5 w-3.5" />
                              Details
                            </Button>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </CardContent>
              </Card>
            </>
          )}
        </TabsContent>

        <TabsContent value="labs" className="space-y-4">
          {labReports.length === 0 ? (
            <EmptyState
              icon={FlaskConical}
              title="No laboratory reports found"
              description="Diagnostic reports ordered for this patient will appear here."
            />
          ) : (
            <Card>
              <CardContent className="p-0">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Report ID</TableHead>
                      <TableHead>Test Panel</TableHead>
                      <TableHead>Date</TableHead>
                      <TableHead>Referring Doctor</TableHead>
                      <TableHead>Flags</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead className="text-right">Action</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {labReports.map((rep) => {
                      const flagged =
                        rep.status === "completed"
                          ? (rep.parameters ?? []).filter((p) => p.flag !== "Normal").length
                          : 0;
                      return (
                        <TableRow key={rep.id} className="text-xs">
                          <TableCell className="font-mono font-semibold">
                            {rep.report_number}
                          </TableCell>
                          <TableCell>
                            <p className="font-medium text-foreground">{rep.test_name}</p>
                            <p className="text-[11px] text-muted-foreground">{rep.test_category}</p>
                          </TableCell>
                          <TableCell className="whitespace-nowrap">
                            {formatDate(rep.test_date)}
                          </TableCell>
                          <TableCell>{rep.doctor?.full_name ?? "—"}</TableCell>
                          <TableCell>
                            {rep.status !== "completed" ? (
                              <span className="text-muted-foreground">—</span>
                            ) : flagged > 0 ? (
                              <Badge variant="warning" className="text-[11px] py-0">
                                {flagged} flagged
                              </Badge>
                            ) : (
                              <Badge variant="success" className="text-[11px] py-0">
                                All Normal
                              </Badge>
                            )}
                          </TableCell>
                          <TableCell>
                            <LabStatusBadge status={rep.status} />
                          </TableCell>
                          <TableCell className="text-right">
                            <Button
                              variant="outline"
                              size="sm"
                              className="h-7 text-[11px]"
                              onClick={() => setSelectedReport(rep)}
                            >
                              <Eye className="h-3.5 w-3.5" />
                              View Report
                            </Button>
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          )}
        </TabsContent>
      </Tabs>

      <InvoiceModal invoice={selectedInvoice} onClose={() => setSelectedInvoice(null)} />
      <LabReportModal report={selectedReport} onClose={() => setSelectedReport(null)} />
    </div>
  );
}
