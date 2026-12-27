-- MediCore Hospital Management System
-- Migration 0001: Core schema, sequences, constraints, and integrity triggers
-- NOTE: For synthetic/testing hospital data only.

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ============================================================================
-- ENUM TYPES
-- ============================================================================
DO $$ BEGIN
  CREATE TYPE user_role AS ENUM ('admin', 'doctor', 'nurse', 'receptionist', 'patient');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE gender_type AS ENUM ('male', 'female', 'other', 'prefer_not_to_say');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE blood_group_type AS ENUM ('A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-', 'Unknown');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE appointment_status AS ENUM ('scheduled', 'confirmed', 'completed', 'cancelled', 'no_show');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE bed_status AS ENUM ('available', 'occupied', 'maintenance', 'cleaning');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE bed_type AS ENUM ('standard', 'icu', 'pediatric', 'isolation', 'private', 'observation');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE admission_status AS ENUM ('admitted', 'discharged', 'transferred');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE availability_status AS ENUM ('available', 'on_duty', 'in_consultation', 'on_leave', 'unavailable');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- ============================================================================
-- SEQUENCES FOR HUMAN-READABLE IDs
-- ============================================================================
CREATE SEQUENCE IF NOT EXISTS patient_number_seq START 1001;
CREATE SEQUENCE IF NOT EXISTS doctor_number_seq START 201;

-- ============================================================================
-- SHARED UPDATED_AT TRIGGER FUNCTION
-- ============================================================================
CREATE OR REPLACE FUNCTION set_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- ============================================================================
-- 1. PROFILES (linked to auth.users)
-- ============================================================================
CREATE TABLE IF NOT EXISTS profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name TEXT NOT NULL DEFAULT 'Staff Member',
  email TEXT NOT NULL UNIQUE,
  role user_role NOT NULL DEFAULT 'receptionist',
  phone TEXT,
  department TEXT,
  avatar_url TEXT,
  job_title TEXT,
  email_notifications BOOLEAN NOT NULL DEFAULT TRUE,
  appointment_reminders BOOLEAN NOT NULL DEFAULT TRUE,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

DROP TRIGGER IF EXISTS trg_profiles_updated_at ON profiles;
CREATE TRIGGER trg_profiles_updated_at
  BEFORE UPDATE ON profiles
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();

-- Auto-create profile when a new Supabase Auth user signs up
-- SECURITY: New public signups default to 'patient' unless explicitly assigned by admin
-- or passed via trusted server-side admin metadata.
CREATE OR REPLACE FUNCTION handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (id, full_name, email, role)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data ->> 'full_name', split_part(NEW.email, '@', 1)),
    NEW.email,
    'patient'
  )
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION handle_new_user();

