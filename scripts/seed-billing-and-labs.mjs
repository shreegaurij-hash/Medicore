/**
 * Deterministic generator & optional live seeder for MediCore demo
 * BILLING INVOICES and LABORATORY REPORTS across all 20 existing demo patients.
 *
 * Strictly synthetic / demo data for hackathon presentation only.
 * Leaves all existing patients, doctors, appointments, and user-created rows untouched.
 *
 * Usage:
 *   node scripts/seed-billing-and-labs.mjs            -> validates & writes supabase/seed_billing_and_labs.sql
 *   node scripts/seed-billing-and-labs.mjs --apply    -> also upserts into live Supabase (needs SUPABASE_URL + SUPABASE_SERVICE_ROLE_KEY)
 */

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");

const patId = (n) => `20000000-0000-0000-0000-${String(n).padStart(12, "0")}`;
const docId = (n) => `10000000-0000-0000-0000-${String(n).padStart(12, "0")}`;
const apptId = (n) => `40000000-0000-0000-0000-${String(n).padStart(12, "0")}`;
const invId = (n) => `91000000-0000-0000-0000-${String(n).padStart(12, "0")}`;
const labId = (n) => `92000000-0000-0000-0000-${String(n).padStart(12, "0")}`;

const round2 = (v) => Math.round((Number(v) + Number.EPSILON) * 100) / 100;

function daysAgo(days) {
  const d = new Date("2026-12-28T00:00:00Z");
  d.setUTCDate(d.getUTCDate() - days);
  return d.toISOString().slice(0, 10);
}

// Doctors mapping (matches live Supabase IDs)
// 1: Dr. Priya Rao (Cardiology)
// 2: Dr. Arjun Nair (Neurology)
// 3: Dr. Kavitha Reddy (Pediatrics)
// 4: Dr. Vikram Shetty (Orthopedics)
// 5: Dr. Meera Iyer (Internal Medicine)
// 6: Dr. Anil Kulkarni (Emergency)
// 7: Dr. Neha Deshmukh (Pulmonology)
// 8: Dr. Rajesh Menon (Dermatology)

// ============================================================================
// BUILD LAB PARAMETER TEMPLATES (flags computed strictly vs reference range)
// ============================================================================
function flagParam(name, numValue, unit, min, max, customRange) {
  const flag = numValue < min ? "Low" : numValue > max ? "High" : "Normal";
  return {
    name,
    value: String(numValue),
    unit,
    reference_range: customRange ?? `${min} - ${max}`,
    flag,
  };
}

