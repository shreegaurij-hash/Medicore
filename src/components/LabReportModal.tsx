import { Printer, AlertTriangle, FlaskConical } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Logo } from "@/components/Logo";
import { LabFlagBadge, LabStatusBadge } from "@/components/StatusBadge";
import type { LabReport } from "@/types";
import { formatDate, getAge } from "@/utils/format";

interface LabReportModalProps {
  report: LabReport | null;
  onClose: () => void;
}

export function LabReportModal({ report, onClose }: LabReportModalProps) {
  if (!report) return null;

  const params = Array.isArray(report.parameters) ? report.parameters : [];
  const age = getAge(report.patient?.date_of_birth);
  const abnormalCount =
    report.status === "completed"
      ? params.filter((p) => p.flag !== "Normal").length
      : 0;

  return (
    <Dialog open={Boolean(report)} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-3xl print-only-container">
        <DialogHeader className="no-print">
          <div className="flex items-center justify-between pr-6">
            <DialogTitle>Laboratory Report · {report.report_number}</DialogTitle>
            <Button size="sm" variant="outline" onClick={() => window.print()}>
              <Printer className="h-4 w-4" />
              Print / Save PDF
            </Button>
          </div>
        </DialogHeader>

        {/* Hospital Lab Report Paper Layout */}
        <div className="rounded-xl border border-border bg-white p-6 sm:p-8 space-y-5 text-foreground">
          {/* Mandatory Synthetic Demo Data Warning */}
          <div className="flex items-start gap-2.5 rounded-lg border border-amber-200 bg-warning-soft px-3.5 py-2.5 text-[11px] font-medium text-amber-900">
            <AlertTriangle className="h-4 w-4 text-warning shrink-0 mt-0.5" />
            <span>
              <strong>DEMO / SYNTHETIC DATA</strong> — Generated solely for hackathon testing and
              demonstration. These values are <strong>not</strong> genuine clinical results and must
              not be used for medical decisions.
            </span>
          </div>

          {/* Header */}
          <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4 pb-4 border-b border-border">
            <div className="space-y-1.5">
              <Logo />
              <p className="text-xs font-medium text-foreground flex items-center gap-1.5">
                <FlaskConical className="h-3.5 w-3.5 text-primary" />
                {report.laboratory_name}
              </p>
              <p className="text-[11px] text-muted-foreground">
                Department of {report.test_category}
              </p>
            </div>
            <div className="sm:text-right space-y-1">
              <p className="text-xs uppercase tracking-wider font-semibold text-muted-foreground">
                Diagnostic Report
              </p>
              <p className="font-mono text-base font-bold text-foreground">
                {report.report_number}
              </p>
              <p className="text-xs text-muted-foreground">
                Test Date: <strong className="text-foreground">{formatDate(report.test_date)}</strong>
              </p>
              <div className="sm:flex sm:justify-end pt-0.5">
                <LabStatusBadge status={report.status} />
              </div>
            </div>
          </div>

          {/* Patient & Referring Doctor Metadata */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 rounded-lg bg-muted/35 p-4 text-xs">
            <div className="space-y-1">
              <p className="text-[10.5px] font-semibold uppercase tracking-wider text-muted-foreground">
                Patient Details
              </p>
              <p className="text-sm font-semibold text-foreground">
                {report.patient?.full_name ?? "Patient"}
              </p>
              <p className="font-mono text-muted-foreground">
                ID: {report.patient?.patient_number ?? "—"}
              </p>
              <p className="text-muted-foreground capitalize">
                {age !== null ? `${age} yrs` : "—"} ·{" "}
                {report.patient?.gender?.replace(/_/g, " ") ?? "—"} · Blood:{" "}
                {report.patient?.blood_group ?? "—"}
              </p>
            </div>
            <div className="space-y-1 sm:text-right">
              <p className="text-[10.5px] font-semibold uppercase tracking-wider text-muted-foreground">
                Referring Physician
              </p>
              <p className="text-sm font-semibold text-foreground">
                {report.doctor?.full_name ?? "—"}
              </p>
              <p className="text-muted-foreground">
                {report.doctor?.department ?? "General Medicine"}
              </p>
              <p className="text-muted-foreground">
                Panel: <strong className="text-foreground">{report.test_name}</strong>
              </p>
            </div>
          </div>

          {/* Test Heading */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-base font-bold text-foreground">{report.test_name}</h3>
            {report.status === "completed" && (
              <Badge variant={abnormalCount > 0 ? "warning" : "success"}>
                {abnormalCount > 0
                  ? `${abnormalCount} flagged parameter${abnormalCount > 1 ? "s" : ""}`
                  : "All parameters within normal range"}
              </Badge>
            )}
          </div>

          {/* Results Table */}
          <div className="rounded-lg border border-border overflow-hidden">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Parameter</TableHead>
                  <TableHead>Result</TableHead>
                  <TableHead>Unit</TableHead>
                  <TableHead>Reference Range</TableHead>
                  <TableHead>Flag</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {params.map((p, idx) => {
                  const isPending = report.status !== "completed";
                  return (
                    <TableRow
                      key={idx}
                      className={`text-xs ${
                        !isPending && p.flag !== "Normal" ? "bg-coral-50/35" : ""
                      }`}
                    >
                      <TableCell className="font-medium text-foreground">{p.name}</TableCell>
                      <TableCell
                        className={`tabular-nums font-semibold ${
                          isPending
                            ? "text-muted-foreground italic font-normal"
                            : p.flag === "High"
                            ? "text-destructive"
                            : p.flag === "Low"
                            ? "text-warning"
                            : "text-foreground"
                        }`}
                      >
                        {p.value}
                      </TableCell>
                      <TableCell className="text-muted-foreground">{p.unit}</TableCell>
                      <TableCell className="text-muted-foreground tabular-nums">
                        {p.reference_range}
                      </TableCell>
                      <TableCell>
                        {isPending ? (
                          <Badge variant="muted" className="text-[11px] py-0">
                            {report.status === "processing" ? "Processing" : "Pending"}
                          </Badge>
                        ) : (
                          <LabFlagBadge flag={p.flag} />
                        )}
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>

          {/* Notes & Signature Footer */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-3 border-t border-border/70 text-xs">
            <div className="sm:col-span-2 space-y-1">
              <p className="text-[10.5px] font-semibold uppercase tracking-wider text-muted-foreground">
                Clinical / Lab Notes
              </p>
              <p className="text-muted-foreground leading-relaxed">
                {report.notes || "No additional notes."}
              </p>
            </div>
            <div className="sm:text-right space-y-0.5 text-[11px] text-muted-foreground">
              <p className="font-semibold text-foreground">Authorized Signatory (Demo)</p>
              <p>MediCore Pathology Team</p>
              <p className="font-mono text-[10px]">SYNTHETIC TEST REPORT</p>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
