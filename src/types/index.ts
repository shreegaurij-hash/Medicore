export type UserRole = "admin" | "doctor" | "nurse" | "receptionist" | "patient";

export type GenderType = "male" | "female" | "other" | "prefer_not_to_say";

export type BloodGroupType =
  | "A+"
  | "A-"
  | "B+"
  | "B-"
  | "AB+"
  | "AB-"
  | "O+"
  | "O-"
  | "Unknown";

export type AppointmentStatus =
  | "scheduled"
  | "confirmed"
  | "completed"
  | "cancelled"
  | "no_show";

export type BedStatus = "available" | "occupied" | "maintenance" | "cleaning";

export type BedType =
  | "standard"
  | "icu"
  | "pediatric"
  | "isolation"
  | "private"
  | "observation";

export type AdmissionStatus = "admitted" | "discharged" | "transferred";

export type AvailabilityStatus =
  | "available"
  | "on_duty"
  | "in_consultation"
  | "on_leave"
  | "unavailable";

export interface Profile {
  id: string;
  full_name: string;
  email: string;
  role: UserRole;
  phone: string | null;
  department: string | null;
  avatar_url: string | null;
  job_title: string | null;
  email_notifications: boolean;
  appointment_reminders: boolean;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface Patient {
  id: string;
  patient_number: string;
  user_id: string | null;
  full_name: string;
  date_of_birth: string;
  gender: GenderType;
  blood_group: BloodGroupType;
  phone: string;
  email: string | null;
  address: string | null;
  emergency_contact_name: string | null;
  emergency_contact_phone: string | null;
  known_allergies: string[];
  chronic_conditions: string | null;
  notes: string | null;
  is_archived: boolean;
  registration_date: string;
  created_by: string | null;
  created_at: string;
  updated_at: string;
}

export interface Doctor {
  id: string;
  doctor_number: string;
  user_id: string | null;
  full_name: string;
  specialization: string;
  department: string;
  phone: string;
  email: string;
  consultation_fee: number;
  years_of_experience: number;
  availability: AvailabilityStatus;
  working_days: string[];
  bio: string | null;
  license_number: string | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface Bed {
  id: string;
  ward_name: string;
  room_number: string;
  bed_number: string;
  floor: number;
  bed_type: BedType;
  status: BedStatus;
  daily_rate: number;
  notes: string | null;
  created_at: string;
  updated_at: string;
}

export interface Appointment {
  id: string;
  patient_id: string;
  doctor_id: string;
  appointment_date: string;
  start_time: string;
  end_time: string;
  department: string;
  reason: string;
  status: AppointmentStatus;
  notes: string | null;
  cancellation_reason: string | null;
  created_by: string | null;
  created_at: string;
  updated_at: string;
  patient?: Pick<Patient, "id" | "patient_number" | "full_name" | "phone" | "known_allergies">;
  doctor?: Pick<Doctor, "id" | "doctor_number" | "full_name" | "department" | "specialization">;
}

export interface MedicalRecord {
  id: string;
  patient_id: string;
  doctor_id: string;
  appointment_id: string | null;
  record_date: string;
  diagnosis: string;
  icd10_code: string | null;
  symptoms: string | null;
  clinical_notes: string | null;
  treatment_plan: string | null;
  follow_up_date: string | null;
  created_by: string | null;
  created_at: string;
  updated_at: string;
  patient?: Pick<Patient, "id" | "patient_number" | "full_name" | "known_allergies" | "blood_group">;
  doctor?: Pick<Doctor, "id" | "doctor_number" | "full_name" | "department">;
  vitals?: Vitals[];
  prescriptions?: Prescription[];
}

export interface Vitals {
  id: string;
  patient_id: string;
  medical_record_id: string | null;
  recorded_at: string;
  systolic_bp: number | null;
  diastolic_bp: number | null;
  heart_rate: number | null;
  temperature_c: number | null;
  oxygen_saturation: number | null;
  respiratory_rate: number | null;
  notes: string | null;
  recorded_by: string | null;
  created_at: string;
  patient?: Pick<Patient, "id" | "patient_number" | "full_name">;
}

export interface Prescription {
  id: string;
  patient_id: string;
  doctor_id: string;
  medical_record_id: string | null;
  medication_name: string;
  dosage: string;
  frequency: string;
  duration: string;
  instructions: string | null;
  allergy_warning_acknowledged: boolean;
  allergy_warning_note: string | null;
  prescribed_at: string;
  created_at: string;
  patient?: Pick<Patient, "id" | "patient_number" | "full_name" | "known_allergies">;
  doctor?: Pick<Doctor, "id" | "doctor_number" | "full_name">;
}

export interface Admission {
  id: string;
  patient_id: string;
  doctor_id: string;
  bed_id: string;
  ward_name: string;
  admission_date: string;
  discharge_date: string | null;
  status: AdmissionStatus;
  reason: string;
  discharge_summary: string | null;
  created_by: string | null;
  created_at: string;
  updated_at: string;
  patient?: Pick<Patient, "id" | "patient_number" | "full_name" | "blood_group" | "known_allergies">;
  doctor?: Pick<Doctor, "id" | "doctor_number" | "full_name" | "department">;
  bed?: Pick<Bed, "id" | "ward_name" | "room_number" | "bed_number" | "bed_type" | "floor" | "status">;
}

export interface AuditLog {
  id: string;
  actor_id: string | null;
  actor_email: string | null;
  actor_role: string | null;
  action: string;
  entity_type: string;
  entity_id: string | null;
  patient_id: string | null;
  summary: string;
  details: Record<string, unknown> | null;
  created_at: string;
}

export const DEPARTMENTS = [
  "Cardiology",
  "Neurology",
  "Pediatrics",
  "Orthopedics",
  "Internal Medicine",
  "Emergency",
  "Pulmonology",
  "Dermatology",
] as const;

export const BLOOD_GROUPS: BloodGroupType[] = [
  "A+",
  "A-",
  "B+",
  "B-",
  "AB+",
  "AB-",
  "O+",
  "O-",
  "Unknown",
];

export const DAYS_OF_WEEK = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"] as const;

export type PaymentStatus = "paid" | "partially_paid" | "pending";

export type PaymentMethod = "upi" | "cash" | "card" | "net_banking";

export type LabReportStatus = "completed" | "processing" | "pending";

export type LabParameterFlag = "Normal" | "High" | "Low";

export interface InvoiceLineItem {
  category: "Consultation" | "Laboratory" | "Medication" | "Other";
  description: string;
  amount: number;
  gst_rate: number;
  gst_amount: number;
}

export interface BillingInvoice {
  id: string;
  invoice_number: string;
  patient_id: string;
  doctor_id: string | null;
  appointment_id: string | null;
  invoice_date: string;
  consultation_charges: number;
  lab_charges: number;
  medication_charges: number;
  other_charges: number;
  subtotal: number;
  discount_amount: number;
  gst_amount: number;
  total_amount: number;
  amount_paid: number;
  balance_due: number;
  payment_status: PaymentStatus;
  payment_method: PaymentMethod | null;
  line_items: InvoiceLineItem[];
  gst_notes: string | null;
  notes: string | null;
  is_demo: boolean;
  created_at: string;
  updated_at: string;
  patient?: Pick<Patient, "id" | "patient_number" | "full_name" | "phone" | "email" | "address">;
  doctor?: Pick<Doctor, "id" | "doctor_number" | "full_name" | "department" | "specialization">;
}

export interface LabParameter {
  name: string;
  value: string;
  unit: string;
  reference_range: string;
  flag: LabParameterFlag;
}

export interface LabReport {
  id: string;
  report_number: string;
  patient_id: string;
  referring_doctor_id: string | null;
  test_name: string;
  test_category: string;
  test_date: string;
  laboratory_name: string;
  status: LabReportStatus;
  parameters: LabParameter[];
  notes: string | null;
  is_demo: boolean;
  created_at: string;
  updated_at: string;
  patient?: Pick<Patient, "id" | "patient_number" | "full_name" | "date_of_birth" | "gender" | "blood_group" | "phone">;
  doctor?: Pick<Doctor, "id" | "doctor_number" | "full_name" | "department" | "specialization">;
}

export const PAYMENT_METHOD_LABELS: Record<PaymentMethod, string> = {
  upi: "UPI",
  cash: "Cash",
  card: "Card",
  net_banking: "Net Banking",
};

export const LAB_TEST_NAMES = [
  "Complete Blood Count (CBC)",
  "Fasting Blood Sugar (FBS)",
  "HbA1c (Glycated Hemoglobin)",
  "Lipid Profile",
  "Liver Function Test (LFT)",
  "Kidney Function Test (KFT)",
  "Thyroid Profile (TSH, T3, T4)",
  "Urine Routine Examination",
  "Vitamin D (25-OH)",
  "Vitamin B12",
] as const;