function buildPanel(testName, profile = {}) {
  switch (testName) {
    case "Complete Blood Count (CBC)": {
      const isAnemic = profile.anemic;
      const isFemale = profile.female;
      const hbMin = isFemale ? 12.0 : 13.5;
      const hbMax = isFemale ? 15.5 : 17.5;
      return {
        category: "Hematology",
        params: [
          flagParam("Hemoglobin (Hb)", isAnemic ? 10.6 : isFemale ? 13.2 : 14.8, "g/dL", hbMin, hbMax),
          flagParam("RBC Count", isAnemic ? 3.9 : isFemale ? 4.4 : 4.9, "million/µL", isFemale ? 4.1 : 4.5, isFemale ? 5.1 : 5.9),
          flagParam("WBC Count", profile.highWbc ? 11.4 : 7.2, "×10³/µL", 4.0, 11.0),
          flagParam("Platelet Count", 265, "×10³/µL", 150, 450),
          flagParam("MCV", isAnemic ? 76.5 : 88.2, "fL", 80.0, 100.0),
          flagParam("Hematocrit (PCV)", isAnemic ? 33.4 : isFemale ? 39.8 : 44.1, "%", isFemale ? 36.0 : 41.0, isFemale ? 46.0 : 50.0),
        ],
      };
    }
    case "Fasting Blood Sugar (FBS)":
      return {
        category: "Biochemistry",
        params: [
          flagParam("Fasting Plasma Glucose", profile.diabetic ? 148 : profile.borderlineSugar ? 108 : 88, "mg/dL", 70, 99),
        ],
      };
    case "HbA1c (Glycated Hemoglobin)":
      return {
        category: "Biochemistry",
        params: [
          flagParam("HbA1c", profile.diabetic ? 7.2 : profile.borderlineSugar ? 6.0 : 5.3, "%", 4.0, 5.6),
          flagParam("Estimated Avg. Glucose (eAG)", profile.diabetic ? 160 : profile.borderlineSugar ? 126 : 105, "mg/dL", 68, 114),
        ],
      };
    case "Lipid Profile":
      return {
        category: "Biochemistry",
        params: [
          flagParam("Total Cholesterol", profile.highLipids ? 232 : 178, "mg/dL", 120, 200, "< 200"),
          flagParam("LDL Cholesterol", profile.highLipids ? 152 : 92, "mg/dL", 0, 100, "< 100"),
          flagParam("HDL Cholesterol", profile.lowHdl ? 37 : 52, "mg/dL", 40, 80, "> 40"),
          flagParam("Triglycerides", profile.highLipids ? 186 : 118, "mg/dL", 50, 150, "< 150"),
          flagParam("VLDL Cholesterol", profile.highLipids ? 37.2 : 23.6, "mg/dL", 5, 30),
        ],
      };
    case "Liver Function Test (LFT)":
      return {
        category: "Biochemistry",
        params: [
          flagParam("Total Bilirubin", 0.8, "mg/dL", 0.2, 1.2),
          flagParam("Direct Bilirubin", 0.2, "mg/dL", 0.0, 0.3),
          flagParam("SGOT (AST)", profile.mildAlt ? 44 : 26, "U/L", 10, 40),
          flagParam("SGPT (ALT)", profile.mildAlt ? 54 : 29, "U/L", 7, 45),
          flagParam("Alkaline Phosphatase (ALP)", 78, "U/L", 44, 147),
          flagParam("Total Protein", 7.1, "g/dL", 6.0, 8.3),
          flagParam("Albumin", 4.2, "g/dL", 3.5, 5.0),
        ],
      };
    case "Kidney Function Test (KFT)":
      return {
        category: "Biochemistry",
        params: [
          flagParam("Serum Creatinine", profile.mildCreat ? 1.38 : 0.92, "mg/dL", 0.6, 1.2),
          flagParam("Blood Urea", profile.mildCreat ? 44 : 26, "mg/dL", 15, 40),
          flagParam("Uric Acid", 5.4, "mg/dL", 3.4, 7.0),
          flagParam("Sodium (Na+)", 139, "mEq/L", 136, 145),
          flagParam("Potassium (K+)", 4.3, "mEq/L", 3.5, 5.1),
          flagParam("eGFR", profile.mildCreat ? 58 : 96, "mL/min/1.73m²", 60, 140, "> 60"),
        ],
      };
    case "Thyroid Profile (TSH, T3, T4)":
      return {
        category: "Endocrinology",
        params: [
          flagParam("TSH", profile.hypothyroid ? 6.4 : 2.3, "µIU/mL", 0.4, 4.5),
          flagParam("Total T3", 118, "ng/dL", 80, 200),
          flagParam("Total T4", profile.hypothyroid ? 4.8 : 7.9, "µg/dL", 5.0, 12.0),
        ],
      };
    case "Urine Routine Examination":
      return {
        category: "Clinical Pathology",
        params: [
          { name: "Color", value: "Pale Yellow", unit: "-", reference_range: "Pale Yellow", flag: "Normal" },
          { name: "Appearance", value: "Clear", unit: "-", reference_range: "Clear", flag: "Normal" },
          flagParam("pH", 6.2, "-", 5.0, 8.0),
          flagParam("Specific Gravity", 1.016, "-", 1.005, 1.03),
          { name: "Protein", value: profile.traceProtein ? "Trace" : "Negative", unit: "-", reference_range: "Negative", flag: profile.traceProtein ? "High" : "Normal" },
          { name: "Glucose", value: profile.diabetic ? "1+" : "Negative", unit: "-", reference_range: "Negative", flag: profile.diabetic ? "High" : "Normal" },
          { name: "Ketones", value: "Negative", unit: "-", reference_range: "Negative", flag: "Normal" },
        ],
      };
    case "Vitamin D (25-OH)":
      return {
        category: "Immunology",
        params: [
          flagParam("25-Hydroxy Vitamin D", profile.lowVitD ? 18.4 : 36.2, "ng/mL", 30.0, 100.0),
        ],
      };
    case "Vitamin B12":
      return {
        category: "Immunology",
        params: [
          flagParam("Vitamin B12 (Cobalamin)", profile.lowB12 ? 172 : 415, "pg/mL", 200, 900),
        ],
      };
    default:
      throw new Error(`Unknown lab panel: ${testName}`);
  }
}

