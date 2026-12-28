import { useEffect, useState, useCallback, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import {
  FlaskConical,
  CheckCircle2,
  Clock,
  Activity,
  Search,
  Eye,
  AlertTriangle,
  RefreshCw,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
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
import { LabStatusBadge } from "@/components/StatusBadge";
import { EmptyState } from "@/components/EmptyState";
import { TableSkeleton } from "@/components/LoadingState";
import { LabReportModal } from "@/components/LabReportModal";
import { useAuth } from "@/hooks/useAuth";
import { computeLabSummary, listLabReports } from "@/services/labReports";
import { LAB_TEST_NAMES, type LabReport } from "@/types";
import { formatDate } from "@/utils/format";

export function LaboratoryPage() {
  const { configured, user } = useAuth();
  const navigate = useNavigate();

  const [reports, setReports] = useState<LabReport[]>([]);
  const [loading, setLoading] = useState(configured);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [testFilter, setTestFilter] = useState("all");
  const [selectedReport, setSelectedReport] = useState<LabReport | null>(null);

  const load = useCallback(async () => {
    if (!configured || !user) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setLoadError(null);
    try {
      const rows = await listLabReports();
      setReports(rows);
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Unable to load laboratory reports.";
      setLoadError(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  }, [configured, user]);

  useEffect(() => {
    void load();
  }, [load]);

  const summary = useMemo(() => computeLabSummary(reports), [reports]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return reports.filter((r) => {
      if (statusFilter !== "all" && r.status !== statusFilter) return false;
      if (testFilter !== "all" && r.test_name !== testFilter) return false;
      if (q) {
        const match =
          r.report_number.toLowerCase().includes(q) ||
          r.test_name.toLowerCase().includes(q) ||
          r.patient?.full_name.toLowerCase().includes(q) ||
          r.patient?.patient_number.toLowerCase().includes(q) ||
          r.doctor?.full_name.toLowerCase().includes(q);
        if (!match) return false;
      }
      return true;
    });
  }, [reports, search, statusFilter, testFilter]);

  return (
    <div className="space-y-5 animate-fade-in">
      <PageHeader
        title="Laboratory Reports"
        description="Browse, inspect, and print diagnostic lab panels linked to patients and referring doctors."
        badge={
          <Badge variant="warning" className="text-[11px]">
            Demo Data
          </Badge>
        }
        actions={
          <Button
            variant="outline"
            size="sm"
            onClick={() => void load()}
            disabled={loading || !configured}
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
            Refresh
          </Button>
        }
      />

      {/* Synthetic Data Disclaimer */}
      <div className="rounded-lg border border-amber-200 bg-warning-soft px-4 py-2.5 text-xs text-amber-900 flex items-center gap-2">
        <AlertTriangle className="h-3.5 w-3.5 text-warning shrink-0" />
        <span>
          <strong>DEMO / SYNTHETIC DATA:</strong> All laboratory reports contain simulated values
          for hackathon demonstration only. Do not use for real clinical diagnosis or treatment.
        </span>
      </div>

      {!configured ? (
        <EmptyState
          icon={FlaskConical}
          title="Supabase required for laboratory reports"
          description="Connect your Supabase project to view live diagnostic reports."
        />
      ) : loading ? (
        <TableSkeleton rows={6} cols={6} />
      ) : loadError ? (
        <EmptyState
          icon={FlaskConical}
          title="Laboratory table not yet initialized"
          description={`${loadError} Run supabase/migrations/0003_billing_and_lab_reports.sql and supabase/seed_billing_and_labs.sql in Supabase SQL Editor.`}
          action={
            <Button size="sm" onClick={() => void load()}>
              Retry
            </Button>
          }
        />
      ) : (
        <>
          {/* KPI Summary Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <StatCard
              label="Total Reports"
              value={summary.totalReports}
              sublabel="All diagnostic panels"
              icon={FlaskConical}
              tone="default"
            />
            <StatCard
              label="Completed"
              value={summary.completedCount}
              sublabel="Ready to view & print"
              icon={CheckCircle2}
              tone="success"
            />
            <StatCard
              label="Processing"
              value={summary.processingCount}
              sublabel="Under lab analysis"
              icon={Activity}
              tone="info"
            />
            <StatCard
              label="Pending"
              value={summary.pendingCount}
              sublabel="Awaiting results"
              icon={Clock}
              tone="coral"
            />
          </div>

          {/* Filter Toolbar */}
          <div className="rounded-xl border border-border bg-card p-3.5 shadow-card flex flex-col lg:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search report #, test name, patient, ID, or doctor..."
                className="pl-9"
              />
            </div>
            <Select value={testFilter} onValueChange={setTestFilter}>
              <SelectTrigger className="lg:w-[240px]">
                <SelectValue placeholder="Test Panel" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Test Panels</SelectItem>
                {LAB_TEST_NAMES.map((name) => (
                  <SelectItem key={name} value={name}>
                    {name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="lg:w-[160px]">
                <SelectValue placeholder="Status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Statuses</SelectItem>
                <SelectItem value="completed">Completed</SelectItem>
                <SelectItem value="processing">Processing</SelectItem>
                <SelectItem value="pending">Pending</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Reports Table */}
          {filtered.length === 0 ? (
            <EmptyState
              icon={FlaskConical}
              title="No matching lab reports"
              description="Try adjusting your search or filter selections."
            />
          ) : (
            <div className="rounded-xl border border-border bg-card shadow-card overflow-hidden">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Report ID</TableHead>
                    <TableHead>Patient</TableHead>
                    <TableHead>Test Panel</TableHead>
                    <TableHead>Date</TableHead>
                    <TableHead>Referring Doctor</TableHead>
                    <TableHead>Flags</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="text-right">Action</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filtered.map((rep) => {
                    const flagged =
                      rep.status === "completed"
                        ? (rep.parameters ?? []).filter((p) => p.flag !== "Normal").length
                        : 0;
                    return (
                      <TableRow key={rep.id} className="text-xs">
                        <TableCell className="font-mono font-semibold text-foreground whitespace-nowrap">
                          {rep.report_number}
                        </TableCell>
                        <TableCell>
                          <button
                            type="button"
                            onClick={() => navigate(`/patients/${rep.patient_id}`)}
                            className="text-left group"
                          >
                            <p className="font-medium text-foreground group-hover:text-primary">
                              {rep.patient?.full_name ?? "Patient"}
                            </p>
                            <p className="text-[11px] font-mono text-muted-foreground">
                              {rep.patient?.patient_number}
                            </p>
                          </button>
                        </TableCell>
                        <TableCell>
                          <p className="font-medium text-foreground">{rep.test_name}</p>
                          <p className="text-[11px] text-muted-foreground">{rep.test_category}</p>
                        </TableCell>
                        <TableCell className="whitespace-nowrap text-muted-foreground">
                          {formatDate(rep.test_date)}
                        </TableCell>
                        <TableCell className="text-muted-foreground">
                          {rep.doctor?.full_name ?? "—"}
                        </TableCell>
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
                            View
                          </Button>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </div>
          )}
        </>
      )}

      {/* Printable Report Viewer */}
      <LabReportModal report={selectedReport} onClose={() => setSelectedReport(null)} />
    </div>
  );
}
