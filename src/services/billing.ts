import { supabase } from "@/integrations/supabase/client";
import type { BillingInvoice, PaymentMethod, PaymentStatus } from "@/types";
import { extractErrorMessage } from "@/utils/format";

const INVOICE_SELECT = `
  *,
  patient:patients(id, patient_number, full_name, phone, email, address),
  doctor:doctors(id, doctor_number, full_name, department, specialization)
`;

export interface BillingFilters {
  search?: string;
  status?: string;
  method?: string;
  patientId?: string;
}

export interface BillingSummary {
  totalBilled: number;
  totalCollected: number;
  totalOutstanding: number;
  pendingCount: number;
  partiallyPaidCount: number;
  paidCount: number;
  totalInvoices: number;
}

export async function listInvoices(filters: BillingFilters = {}): Promise<BillingInvoice[]> {
  let query = supabase
    .from("billing_invoices")
    .select(INVOICE_SELECT)
    .order("invoice_date", { ascending: false })
    .order("invoice_number", { ascending: false });

  if (filters.status && filters.status !== "all") {
    query = query.eq("payment_status", filters.status);
  }
  if (filters.method && filters.method !== "all") {
    query = query.eq("payment_method", filters.method);
  }
  if (filters.patientId) {
    query = query.eq("patient_id", filters.patientId);
  }

  const { data, error } = await query;
  if (error) {
    throw new Error(extractErrorMessage(error, "Unable to load billing invoices."));
  }

  let rows = (data ?? []) as BillingInvoice[];
  if (filters.search?.trim()) {
    const q = filters.search.trim().toLowerCase();
    rows = rows.filter(
      (inv) =>
        inv.invoice_number.toLowerCase().includes(q) ||
        inv.patient?.full_name.toLowerCase().includes(q) ||
        inv.patient?.patient_number.toLowerCase().includes(q) ||
        inv.doctor?.full_name.toLowerCase().includes(q)
    );
  }
  return rows;
}

export function computeBillingSummary(invoices: BillingInvoice[]): BillingSummary {
  let totalBilled = 0;
  let totalCollected = 0;
  let totalOutstanding = 0;
  let pendingCount = 0;
  let partiallyPaidCount = 0;
  let paidCount = 0;

  for (const inv of invoices) {
    totalBilled += Number(inv.total_amount ?? 0);
    totalCollected += Number(inv.amount_paid ?? 0);
    totalOutstanding += Number(inv.balance_due ?? 0);
    if (inv.payment_status === "pending") pendingCount += 1;
    else if (inv.payment_status === "partially_paid") partiallyPaidCount += 1;
    else if (inv.payment_status === "paid") paidCount += 1;
  }

  const round2 = (v: number) => Math.round((v + Number.EPSILON) * 100) / 100;

  return {
    totalBilled: round2(totalBilled),
    totalCollected: round2(totalCollected),
    totalOutstanding: round2(totalOutstanding),
    pendingCount,
    partiallyPaidCount,
    paidCount,
    totalInvoices: invoices.length,
  };
}

export async function recordInvoicePayment(
  invoice: BillingInvoice,
  paymentAmount: number,
  method: PaymentMethod
): Promise<BillingInvoice> {
  const round2 = (v: number) => Math.round((v + Number.EPSILON) * 100) / 100;
  const amount = round2(paymentAmount);
  if (amount <= 0) throw new Error("Payment amount must be greater than zero.");
  if (amount > Number(invoice.balance_due)) {
    throw new Error("Payment amount cannot exceed the outstanding balance.");
  }

  const newPaid = round2(Number(invoice.amount_paid) + amount);
  const newBalance = round2(Number(invoice.total_amount) - newPaid);
  const newStatus: PaymentStatus = newBalance === 0 ? "paid" : "partially_paid";

  const { data, error } = await supabase
    .from("billing_invoices")
    .update({
      amount_paid: newPaid,
      balance_due: newBalance,
      payment_status: newStatus,
      payment_method: method,
    })
    .eq("id", invoice.id)
    .select(INVOICE_SELECT)
    .single();

  if (error) {
    throw new Error(extractErrorMessage(error, "Failed to record payment."));
  }
  return data as BillingInvoice;
}