-- ============================================================================
-- 2. PATIENTS
-- ============================================================================
CREATE TABLE IF NOT EXISTS patients (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  patient_number TEXT NOT NULL UNIQUE DEFAULT ('PAT-' || LPAD(nextval('patient_number_seq')::TEXT, 5, '0')),
  user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  full_name TEXT NOT NULL CHECK (char_length(trim(full_name)) >= 2),
  date_of_birth DATE NOT NULL CHECK (date_of_birth <= CURRENT_DATE),
  gender gender_type NOT NULL DEFAULT 'prefer_not_to_say',
  blood_group blood_group_type NOT NULL DEFAULT 'Unknown',
  phone TEXT NOT NULL CHECK (char_length(trim(phone)) >= 6),
  email TEXT,
  address TEXT,
  emergency_contact_name TEXT,
  emergency_contact_phone TEXT,
  known_allergies TEXT[] NOT NULL DEFAULT '{}',
  chronic_conditions TEXT,
  notes TEXT,
  is_archived BOOLEAN NOT NULL DEFAULT FALSE,
  registration_date DATE NOT NULL DEFAULT CURRENT_DATE,
  created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_patients_number ON patients (patient_number);
CREATE INDEX IF NOT EXISTS idx_patients_name ON patients (lower(full_name));
CREATE INDEX IF NOT EXISTS idx_patients_registration_date ON patients (registration_date DESC);
CREATE INDEX IF NOT EXISTS idx_patients_archived ON patients (is_archived);
CREATE INDEX IF NOT EXISTS idx_patients_user_id ON patients (user_id);

DROP TRIGGER IF EXISTS trg_patients_updated_at ON patients;
CREATE TRIGGER trg_patients_updated_at
  BEFORE UPDATE ON patients
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();

-- ============================================================================
-- 3. DOCTORS
-- ============================================================================
CREATE TABLE IF NOT EXISTS doctors (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  doctor_number TEXT NOT NULL UNIQUE DEFAULT ('DOC-' || LPAD(nextval('doctor_number_seq')::TEXT, 4, '0')),
  user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  full_name TEXT NOT NULL CHECK (char_length(trim(full_name)) >= 2),
  specialization TEXT NOT NULL,
  department TEXT NOT NULL,
  phone TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  consultation_fee NUMERIC(10, 2) NOT NULL DEFAULT 120.00 CHECK (consultation_fee >= 0),
  years_of_experience INTEGER NOT NULL DEFAULT 0 CHECK (years_of_experience >= 0 AND years_of_experience <= 70),
  availability availability_status NOT NULL DEFAULT 'available',
  working_days TEXT[] NOT NULL DEFAULT ARRAY['Mon', 'Tue', 'Wed', 'Thu', 'Fri'],
  bio TEXT,
  license_number TEXT,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_doctors_department ON doctors (department);
CREATE INDEX IF NOT EXISTS idx_doctors_availability ON doctors (availability);
CREATE INDEX IF NOT EXISTS idx_doctors_active ON doctors (is_active);
CREATE INDEX IF NOT EXISTS idx_doctors_user_id ON doctors (user_id);

DROP TRIGGER IF EXISTS trg_doctors_updated_at ON doctors;
CREATE TRIGGER trg_doctors_updated_at
  BEFORE UPDATE ON doctors
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();

-- ============================================================================
-- 4. BEDS
-- ============================================================================
CREATE TABLE IF NOT EXISTS beds (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  ward_name TEXT NOT NULL,
  room_number TEXT NOT NULL,
  bed_number TEXT NOT NULL,
  floor INTEGER NOT NULL DEFAULT 1 CHECK (floor >= 0 AND floor <= 50),
  bed_type bed_type NOT NULL DEFAULT 'standard',
  status bed_status NOT NULL DEFAULT 'available',
  daily_rate NUMERIC(10, 2) NOT NULL DEFAULT 250.00 CHECK (daily_rate >= 0),
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (ward_name, room_number, bed_number)
);

CREATE INDEX IF NOT EXISTS idx_beds_ward ON beds (ward_name);
CREATE INDEX IF NOT EXISTS idx_beds_status ON beds (status);

DROP TRIGGER IF EXISTS trg_beds_updated_at ON beds;
CREATE TRIGGER trg_beds_updated_at
  BEFORE UPDATE ON beds
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();

-- ============================================================================
-- 5. APPOINTMENTS (with DB-level conflict prevention)
-- ============================================================================
CREATE TABLE IF NOT EXISTS appointments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  patient_id UUID NOT NULL REFERENCES patients(id) ON DELETE RESTRICT,
  doctor_id UUID NOT NULL REFERENCES doctors(id) ON DELETE RESTRICT,
  appointment_date DATE NOT NULL,
  start_time TIME NOT NULL,
  end_time TIME NOT NULL,
  department TEXT NOT NULL,
  reason TEXT NOT NULL CHECK (char_length(trim(reason)) >= 2),
  status appointment_status NOT NULL DEFAULT 'scheduled',
  notes TEXT,
  cancellation_reason TEXT,
  created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT chk_appointment_time_range CHECK (end_time > start_time)
);

CREATE INDEX IF NOT EXISTS idx_appointments_date ON appointments (appointment_date);
CREATE INDEX IF NOT EXISTS idx_appointments_patient ON appointments (patient_id);
CREATE INDEX IF NOT EXISTS idx_appointments_doctor ON appointments (doctor_id);
CREATE INDEX IF NOT EXISTS idx_appointments_status ON appointments (status);

-- Partial unique index: exact same slot cannot be double-booked when active
CREATE UNIQUE INDEX IF NOT EXISTS uq_appointments_active_slot
  ON appointments (doctor_id, appointment_date, start_time)
  WHERE status NOT IN ('cancelled', 'no_show');

-- Trigger to also prevent overlapping time ranges for the same doctor on the same date
CREATE OR REPLACE FUNCTION check_appointment_conflict()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  conflict_count INTEGER;
BEGIN
  IF NEW.status IN ('cancelled', 'no_show') THEN
    RETURN NEW;
  END IF;

  SELECT COUNT(*) INTO conflict_count
  FROM appointments a
  WHERE a.doctor_id = NEW.doctor_id
    AND a.appointment_date = NEW.appointment_date
    AND a.status NOT IN ('cancelled', 'no_show')
    AND a.id <> COALESCE(NEW.id, '00000000-0000-0000-0000-000000000000'::UUID)
    AND a.start_time < NEW.end_time
    AND a.end_time > NEW.start_time;

  IF conflict_count > 0 THEN
    RAISE EXCEPTION 'Scheduling conflict: this doctor already has an overlapping appointment for the selected date and time.'
      USING ERRCODE = '23P01';
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_appointments_conflict ON appointments;
CREATE TRIGGER trg_appointments_conflict
  BEFORE INSERT OR UPDATE ON appointments
  FOR EACH ROW EXECUTE FUNCTION check_appointment_conflict();

DROP TRIGGER IF EXISTS trg_appointments_updated_at ON appointments;
CREATE TRIGGER trg_appointments_updated_at
  BEFORE UPDATE ON appointments
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();

-- ============================================================================
-- 6. MEDICAL RECORDS
-- ============================================================================
CREATE TABLE IF NOT EXISTS medical_records (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  patient_id UUID NOT NULL REFERENCES patients(id) ON DELETE RESTRICT,
  doctor_id UUID NOT NULL REFERENCES doctors(id) ON DELETE RESTRICT,
  appointment_id UUID REFERENCES appointments(id) ON DELETE SET NULL,
  record_date TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  diagnosis TEXT NOT NULL CHECK (char_length(trim(diagnosis)) >= 2),
  icd10_code TEXT,
  symptoms TEXT,
  clinical_notes TEXT,
  treatment_plan TEXT,
  follow_up_date DATE,
  created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_medical_records_patient ON medical_records (patient_id, record_date DESC);
CREATE INDEX IF NOT EXISTS idx_medical_records_doctor ON medical_records (doctor_id);
CREATE INDEX IF NOT EXISTS idx_medical_records_date ON medical_records (record_date DESC);

DROP TRIGGER IF EXISTS trg_medical_records_updated_at ON medical_records;
CREATE TRIGGER trg_medical_records_updated_at
  BEFORE UPDATE ON medical_records
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();

-- ============================================================================
-- 7. VITALS
-- ============================================================================
CREATE TABLE IF NOT EXISTS vitals (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  patient_id UUID NOT NULL REFERENCES patients(id) ON DELETE RESTRICT,
  medical_record_id UUID REFERENCES medical_records(id) ON DELETE SET NULL,
  recorded_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  systolic_bp INTEGER CHECK (systolic_bp IS NULL OR (systolic_bp BETWEEN 40 AND 300)),
  diastolic_bp INTEGER CHECK (diastolic_bp IS NULL OR (diastolic_bp BETWEEN 20 AND 200)),
  heart_rate INTEGER CHECK (heart_rate IS NULL OR (heart_rate BETWEEN 20 AND 250)),
  temperature_c NUMERIC(4, 1) CHECK (temperature_c IS NULL OR (temperature_c BETWEEN 30.0 AND 45.0)),
  oxygen_saturation INTEGER CHECK (oxygen_saturation IS NULL OR (oxygen_saturation BETWEEN 50 AND 100)),
  respiratory_rate INTEGER CHECK (respiratory_rate IS NULL OR (respiratory_rate BETWEEN 4 AND 60)),
  notes TEXT,
  recorded_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_vitals_patient ON vitals (patient_id, recorded_at DESC);
CREATE INDEX IF NOT EXISTS idx_vitals_record ON vitals (medical_record_id);

-- ============================================================================
-- 8. PRESCRIPTIONS
-- ============================================================================
CREATE TABLE IF NOT EXISTS prescriptions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  patient_id UUID NOT NULL REFERENCES patients(id) ON DELETE RESTRICT,
  doctor_id UUID NOT NULL REFERENCES doctors(id) ON DELETE RESTRICT,
  medical_record_id UUID REFERENCES medical_records(id) ON DELETE SET NULL,
  medication_name TEXT NOT NULL CHECK (char_length(trim(medication_name)) >= 2),
  dosage TEXT NOT NULL,
  frequency TEXT NOT NULL,
  duration TEXT NOT NULL,
  instructions TEXT,
  allergy_warning_acknowledged BOOLEAN NOT NULL DEFAULT FALSE,
  allergy_warning_note TEXT,
  prescribed_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_prescriptions_patient ON prescriptions (patient_id, prescribed_at DESC);
CREATE INDEX IF NOT EXISTS idx_prescriptions_record ON prescriptions (medical_record_id);

-- ============================================================================
-- 9. ADMISSIONS (with DB-level double-bed-allocation prevention)
-- ============================================================================
CREATE TABLE IF NOT EXISTS admissions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  patient_id UUID NOT NULL REFERENCES patients(id) ON DELETE RESTRICT,
  doctor_id UUID NOT NULL REFERENCES doctors(id) ON DELETE RESTRICT,
  bed_id UUID NOT NULL REFERENCES beds(id) ON DELETE RESTRICT,
  ward_name TEXT NOT NULL,
  admission_date TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  discharge_date TIMESTAMPTZ,
  status admission_status NOT NULL DEFAULT 'admitted',
  reason TEXT NOT NULL CHECK (char_length(trim(reason)) >= 2),
  discharge_summary TEXT,
  created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT chk_discharge_after_admission CHECK (discharge_date IS NULL OR discharge_date >= admission_date)
);

CREATE INDEX IF NOT EXISTS idx_admissions_patient ON admissions (patient_id);
CREATE INDEX IF NOT EXISTS idx_admissions_status ON admissions (status);
CREATE INDEX IF NOT EXISTS idx_admissions_bed ON admissions (bed_id);

-- Hard DB constraint: a bed can only have ONE active 'admitted' record at a time
CREATE UNIQUE INDEX IF NOT EXISTS uq_admissions_active_bed
  ON admissions (bed_id)
  WHERE status = 'admitted';

-- Hard DB constraint: a patient cannot be actively admitted twice simultaneously
CREATE UNIQUE INDEX IF NOT EXISTS uq_admissions_active_patient
  ON admissions (patient_id)
  WHERE status = 'admitted';

-- Sync bed status atomically and guard against non-available beds
CREATE OR REPLACE FUNCTION manage_admission_bed_state()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  current_bed_status bed_status;
  current_bed_ward TEXT;
BEGIN
  IF TG_OP = 'INSERT' THEN
    IF NEW.status = 'admitted' THEN
      SELECT status, ward_name INTO current_bed_status, current_bed_ward
      FROM beds WHERE id = NEW.bed_id FOR UPDATE;

      IF NOT FOUND THEN
        RAISE EXCEPTION 'Selected bed does not exist.';
      END IF;

      IF current_bed_status <> 'available' THEN
        RAISE EXCEPTION 'Bed allocation conflict: selected bed is currently % and cannot be assigned.', current_bed_status
          USING ERRCODE = '23P01';
      END IF;

      NEW.ward_name := current_bed_ward;
      UPDATE beds SET status = 'occupied', updated_at = NOW() WHERE id = NEW.bed_id;
    END IF;
    RETURN NEW;
  END IF;

  IF TG_OP = 'UPDATE' THEN
    -- Discharging or transferring off the current bed
    IF OLD.status = 'admitted' AND NEW.status IN ('discharged', 'transferred') THEN
      IF NEW.status = 'discharged' AND NEW.discharge_date IS NULL THEN
        NEW.discharge_date := NOW();
      END IF;
      UPDATE beds SET status = 'available', updated_at = NOW() WHERE id = OLD.bed_id;
      RETURN NEW;
    END IF;

    -- Reassigning bed while still admitted
    IF OLD.status = 'admitted' AND NEW.status = 'admitted' AND NEW.bed_id <> OLD.bed_id THEN
      SELECT status, ward_name INTO current_bed_status, current_bed_ward
      FROM beds WHERE id = NEW.bed_id FOR UPDATE;

      IF current_bed_status <> 'available' THEN
        RAISE EXCEPTION 'Bed allocation conflict: target bed is currently %.', current_bed_status
          USING ERRCODE = '23P01';
      END IF;

      NEW.ward_name := current_bed_ward;
      UPDATE beds SET status = 'available', updated_at = NOW() WHERE id = OLD.bed_id;
      UPDATE beds SET status = 'occupied', updated_at = NOW() WHERE id = NEW.bed_id;
    END IF;
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_admissions_bed_sync ON admissions;
CREATE TRIGGER trg_admissions_bed_sync
  BEFORE INSERT OR UPDATE ON admissions
  FOR EACH ROW EXECUTE FUNCTION manage_admission_bed_state();

DROP TRIGGER IF EXISTS trg_admissions_updated_at ON admissions;
CREATE TRIGGER trg_admissions_updated_at
  BEFORE UPDATE ON admissions
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();

-- ============================================================================
-- 10. AUDIT LOGS
-- ============================================================================
CREATE TABLE IF NOT EXISTS audit_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  actor_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  actor_email TEXT,
  actor_role TEXT,
  action TEXT NOT NULL,
  entity_type TEXT NOT NULL,
  entity_id UUID,
  patient_id UUID REFERENCES patients(id) ON DELETE SET NULL,
  summary TEXT NOT NULL,
  details JSONB DEFAULT '{}'::JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_audit_logs_created_at ON audit_logs (created_at DESC);
CREATE INDEX IF NOT EXISTS idx_audit_logs_entity ON audit_logs (entity_type, entity_id);
CREATE INDEX IF NOT EXISTS idx_audit_logs_patient ON audit_logs (patient_id);