// ============================================================================
// 26 REALISTIC BILLING INVOICES (All 20 demo patients covered!)
// Indian GST norm used cleanly:
//   - Doctor Consultation & Diagnostic Lab Tests: 0% GST (healthcare exempt)
//   - Pharmacy Medications: 12% GST
//   - Taxable Ancillary / Equipment Supplies: 18% GST (where applicable)
// ============================================================================
const INVOICE_SPECS = [
  // pat, doc, appt, daysAgo, items: [category, desc, amount, gstRate], discount, paidRatioOrExact, status, method, notes
  { p: 1, d: 1, a: 1, ago: 21, consult: 1200, lab: 1850, med: 650, other: 500, discount: 150, otherGst: 0, status: "paid", method: "upi", note: "Hypertension follow-up, ECG & routine blood panel." },
  { p: 2, d: 5, a: 2, ago: 14, consult: 900, lab: 1400, med: 1100, other: 0, discount: 100, otherGst: 0, status: "paid", method: "card", note: "Diabetes HbA1c review & quarterly pharmacy refill." },
  { p: 3, d: 7, a: 6, ago: 10, consult: 1100, lab: 1200, med: 850, other: 300, discount: 0, otherGst: 0, status: "partially_paid", method: "upi", paid: 2000, note: "Asthma spirometry & inhaler prescription." },
  { p: 4, d: 1, a: 11, ago: 1, consult: 1500, lab: 2600, med: 1450, other: 4500, discount: 300, otherGst: 0, status: "partially_paid", method: "net_banking", paid: 5000, note: "Cardiology telemetry observation & monitoring." },
  { p: 5, d: 3, a: 3, ago: 7, consult: 700, lab: 950, med: 350, other: 0, discount: 0, otherGst: 0, status: "paid", method: "upi", note: "Pediatric wellness visit & CBC check." },
  { p: 6, d: 4, a: 14, ago: 18, consult: 1200, lab: 800, med: 480, other: 0, discount: 0, otherGst: 0, status: "paid", method: "cash", note: "Orthopedic back pain evaluation." },
  { p: 7, d: 5, a: 7, ago: 5, consult: 900, lab: 1750, med: 620, other: 0, discount: 100, otherGst: 0, status: "pending", method: null, note: "Thyroid profile & Vitamin D panel pending payment." },
  { p: 8, d: 4, a: null, ago: 14, consult: 1400, lab: 1100, med: 950, other: 2800, discount: 250, otherGst: 18, status: "paid", method: "net_banking", note: "Post-discharge orthopedic care & support brace." },
  { p: 9, d: 2, a: 4, ago: 9, consult: 1300, lab: 1500, med: 780, other: 0, discount: 0, otherGst: 0, status: "paid", method: "card", note: "Migraine neurology consultation & lab workup." },
  { p: 10, d: 7, a: 12, ago: 2, consult: 1400, lab: 2400, med: 1650, other: 6200, discount: 500, otherGst: 0, status: "partially_paid", method: "card", paid: 6000, note: "COPD exacerbation inpatient care & nebulization." },
  { p: 11, d: 5, a: 13, ago: 3, consult: 850, lab: 1650, med: 540, other: 0, discount: 0, otherGst: 0, status: "paid", method: "upi", note: "Anemia workup (CBC, B12) & iron supplements." },
  { p: 12, d: 1, a: null, ago: 32, consult: 1250, lab: 2200, med: 1300, other: 400, discount: 200, otherGst: 0, status: "paid", method: "net_banking", note: "Cardiac lipid follow-up & statin prescription." },
  { p: 13, d: 8, a: 8, ago: 12, consult: 950, lab: 850, med: 720, other: 0, discount: 0, otherGst: 0, status: "pending", method: null, note: "Dermatology consultation & allergy panel." },
  { p: 14, d: 4, a: 5, ago: 4, consult: 1300, lab: 900, med: 450, other: 1200, discount: 100, otherGst: 18, status: "partially_paid", method: "upi", paid: 2000, note: "Knee ACL follow-up & physiotherapy session." },
  { p: 15, d: 4, a: null, ago: 3, consult: 1400, lab: 1950, med: 1250, other: 3800, discount: 300, otherGst: 0, status: "pending", method: null, note: "Orthopedic ward stay & post-op labs." },
  { p: 16, d: 3, a: 9, ago: 6, consult: 700, lab: 750, med: 280, other: 0, discount: 0, otherGst: 0, status: "paid", method: "cash", note: "Pediatric sports clearance & baseline CBC." },
  { p: 17, d: 6, a: 15, ago: 8, consult: 1000, lab: 900, med: 420, other: 600, discount: 0, otherGst: 18, status: "paid", method: "upi", note: "Emergency ankle sprain dressing & crepe wrap." },
  { p: 18, d: 1, a: 10, ago: 4, consult: 1200, lab: 1600, med: 980, other: 0, discount: 100, otherGst: 0, status: "partially_paid", method: "card", paid: 1800, note: "Lipid profile & cholesterol management." },
  { p: 19, d: 5, a: null, ago: 10, consult: 900, lab: 1300, med: 640, other: 2100, discount: 150, otherGst: 0, status: "paid", method: "upi", note: "Viral gastroenteritis observation & rehydration." },
  { p: 20, d: 6, a: null, ago: 1, consult: 1200, lab: 2100, med: 760, other: 3200, discount: 200, otherGst: 0, status: "pending", method: null, note: "Overnight respiratory observation & diagnostic labs." },
  // Second invoices for 6 recurring / inpatient demo patients
  { p: 1, d: 1, a: null, ago: 58, consult: 1200, lab: 1100, med: 520, other: 0, discount: 0, otherGst: 0, status: "paid", method: "card", note: "Initial hypertension evaluation & baseline labs." },
  { p: 2, d: 5, a: null, ago: 72, consult: 900, lab: 1600, med: 950, other: 0, discount: 100, otherGst: 0, status: "paid", method: "upi", note: "Prior diabetes screening & kidney function panel." },
  { p: 4, d: 1, a: null, ago: 45, consult: 1500, lab: 1450, med: 900, other: 500, discount: 0, otherGst: 0, status: "pending", method: null, note: "Prior arrhythmia ECG follow-up invoice." },
  { p: 10, d: 7, a: null, ago: 39, consult: 1200, lab: 1350, med: 1120, other: 0, discount: 150, otherGst: 0, status: "partially_paid", method: "cash", paid: 2000, note: "Pulmonology checkup & Vitamin D screening." },
  { p: 12, d: 1, a: null, ago: 64, consult: 1250, lab: 1800, med: 1080, other: 0, discount: 0, otherGst: 0, status: "partially_paid", method: "net_banking", paid: 2500, note: "Cardiac stress review & routine blood tests." },
  { p: 15, d: 5, a: null, ago: 29, consult: 850, lab: 1500, med: 640, other: 0, discount: 0, otherGst: 0, status: "pending", method: null, note: "Pre-op baseline metabolic & thyroid workup." },
];

