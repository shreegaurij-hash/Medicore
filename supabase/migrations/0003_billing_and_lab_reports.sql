-- MediCore Hospital Management System
-- Migration 0003: Billing Invoices & Laboratory Reports (Demo / Synthetic Data Ready)
-- Preserves all existing tables, IDs, relationships, and auth policies.

-- ============================================================================
-- ENUM TYPES
-- ============================================================================
DO $$ BEGIN
  CREATE TYPE payment_status AS ENUM ('paid', 'partially_paid', 'pending');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE payment_method AS ENUM ('upi', 'cash', 'card', 'net_banking');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE lab_report_status AS ENUM ('completed', 'processing', 'pending');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- ============================================================================
-- SEQUENCES FOR HUMAN-READABLE NUMBERS
-- ============================================================================
CREATE SEQUENCE IF NOT EXISTS invoice_number_seq START 2001;
CREATE SEQUENCE IF NOT EXISTS lab_report_number_seq START 5001;

-- ============================================================================
-- 11. BILLING INVOICES
-- ============================================================================
CREATE TABLE IF NOT EXISTS billing_invoices (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  invoice_number TEXT NOT NULL UNIQUE DEFAULT ('INV-' || TO_CHAR(CURRENT_DATE, 'YYYY') || '-' || LPAD(nextval('invoice_number_seq')::TEXT, 4, '0')),
  patient_id UUID NOT NULL REFERENCES patients(id) ON DELETE RESTRICT,
  doctor_id UUID REFERENCES doctors(id) ON DELETE SET NULL,
  appointment_id UUID REFERENCES appointments(id) ON DELETE SET NULL,
  invoice_date DATE NOT NULL DEFAULT CURRENT_DATE,
  consultation_charges NUMERIC(12, 2) NOT NULL DEFAULT 0.00 CHECK (consultation_charges >= 0),
  lab_charges NUMERIC(12, 2) NOT NULL DEFAULT 0.00 CHECK (lab_charges >= 0),
  medication_charges NUMERIC(12, 2) NOT NULL DEFAULT 0.00 CHECK (medication_charges >= 0),
  other_charges NUMERIC(12, 2) NOT NULL DEFAULT 0.00 CHECK (other_charges >= 0),
  subtotal NUMERIC(12, 2) NOT NULL DEFAULT 0.00 CHECK (subtotal >= 0),
  discount_amount NUMERIC(12, 2) NOT NULL DEFAULT 0.00 CHECK (discount_amount >= 0),
  gst_amount NUMERIC(12, 2) NOT NULL DEFAULT 0.00 CHECK (gst_amount >= 0),
  total_amount NUMERIC(12, 2) NOT NULL DEFAULT 0.00 CHECK (total_amount >= 0),
  amount_paid NUMERIC(12, 2) NOT NULL DEFAULT 0.00 CHECK (amount_paid >= 0),
  balance_due NUMERIC(12, 2) NOT NULL DEFAULT 0.00 CHECK (balance_due >= 0),
  payment_status payment_status NOT NULL DEFAULT 'pending',
  payment_method payment_method,
  line_items JSONB NOT NULL DEFAULT '[]'::JSONB,
  gst_notes TEXT,
  notes TEXT,
  is_demo BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT chk_billing_subtotal CHECK (
    ROUND(subtotal, 2) = ROUND(consultation_charges + lab_charges + medication_charges + other_charges, 2)
  ),
  CONSTRAINT chk_billing_discount_lte_subtotal CHECK (discount_amount <= subtotal),
  CONSTRAINT chk_billing_total CHECK (
    ROUND(total_amount, 2) = ROUND(subtotal - discount_amount + gst_amount, 2)
  ),
  CONSTRAINT chk_billing_paid_lte_total CHECK (amount_paid <= total_amount),
  CONSTRAINT chk_billing_balance CHECK (
    ROUND(balance_due, 2) = ROUND(total_amount - amount_paid, 2)
  ),
  CONSTRAINT chk_billing_status_math CHECK (
    (payment_status = 'paid' AND balance_due = 0)
    OR (payment_status = 'pending' AND amount_paid = 0 AND total_amount > 0)
    OR (payment_status = 'partially_paid' AND amount_paid > 0 AND balance_due > 0)
  )
);

CREATE INDEX IF NOT EXISTS idx_billing_invoices_patient ON billing_invoices (patient_id, invoice_date DESC);
CREATE INDEX IF NOT EXISTS idx_billing_invoices_doctor ON billing_invoices (doctor_id);
CREATE INDEX IF NOT EXISTS idx_billing_invoices_status ON billing_invoices (payment_status);
CREATE INDEX IF NOT EXISTS idx_billing_invoices_date ON billing_invoices (invoice_date DESC);

