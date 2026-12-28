import { useEffect, useState, useCallback, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import {
  ReceiptIndianRupee,
  Wallet,
  Clock,
  AlertCircle,
  Search,
  Eye,
  CreditCard,
  RefreshCw,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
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
import { PaymentStatusBadge } from "@/components/StatusBadge";
import { EmptyState } from "@/components/EmptyState";
import { TableSkeleton } from "@/components/LoadingState";
import { InvoiceModal } from "@/components/InvoiceModal";
import { useAuth } from "@/hooks/useAuth";
import {
  computeBillingSummary,
  listInvoices,
  recordInvoicePayment,
} from "@/services/billing";
import {
  PAYMENT_METHOD_LABELS,
  type BillingInvoice,
  type PaymentMethod,
} from "@/types";
import { formatDate, formatINR } from "@/utils/format";

export function BillingPage() {
  const { configured, user, profile } = useAuth();
  const navigate = useNavigate();

  const [allInvoices, setAllInvoices] = useState<BillingInvoice[]>([]);
  const [loading, setLoading] = useState(configured);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [methodFilter, setMethodFilter] = useState("all");

  const [selectedInvoice, setSelectedInvoice] = useState<BillingInvoice | null>(null);
  const [paymentTarget, setPaymentTarget] = useState<BillingInvoice | null>(null);
  const [payAmount, setPayAmount] = useState("");
  const [payMethod, setPayMethod] = useState<PaymentMethod>("upi");
  const [savingPay, setSavingPay] = useState(false);

  const load = useCallback(async () => {
    if (!configured || !user) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setLoadError(null);
    try {
      const rows = await listInvoices();
      setAllInvoices(rows);
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Unable to load billing invoices.";
      setLoadError(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  }, [configured, user]);

  useEffect(() => {
    void load();
  }, [load]);

  // All dashboard KPIs strictly computed from real database records
  const summary = useMemo(() => computeBillingSummary(allInvoices), [allInvoices]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return allInvoices.filter((inv) => {
      if (statusFilter !== "all" && inv.payment_status !== statusFilter) return false;
      if (methodFilter !== "all" && inv.payment_method !== methodFilter) return false;
      if (q) {
        const match =
          inv.invoice_number.toLowerCase().includes(q) ||
          inv.patient?.full_name.toLowerCase().includes(q) ||
          inv.patient?.patient_number.toLowerCase().includes(q) ||
          inv.doctor?.full_name.toLowerCase().includes(q);
        if (!match) return false;
      }
      return true;
    });
  }, [allInvoices, search, statusFilter, methodFilter]);

  const openPaymentDialog = (inv: BillingInvoice) => {
    setPaymentTarget(inv);
    setPayAmount(String(inv.balance_due));
    setPayMethod(inv.payment_method ?? "upi");
  };

  const handleRecordPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!paymentTarget) return;
    setSavingPay(true);
    try {
      await recordInvoicePayment(paymentTarget, Number(payAmount), payMethod);
      toast.success(`Payment recorded for ${paymentTarget.invoice_number}.`);
      setPaymentTarget(null);
      await load();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to record payment.");
    } finally {
      setSavingPay(false);
    }
  };

  const canRecordPayment =
    profile?.role === "admin" || profile?.role === "receptionist";

  return (
    <div className="space-y-5 animate-fade-in">
      <PageHeader
        title="Billing & Invoices"
        description="Track consultation, diagnostic lab, pharmacy, GST breakdown, and payment collections across patients."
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

      {/* Demo Data Notice */}
      <div className="rounded-lg border border-amber-200 bg-warning-soft px-4 py-2.5 text-xs text-amber-900 flex items-center gap-2">
        <AlertCircle className="h-3.5 w-3.5 text-warning shrink-0" />
        <span>
          <strong>DEMO / SYNTHETIC DATA:</strong> Billing records use illustrative INR values for
          hackathon testing only. 0% GST applies to exempt healthcare consultations &amp; diagnostic
          labs; 12% GST on medications; 18% GST on taxable supplies.
        </span>
      </div>

      {!configured ? (
        <EmptyState
          icon={ReceiptIndianRupee}
          title="Supabase required for billing"
          description="Connect your Supabase project to view live billing totals and invoices."
        />
      ) : loading ? (
        <TableSkeleton rows={6} cols={6} />
      ) : loadError ? (
        <EmptyState
          icon={ReceiptIndianRupee}
          title="Billing table not yet initialized"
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
              label="Total Billed"
              value={formatINR(summary.totalBilled)}
              sublabel={`${summary.totalInvoices} total invoices`}
              icon={ReceiptIndianRupee}
              tone="default"
            />
            <StatCard
              label="Total Collected"
              value={formatINR(summary.totalCollected)}
              sublabel={`${summary.paidCount} fully paid`}
              icon={Wallet}
              tone="success"
            />
            <StatCard
              label="Outstanding Balance"
              value={formatINR(summary.totalOutstanding)}
              sublabel={`${summary.partiallyPaidCount} partially paid`}
              icon={AlertCircle}
              tone="coral"
            />
            <StatCard
              label="Pending Invoices"
              value={summary.pendingCount}
              sublabel="Awaiting first payment"
              icon={Clock}
              tone="info"
            />
          </div>

          {/* Filter Toolbar */}
          <div className="rounded-xl border border-border bg-card p-3.5 shadow-card flex flex-col lg:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search invoice #, patient name, patient ID, or doctor..."
                className="pl-9"
              />
            </div>
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="lg:w-[170px]">
                <SelectValue placeholder="Payment Status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Statuses</SelectItem>
                <SelectItem value="paid">Paid</SelectItem>
                <SelectItem value="partially_paid">Partially Paid</SelectItem>
                <SelectItem value="pending">Pending</SelectItem>
              </SelectContent>
            </Select>
            <Select value={methodFilter} onValueChange={setMethodFilter}>
              <SelectTrigger className="lg:w-[170px]">
                <SelectValue placeholder="Payment Method" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Methods</SelectItem>
                <SelectItem value="upi">UPI</SelectItem>
                <SelectItem value="card">Card</SelectItem>
                <SelectItem value="cash">Cash</SelectItem>
                <SelectItem value="net_banking">Net Banking</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Invoices Table */}
          {filtered.length === 0 ? (
            <EmptyState
              icon={ReceiptIndianRupee}
              title="No matching invoices"
              description="Adjust your search or payment status filter."
            />
          ) : (
            <div className="rounded-xl border border-border bg-card shadow-card overflow-hidden">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Invoice #</TableHead>
                    <TableHead>Patient</TableHead>
                    <TableHead>Date</TableHead>
                    <TableHead className="text-right">Total</TableHead>
                    <TableHead className="text-right">Paid</TableHead>
                    <TableHead className="text-right">Balance</TableHead>
                    <TableHead>Method</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filtered.map((inv) => (
                    <TableRow key={inv.id} className="text-xs">
                      <TableCell className="font-mono font-semibold text-foreground whitespace-nowrap">
                        {inv.invoice_number}
                      </TableCell>
                      <TableCell>
                        <button
                          type="button"
                          onClick={() => navigate(`/patients/${inv.patient_id}`)}
                          className="text-left group"
                        >
                          <p className="font-medium text-foreground group-hover:text-primary">
                            {inv.patient?.full_name ?? "Patient"}
                          </p>
                          <p className="text-[11px] font-mono text-muted-foreground">
                            {inv.patient?.patient_number}
                          </p>
                        </button>
                      </TableCell>
                      <TableCell className="whitespace-nowrap text-muted-foreground">
                        {formatDate(inv.invoice_date)}
                      </TableCell>
                      <TableCell className="text-right font-semibold tabular-nums">
                        {formatINR(inv.total_amount)}
                      </TableCell>
                      <TableCell className="text-right text-success tabular-nums">
                        {formatINR(inv.amount_paid)}
                      </TableCell>
                      <TableCell
                        className={`text-right font-semibold tabular-nums ${
                          Number(inv.balance_due) > 0 ? "text-primary" : "text-muted-foreground"
                        }`}
                      >
                        {formatINR(inv.balance_due)}
                      </TableCell>
                      <TableCell className="text-muted-foreground whitespace-nowrap">
                        {inv.payment_method ? PAYMENT_METHOD_LABELS[inv.payment_method] : "—"}
                      </TableCell>
                      <TableCell>
                        <PaymentStatusBadge status={inv.payment_status} />
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="inline-flex items-center gap-1">
                          <Button
                            variant="ghost"
                            size="icon-sm"
                            title="View / Print Invoice"
                            onClick={() => setSelectedInvoice(inv)}
                          >
                            <Eye className="h-4 w-4 text-muted-foreground" />
                          </Button>
                          {canRecordPayment && inv.payment_status !== "paid" && (
                            <Button
                              variant="ghost"
                              size="icon-sm"
                              title="Record payment"
                              onClick={() => openPaymentDialog(inv)}
                            >
                              <CreditCard className="h-4 w-4 text-primary" />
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
        </>
      )}

      {/* Printable Invoice Preview */}
      <InvoiceModal invoice={selectedInvoice} onClose={() => setSelectedInvoice(null)} />

      {/* Record Payment Dialog */}
      <Dialog
        open={Boolean(paymentTarget)}
        onOpenChange={(open) => !open && setPaymentTarget(null)}
      >
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>Record Payment</DialogTitle>
            <DialogDescription>
              {paymentTarget
                ? `${paymentTarget.invoice_number} · Outstanding balance: ${formatINR(paymentTarget.balance_due)}`
                : ""}
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleRecordPayment} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="pay-amount">Payment Amount (₹) *</Label>
              <Input
                id="pay-amount"
                type="number"
                step="0.01"
                min="1"
                max={paymentTarget?.balance_due ?? undefined}
                value={payAmount}
                onChange={(e) => setPayAmount(e.target.value)}
                required
              />
            </div>
            <div className="space-y-1.5">
              <Label>Payment Method *</Label>
              <Select
                value={payMethod}
                onValueChange={(v) => setPayMethod(v as PaymentMethod)}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="upi">UPI</SelectItem>
                  <SelectItem value="card">Card</SelectItem>
                  <SelectItem value="cash">Cash</SelectItem>
                  <SelectItem value="net_banking">Net Banking</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setPaymentTarget(null)}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={savingPay}>
                {savingPay ? "Saving..." : "Confirm Payment"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