const invoices = INVOICE_SPECS.map((s, idx) => {
  const num = idx + 1;
  const lineItems = [];
  if (s.consult > 0) {
    lineItems.push({ category: "Consultation", description: "Specialist Doctor Consultation (Healthcare Exempt)", amount: s.consult, gst_rate: 0, gst_amount: 0 });
  }
  if (s.lab > 0) {
    lineItems.push({ category: "Laboratory", description: "Diagnostic Laboratory Panel (Healthcare Exempt)", amount: s.lab, gst_rate: 0, gst_amount: 0 });
  }
  if (s.med > 0) {
    const medGst = round2(s.med * 0.12);
    lineItems.push({ category: "Medication", description: "Prescribed Pharmacy Medications", amount: s.med, gst_rate: 12, gst_amount: medGst });
  }
  if (s.other > 0) {
    const othGst = round2(s.other * (s.otherGst / 100));
    lineItems.push({
      category: "Other",
      description: s.otherGst > 0 ? "Medical Support Supplies / Equipment" : "Ward Nursing / Observation / Procedure Fee",
      amount: s.other,
      gst_rate: s.otherGst,
      gst_amount: othGst,
    });
  }

  const subtotal = round2(s.consult + s.lab + s.med + s.other);
  const discount = round2(s.discount);
  const gstAmount = round2(lineItems.reduce((acc, li) => acc + li.gst_amount, 0));
  const totalAmount = round2(subtotal - discount + gstAmount);

  let amountPaid = 0;
  if (s.status === "paid") amountPaid = totalAmount;
  else if (s.status === "partially_paid") amountPaid = round2(s.paid);
  else amountPaid = 0;

  const balanceDue = round2(totalAmount - amountPaid);

  // Strict invariants matching Postgres CHECK constraints
  if (discount > subtotal) throw new Error(`Discount > subtotal on inv ${num}`);
  if (amountPaid < 0 || amountPaid > totalAmount) throw new Error(`Invalid paid amount on inv ${num}`);
  if (s.status === "paid" && balanceDue !== 0) throw new Error(`Paid balance mismatch on inv ${num}`);
  if (s.status === "pending" && amountPaid !== 0) throw new Error(`Pending paid mismatch on inv ${num}`);
  if (s.status === "partially_paid" && !(amountPaid > 0 && balanceDue > 0)) throw new Error(`Partial mismatch on inv ${num}`);

  return {
    id: invId(num),
    invoice_number: `INV-2026-${2000 + num}`,
    patient_id: patId(s.p),
    doctor_id: docId(s.d),
    appointment_id: s.a ? apptId(s.a) : null,
    invoice_date: daysAgo(s.ago),
    consultation_charges: round2(s.consult),
    lab_charges: round2(s.lab),
    medication_charges: round2(s.med),
    other_charges: round2(s.other),
    subtotal,
    discount_amount: discount,
    gst_amount: gstAmount,
    total_amount: totalAmount,
    amount_paid: amountPaid,
    balance_due: balanceDue,
    payment_status: s.status,
    payment_method: s.method,
    line_items: lineItems,
    gst_notes: "0% GST on clinical consultation & diagnostic labs (exempt); 12% GST on pharmacy medications; 18% GST on taxable medical supplies.",
    notes: `${s.note} [DEMO / SYNTHETIC DATA]`,
    is_demo: true,
  };
});