DROP TRIGGER IF EXISTS trg_billing_invoices_updated_at ON billing_invoices;
CREATE TRIGGER trg_billing_invoices_updated_at
  BEFORE UPDATE ON billing_invoices
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();

-- ============================================================================
-- 12. LABORATORY REPORTS
-- ============================================================================
CREATE TABLE IF NOT EXISTS lab_reports (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  report_number TEXT NOT NULL UNIQUE DEFAULT ('LAB-' || TO_CHAR(CURRENT_DATE, 'YYYY') || '-' || LPAD(nextval('lab_report_number_seq')::TEXT, 4, '0')),
  patient_id UUID NOT NULL REFERENCES patients(id) ON DELETE RESTRICT,
  referring_doctor_id UUID REFERENCES doctors(id) ON DELETE SET NULL,
  test_name TEXT NOT NULL CHECK (char_length(trim(test_name)) >= 2),
  test_category TEXT NOT NULL DEFAULT 'Pathology',
  test_date DATE NOT NULL DEFAULT CURRENT_DATE,
  laboratory_name TEXT NOT NULL DEFAULT 'MediCore Diagnostics Lab (Demo)',
  status lab_report_status NOT NULL DEFAULT 'pending',
  parameters JSONB NOT NULL DEFAULT '[]'::JSONB,
  notes TEXT,
  is_demo BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_lab_reports_patient ON lab_reports (patient_id, test_date DESC);
CREATE INDEX IF NOT EXISTS idx_lab_reports_doctor ON lab_reports (referring_doctor_id);
CREATE INDEX IF NOT EXISTS idx_lab_reports_status ON lab_reports (status);
CREATE INDEX IF NOT EXISTS idx_lab_reports_test_date ON lab_reports (test_date DESC);
CREATE INDEX IF NOT EXISTS idx_lab_reports_test_name ON lab_reports (test_name);

DROP TRIGGER IF EXISTS trg_lab_reports_updated_at ON lab_reports;
CREATE TRIGGER trg_lab_reports_updated_at
  BEFORE UPDATE ON lab_reports
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();

-- ============================================================================
-- ROW LEVEL SECURITY (matches migration 0002 helper functions)
-- ============================================================================
ALTER TABLE billing_invoices ENABLE ROW LEVEL SECURITY;
ALTER TABLE lab_reports ENABLE ROW LEVEL SECURITY;

-- Billing Invoices RLS
DROP POLICY IF EXISTS "billing_invoices_select" ON billing_invoices;
CREATE POLICY "billing_invoices_select" ON billing_invoices
  FOR SELECT TO authenticated
  USING (is_staff() OR patient_id = my_patient_id());

DROP POLICY IF EXISTS "billing_invoices_insert" ON billing_invoices;
CREATE POLICY "billing_invoices_insert" ON billing_invoices
  FOR INSERT TO authenticated
  WITH CHECK (get_my_role() IN ('admin', 'receptionist'));

DROP POLICY IF EXISTS "billing_invoices_update" ON billing_invoices;
CREATE POLICY "billing_invoices_update" ON billing_invoices
  FOR UPDATE TO authenticated
  USING (get_my_role() IN ('admin', 'receptionist'))
  WITH CHECK (get_my_role() IN ('admin', 'receptionist'));

DROP POLICY IF EXISTS "billing_invoices_delete_admin" ON billing_invoices;
CREATE POLICY "billing_invoices_delete_admin" ON billing_invoices
  FOR DELETE TO authenticated
  USING (is_admin());

-- Lab Reports RLS
DROP POLICY IF EXISTS "lab_reports_select" ON lab_reports;
CREATE POLICY "lab_reports_select" ON lab_reports
  FOR SELECT TO authenticated
  USING (
    get_my_role() IN ('admin', 'doctor', 'nurse', 'receptionist')
    OR patient_id = my_patient_id()
  );

DROP POLICY IF EXISTS "lab_reports_insert" ON lab_reports;
CREATE POLICY "lab_reports_insert" ON lab_reports
  FOR INSERT TO authenticated
  WITH CHECK (get_my_role() IN ('admin', 'doctor', 'nurse'));

DROP POLICY IF EXISTS "lab_reports_update" ON lab_reports;
CREATE POLICY "lab_reports_update" ON lab_reports
  FOR UPDATE TO authenticated
  USING (get_my_role() IN ('admin', 'doctor', 'nurse'))
  WITH CHECK (get_my_role() IN ('admin', 'doctor', 'nurse'));

DROP POLICY IF EXISTS "lab_reports_delete_admin" ON lab_reports;
CREATE POLICY "lab_reports_delete_admin" ON lab_reports
  FOR DELETE TO authenticated
  USING (is_admin());
