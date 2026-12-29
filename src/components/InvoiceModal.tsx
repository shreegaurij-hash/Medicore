import { Printer, AlertCircle } from "lucide-react";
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
import { PaymentStatusBadge } from "@/components/StatusBadge";
import { PAYMENT_METHOD_LABELS, type BillingInvoice } from "@/types";
import { formatDate, formatINR } from "@/utils/format";

interface InvoiceModalProps {
  invoice: BillingInvoice | null;
  onClose: () => void;
}

export function InvoiceModal({ invoice, onClose }: InvoiceModalProps) {
  if (!invoice) return null;

  const items = Array.isArray(invoice.line_items) ? invoice.line_items : [];

  return (
    <Dialog open={Boolean(invoice)} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-3xl print-only-container">
        <DialogHeader className="no-print">
          <div className="flex items-center justify-between pr-6">
            <DialogTitle>Invoice {invoice.invoice_number}</DialogTitle>
            <Button size="sm" variant="outline" onClick={() => window.print()}>
              <Printer className="h-4 w-4" />
              Print / Save PDF
            </Button>
          </div>
        </DialogHeader>

        {/* Hospital Invoice Paper Layout */}
        <div className="rounded-xl border border-border bg-white p-6 sm:p-8 space-y-6 text-foreground">
          {/* Demo Data Banner */}
          <div className="flex items-center gap-2 rounded-lg border border-amber-200 bg-warning-soft px-3 py-2 text-[11px] font-medium text-amber-900">
            <AlertCircle className="h-3.5 w-3.5 text-warning shrink-0" />
            <span>
              DEMO / SYNTHETIC DATA — Generated for hackathon testing only. Not a real tax invoice.
            </span>
          </div>

          {/* Header */}
          <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4 pb-5 border-b border-border">
            <div className="space-y-2">
              <Logo />
              <p className="text-xs text-muted-foreground leading-relaxed">
                MediCore Multispeciality Hospital (Demo Environment)
                <br />
                Billing &amp; Revenue Desk · Bengaluru, Karnataka
              </p>
            </div>
            <div className="sm:text-right space-y-1.5">
              <p className="text-xs uppercase tracking-wider font-semibold text-muted-foreground">
                Patient Invoice
              </p>
              <p className="font-mono text-base font-bold text-foreground">
                {invoice.invoice_number}
              </p>
              <p className="text-xs text-muted-foreground">
                Date: <strong className="text-foreground">{formatDate(invoice.invoice_date)}</strong>
              </p>
              <div className="sm:flex sm:justify-end pt-0.5">
                <PaymentStatusBadge status={invoice.payment_status} />
              </div>
            </div>
          </div>

          {/* Patient & Doctor Details */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 rounded-lg bg-muted/35 p-4 text-xs">
            <div className="space-y-1">
              <p className="text-[10.5px] font-semibold uppercase tracking-wider text-muted-foreground">
                Billed To
              </p>
              <p className="text-sm font-semibold text-foreground">
                {invoice.patient?.full_name ?? "Patient"}
              </p>
              <p className="font-mono text-muted-foreground">
                ID: {invoice.patient?.patient_number ?? "—"}
              </p>
              {invoice.patient?.phone && (
                <p className="text-muted-foreground">{invoice.patient.phone}</p>
              )}
              {invoice.patient?.address && (
                <p className="text-muted-foreground">{invoice.patient.address}</p>
              )}
            </div>
            <div className="space-y-1 sm:text-right">
              <p className="text-[10.5px] font-semibold uppercase tracking-wider text-muted-foreground">
                Attending Physician
              </p>
              <p className="text-sm font-semibold text-foreground">
                {invoice.doctor?.full_name ?? "—"}
              </p>
              <p className="text-muted-foreground">
                {invoice.doctor?.department ?? "General Care"}
              </p>
              <p className="text-muted-foreground pt-1">
                Payment Method:{" "}
                <strong className="text-foreground">
                  {invoice.payment_method ? PAYMENT_METHOD_LABELS[invoice.payment_method] : "Unpaid"}
                </strong>
              </p>
            </div>
          </div>

          {/* Line Items */}
          <div className="rounded-lg border border-border overflow-hidden">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Category</TableHead>
                  <TableHead>Description</TableHead>
                  <TableHead className="text-right">Amount</TableHead>
                  <TableHead className="text-right">GST</TableHead>
                  <TableHead className="text-right">Line Total</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {items.length > 0 ? (
                  items.map((item, idx) => (
                    <TableRow key={idx} className="text-xs">
                      <TableCell>
                        <Badge variant="outline" className="text-[11px] py-0">
                          {item.category}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-foreground">{item.description}</TableCell>
                      <TableCell className="text-right tabular-nums">
                        {formatINR(item.amount)}
                      </TableCell>
                      <TableCell className="text-right tabular-nums text-muted-foreground">
                        {item.gst_rate > 0 ? `${item.gst_rate}% (${formatINR(item.gst_amount)})` : "Exempt (0%)"}
                      </TableCell>
                      <TableCell className="text-right font-medium tabular-nums">
                        {formatINR(Number(item.amount) + Number(item.gst_amount))}
                      </TableCell>
                    </TableRow>
                  ))
                ) : (
                  <TableRow className="text-xs">
                    <TableCell colSpan={5} className="text-center text-muted-foreground py-4">
                      Consultation: {formatINR(invoice.consultation_charges)} · Lab:{" "}
                      {formatINR(invoice.lab_charges)} · Medication:{" "}
                      {formatINR(invoice.medication_charges)} · Other:{" "}
                      {formatINR(invoice.other_charges)}
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </div>

          {/* Totals Breakdown */}
          <div className="flex flex-col sm:flex-row sm:justify-between gap-4 pt-1">
            <div className="text-[11px] text-muted-foreground max-w-sm space-y-1.5 leading-relaxed">
              {invoice.gst_notes && (
                <p>
                  <strong className="text-foreground">GST Note:</strong> {invoice.gst_notes}
                </p>
              )}
              {invoice.notes && (
                <p>
                  <strong className="text-foreground">Remarks:</strong> {invoice.notes}
                </p>
              )}
            </div>

            <div className="w-full sm:w-72 space-y-1.5 text-xs">
              <div className="flex justify-between">
                <span className="text-muted-foreground">Subtotal</span>
                <span className="tabular-nums font-medium">{formatINR(invoice.subtotal)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Discount</span>
                <span className="tabular-nums text-success">
                  − {formatINR(invoice.discount_amount)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">GST</span>
                <span className="tabular-nums">{formatINR(invoice.gst_amount)}</span>
              </div>
              <div className="flex justify-between border-t border-border pt-2 text-sm font-bold">
                <span>Final Payable</span>
                <span className="tabular-nums">{formatINR(invoice.total_amount)}</span>
              </div>
              <div className="flex justify-between text-success font-medium">
                <span>Amount Paid</span>
                <span className="tabular-nums">{formatINR(invoice.amount_paid)}</span>
              </div>
              <div className="flex justify-between border-t border-dashed border-border pt-1.5 font-semibold text-foreground">
                <span>Outstanding Balance</span>
                <span
                  className={`tabular-nums ${
                    Number(invoice.balance_due) > 0 ? "text-primary" : "text-success"
                  }`}
                >
                  {formatINR(invoice.balance_due)}
                </span>
              </div>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