// ============================================================================
// 54 REALISTIC LAB REPORTS (2–4 per demo patient across all 20 demo patients!)
// ============================================================================
const PATIENT_LAB_PLAN = [
  { p: 1, d: 1, profile: { female: true }, tests: [["Complete Blood Count (CBC)", 21, "completed"], ["Lipid Profile", 21, "completed"], ["Kidney Function Test (KFT)", 5, "completed"]] },
  { p: 2, d: 5, profile: { diabetic: true, highLipids: true }, tests: [["Fasting Blood Sugar (FBS)", 14, "completed"], ["HbA1c (Glycated Hemoglobin)", 14, "completed"], ["Lipid Profile", 14, "completed"], ["Urine Routine Examination", 3, "completed"]] },
  { p: 3, d: 7, profile: { female: true, lowVitD: true }, tests: [["Complete Blood Count (CBC)", 10, "completed"], ["Vitamin D (25-OH)", 10, "completed"], ["Vitamin B12", 1, "processing"]] },
  { p: 4, d: 1, profile: { highLipids: true, mildCreat: true }, tests: [["Complete Blood Count (CBC)", 1, "completed"], ["Lipid Profile", 1, "completed"], ["Kidney Function Test (KFT)", 1, "completed"], ["Liver Function Test (LFT)", 0, "processing"]] },
  { p: 5, d: 3, profile: { female: true }, tests: [["Complete Blood Count (CBC)", 7, "completed"], ["Urine Routine Examination", 7, "completed"]] },
  { p: 6, d: 4, profile: { lowVitD: true }, tests: [["Vitamin D (25-OH)", 18, "completed"], ["Complete Blood Count (CBC)", 18, "completed"]] },
  { p: 7, d: 5, profile: { female: true, hypothyroid: true, lowVitD: true }, tests: [["Thyroid Profile (TSH, T3, T4)", 5, "completed"], ["Vitamin D (25-OH)", 5, "completed"], ["Fasting Blood Sugar (FBS)", 2, "pending"]] },
  { p: 8, d: 4, profile: {}, tests: [["Complete Blood Count (CBC)", 15, "completed"], ["Kidney Function Test (KFT)", 15, "completed"]] },
  { p: 9, d: 2, profile: { female: true, lowB12: true }, tests: [["Vitamin B12", 9, "completed"], ["Thyroid Profile (TSH, T3, T4)", 9, "completed"], ["Complete Blood Count (CBC)", 9, "completed"]] },
  { p: 10, d: 7, profile: { highWbc: true, borderlineSugar: true }, tests: [["Complete Blood Count (CBC)", 2, "completed"], ["Fasting Blood Sugar (FBS)", 2, "completed"], ["Kidney Function Test (KFT)", 1, "processing"]] },
  { p: 11, d: 5, profile: { female: true, anemic: true, lowB12: true }, tests: [["Complete Blood Count (CBC)", 3, "completed"], ["Vitamin B12", 3, "completed"], ["Thyroid Profile (TSH, T3, T4)", 3, "completed"]] },
  { p: 12, d: 1, profile: { highLipids: true, lowHdl: true, borderlineSugar: true }, tests: [["Lipid Profile", 32, "completed"], ["HbA1c (Glycated Hemoglobin)", 32, "completed"], ["Liver Function Test (LFT)", 32, "completed"]] },
  { p: 13, d: 8, profile: { female: true, lowVitD: true }, tests: [["Complete Blood Count (CBC)", 12, "completed"], ["Vitamin D (25-OH)", 1, "pending"]] },
  { p: 14, d: 4, profile: { mildAlt: true }, tests: [["Complete Blood Count (CBC)", 4, "completed"], ["Liver Function Test (LFT)", 4, "completed"]] },
  { p: 15, d: 4, profile: { female: true, lowVitD: true }, tests: [["Complete Blood Count (CBC)", 3, "completed"], ["Liver Function Test (LFT)", 3, "completed"], ["Kidney Function Test (KFT)", 0, "processing"]] },
  { p: 16, d: 3, profile: {}, tests: [["Complete Blood Count (CBC)", 6, "completed"], ["Urine Routine Examination", 6, "completed"]] },
  { p: 17, d: 6, profile: { female: true }, tests: [["Complete Blood Count (CBC)", 8, "completed"], ["Urine Routine Examination", 0, "pending"]] },
  { p: 18, d: 1, profile: { highLipids: true, borderlineSugar: true }, tests: [["Lipid Profile", 4, "completed"], ["Fasting Blood Sugar (FBS)", 4, "completed"], ["HbA1c (Glycated Hemoglobin)", 1, "processing"]] },
  { p: 19, d: 5, profile: { female: true, traceProtein: true }, tests: [["Urine Routine Examination", 10, "completed"], ["Kidney Function Test (KFT)", 10, "completed"]] },
  { p: 20, d: 6, profile: { borderlineSugar: true, mildAlt: true }, tests: [["Complete Blood Count (CBC)", 1, "completed"], ["Liver Function Test (LFT)", 1, "processing"], ["Thyroid Profile (TSH, T3, T4)", 0, "pending"]] },
];

const labReports = [];
let labSeq = 0;
for (const entry of PATIENT_LAB_PLAN) {
  for (const [testName, ago, status] of entry.tests) {
    labSeq += 1;
    const panel = buildPanel(testName, entry.profile);
    const hasAbnormal =
      status === "completed" && panel.params.some((param) => param.flag !== "Normal");
    const parameters =
      status === "completed"
        ? panel.params
        : panel.params.map((p) => ({
            ...p,
            value: status === "processing" ? "Processing" : "Pending",
            flag: "Normal",
          }));

    const noteText =
      status === "completed"
        ? hasAbnormal
          ? "Mildly out-of-range marker(s) flagged for physician review. DEMO / SYNTHETIC DATA — not for real clinical decisions."
          : "All measured parameters within reference range. DEMO / SYNTHETIC DATA — not for real clinical decisions."
        : status === "processing"
        ? "Sample received and currently under analyzer processing. DEMO / SYNTHETIC DATA."
        : "Order registered; awaiting sample collection / final report generation. DEMO / SYNTHETIC DATA.";

    labReports.push({
      id: labId(labSeq),
      report_number: `LAB-2026-${5000 + labSeq}`,
      patient_id: patId(entry.p),
      referring_doctor_id: docId(entry.d),
      test_name: testName,
      test_category: panel.category,
      test_date: daysAgo(ago),
      laboratory_name: "MediCore Diagnostics Lab (Demo)",
      status,
      parameters,
      notes: noteText,
      is_demo: true,
    });
  }
}

// ============================================================================
// GENERATE IDEMPOTENT SQL FILE (supabase/seed_billing_and_labs.sql)
// ============================================================================
const sqlStr = (v) => (v === null || v === undefined ? "NULL" : `'${String(v).replace(/'/g, "''")}'`);

let sql = `-- MediCore Hospital Management System
-- Demo Seed Data: Billing Invoices (${invoices.length}) & Laboratory Reports (${labReports.length})
-- Strictly DEMO / SYNTHETIC DATA for hackathon presentation only.
-- Idempotent: safe to run repeatedly (ON CONFLICT (id) DO NOTHING).
-- Prerequisite: run supabase/migrations/0003_billing_and_lab_reports.sql first.

INSERT INTO billing_invoices (
  id, invoice_number, patient_id, doctor_id, appointment_id, invoice_date,
  consultation_charges, lab_charges, medication_charges, other_charges,
  subtotal, discount_amount, gst_amount, total_amount, amount_paid, balance_due,
  payment_status, payment_method, line_items, gst_notes, notes, is_demo
) VALUES
`;

sql +=
  invoices
    .map(
      (i) =>
        `  (${sqlStr(i.id)}, ${sqlStr(i.invoice_number)}, ${sqlStr(i.patient_id)}, ${sqlStr(i.doctor_id)}, ${sqlStr(i.appointment_id)}, ${sqlStr(i.invoice_date)}, ${i.consultation_charges.toFixed(2)}, ${i.lab_charges.toFixed(2)}, ${i.medication_charges.toFixed(2)}, ${i.other_charges.toFixed(2)}, ${i.subtotal.toFixed(2)}, ${i.discount_amount.toFixed(2)}, ${i.gst_amount.toFixed(2)}, ${i.total_amount.toFixed(2)}, ${i.amount_paid.toFixed(2)}, ${i.balance_due.toFixed(2)}, ${sqlStr(i.payment_status)}, ${sqlStr(i.payment_method)}, ${sqlStr(JSON.stringify(i.line_items))}::JSONB, ${sqlStr(i.gst_notes)}, ${sqlStr(i.notes)}, TRUE)`
    )
    .join(",\n") + "\nON CONFLICT (id) DO NOTHING;\n\n";

sql += `INSERT INTO lab_reports (
  id, report_number, patient_id, referring_doctor_id, test_name, test_category,
  test_date, laboratory_name, status, parameters, notes, is_demo
) VALUES
`;

sql +=
  labReports
    .map(
      (r) =>
        `  (${sqlStr(r.id)}, ${sqlStr(r.report_number)}, ${sqlStr(r.patient_id)}, ${sqlStr(r.referring_doctor_id)}, ${sqlStr(r.test_name)}, ${sqlStr(r.test_category)}, ${sqlStr(r.test_date)}, ${sqlStr(r.laboratory_name)}, ${sqlStr(r.status)}, ${sqlStr(JSON.stringify(r.parameters))}::JSONB, ${sqlStr(r.notes)}, TRUE)`
    )
    .join(",\n") + "\nON CONFLICT (id) DO NOTHING;\n\n";

sql += `-- Advance sequences past seeded numbers
SELECT setval('invoice_number_seq', GREATEST(${2000 + invoices.length + 1}, (SELECT COALESCE(max(substring(invoice_number from '([0-9]+)$')::int), 2000) + 1 FROM billing_invoices)));
SELECT setval('lab_report_number_seq', GREATEST(${5000 + labReports.length + 1}, (SELECT COALESCE(max(substring(report_number from '([0-9]+)$')::int), 5000) + 1 FROM lab_reports)));
`;

const sqlOutPath = path.join(ROOT, "supabase", "seed_billing_and_labs.sql");
fs.writeFileSync(sqlOutPath, sql, "utf8");

// Print summary stats
const totalBilled = round2(invoices.reduce((a, i) => a + i.total_amount, 0));
const totalCollected = round2(invoices.reduce((a, i) => a + i.amount_paid, 0));
const totalOutstanding = round2(invoices.reduce((a, i) => a + i.balance_due, 0));
const invCounts = invoices.reduce((acc, i) => ((acc[i.payment_status] = (acc[i.payment_status] ?? 0) + 1), acc), {});
const labCounts = labReports.reduce((acc, r) => ((acc[r.status] = (acc[r.status] ?? 0) + 1), acc), {});

console.log(`Generated ${sqlOutPath}`);
console.log(`Invoices: ${invoices.length} | Status: ${JSON.stringify(invCounts)}`);
console.log(`  Total Billed: ₹${totalBilled.toFixed(2)} | Collected: ₹${totalCollected.toFixed(2)} | Outstanding: ₹${totalOutstanding.toFixed(2)}`);
console.log(`Lab Reports: ${labReports.length} | Status: ${JSON.stringify(labCounts)}`);

// Optional --apply mode to push directly into Supabase REST API once migration 0003 is run
if (process.argv.includes("--apply")) {
  const url = (process.env.SUPABASE_URL ?? process.env.VITE_SUPABASE_URL ?? "").replace(/\/$/, "");
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY ?? "";
  if (!url || !key) {
    throw new Error("Set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY to run --apply.");
  }
  const headers = {
    apikey: key,
    Authorization: `Bearer ${key}`,
    "Content-Type": "application/json",
    Prefer: "resolution=ignore-duplicates,return=minimal",
  };
  for (const [table, rows] of [
    ["billing_invoices", invoices],
    ["lab_reports", labReports],
  ]) {
    const res = await fetch(`${url}/rest/v1/${table}`, {
      method: "POST",
      headers,
      body: JSON.stringify(rows),
    });
    if (!res.ok) {
      const txt = await res.text();
      throw new Error(`Failed seeding ${table} (HTTP ${res.status}): ${txt}`);
    }
    console.log(`Seeded ${rows.length} rows into ${table} (idempotent ignore-duplicates).`);
  }
}
