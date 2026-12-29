-- MediCore Hospital Management System
-- Migration 0002: Row Level Security (RLS) policies and Audit Log triggers

-- ============================================================================
-- HELPER FUNCTIONS (SECURITY DEFINER to avoid RLS recursion)
-- ============================================================================
CREATE OR REPLACE FUNCTION get_my_role()
RETURNS user_role
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT role FROM public.profiles WHERE id = auth.uid();
$$;

CREATE OR REPLACE FUNCTION is_staff()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.profiles
    WHERE id = auth.uid()
      AND is_active = TRUE
      AND role IN ('admin', 'doctor', 'nurse', 'receptionist')
  );
$$;

CREATE OR REPLACE FUNCTION is_admin()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.profiles
    WHERE id = auth.uid()
      AND is_active = TRUE
      AND role = 'admin'
  );
$$;

CREATE OR REPLACE FUNCTION my_patient_id()
RETURNS UUID
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT id FROM public.patients WHERE user_id = auth.uid() LIMIT 1;
$$;

-- ============================================================================
-- ENABLE RLS ON ALL TABLES
-- ============================================================================
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE patients ENABLE ROW LEVEL SECURITY;
ALTER TABLE doctors ENABLE ROW LEVEL SECURITY;
ALTER TABLE beds ENABLE ROW LEVEL SECURITY;
ALTER TABLE appointments ENABLE ROW LEVEL SECURITY;
ALTER TABLE medical_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE vitals ENABLE ROW LEVEL SECURITY;
ALTER TABLE prescriptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE admissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE audit_logs ENABLE ROW LEVEL SECURITY;

-- ============================================================================
-- PROFILES POLICIES
-- ============================================================================
DROP POLICY IF EXISTS "profiles_select_self_or_staff" ON profiles;
CREATE POLICY "profiles_select_self_or_staff" ON profiles
  FOR SELECT TO authenticated
  USING (id = auth.uid() OR is_staff());

DROP POLICY IF EXISTS "profiles_update_self_safe" ON profiles;
CREATE POLICY "profiles_update_self_safe" ON profiles
  FOR UPDATE TO authenticated
  USING (id = auth.uid())
  WITH CHECK (
    id = auth.uid()
    AND role = get_my_role()
  );

DROP POLICY IF EXISTS "profiles_admin_all" ON profiles;
CREATE POLICY "profiles_admin_all" ON profiles
  FOR ALL TO authenticated
  USING (is_admin())
  WITH CHECK (is_admin());

-- ============================================================================
-- PATIENTS POLICIES
-- ============================================================================
DROP POLICY IF EXISTS "patients_select" ON patients;
CREATE POLICY "patients_select" ON patients
  FOR SELECT TO authenticated
  USING (is_staff() OR user_id = auth.uid());

DROP POLICY IF EXISTS "patients_insert" ON patients;
CREATE POLICY "patients_insert" ON patients
  FOR INSERT TO authenticated
  WITH CHECK (get_my_role() IN ('admin', 'receptionist', 'doctor'));

DROP POLICY IF EXISTS "patients_update" ON patients;
CREATE POLICY "patients_update" ON patients
  FOR UPDATE TO authenticated
  USING (get_my_role() IN ('admin', 'receptionist', 'doctor'))
  WITH CHECK (get_my_role() IN ('admin', 'receptionist', 'doctor'));

DROP POLICY IF EXISTS "patients_delete_admin" ON patients;
CREATE POLICY "patients_delete_admin" ON patients
  FOR DELETE TO authenticated
  USING (is_admin());

-- ============================================================================
-- DOCTORS POLICIES
-- ============================================================================
DROP POLICY IF EXISTS "doctors_select_authenticated" ON doctors;
CREATE POLICY "doctors_select_authenticated" ON doctors
  FOR SELECT TO authenticated
  USING (TRUE);

DROP POLICY IF EXISTS "doctors_manage_admin" ON doctors;
CREATE POLICY "doctors_manage_admin" ON doctors
  FOR ALL TO authenticated
  USING (is_admin())
  WITH CHECK (is_admin());

-- ============================================================================
-- BEDS POLICIES
-- ============================================================================
DROP POLICY IF EXISTS "beds_select_staff" ON beds;
CREATE POLICY "beds_select_staff" ON beds
  FOR SELECT TO authenticated
  USING (is_staff());

DROP POLICY IF EXISTS "beds_insert_admin" ON beds;
CREATE POLICY "beds_insert_admin" ON beds
  FOR INSERT TO authenticated
  WITH CHECK (is_admin());

DROP POLICY IF EXISTS "beds_update_clinical_staff" ON beds;
CREATE POLICY "beds_update_clinical_staff" ON beds
  FOR UPDATE TO authenticated
  USING (get_my_role() IN ('admin', 'doctor', 'nurse', 'receptionist'))
  WITH CHECK (get_my_role() IN ('admin', 'doctor', 'nurse', 'receptionist'));

DROP POLICY IF EXISTS "beds_delete_admin" ON beds;
CREATE POLICY "beds_delete_admin" ON beds
  FOR DELETE TO authenticated
  USING (is_admin());

-- ============================================================================
-- APPOINTMENTS POLICIES
-- ============================================================================
DROP POLICY IF EXISTS "appointments_select" ON appointments;
CREATE POLICY "appointments_select" ON appointments
  FOR SELECT TO authenticated
  USING (is_staff() OR patient_id = my_patient_id());

DROP POLICY IF EXISTS "appointments_insert" ON appointments;
CREATE POLICY "appointments_insert" ON appointments
  FOR INSERT TO authenticated
  WITH CHECK (
    get_my_role() IN ('admin', 'receptionist', 'doctor')
    OR patient_id = my_patient_id()
  );

DROP POLICY IF EXISTS "appointments_update" ON appointments;
CREATE POLICY "appointments_update" ON appointments
  FOR UPDATE TO authenticated
  USING (
    get_my_role() IN ('admin', 'receptionist', 'doctor', 'nurse')
    OR patient_id = my_patient_id()
  )
  WITH CHECK (
    get_my_role() IN ('admin', 'receptionist', 'doctor', 'nurse')
    OR patient_id = my_patient_id()
  );

DROP POLICY IF EXISTS "appointments_delete" ON appointments;
CREATE POLICY "appointments_delete" ON appointments
  FOR DELETE TO authenticated
  USING (get_my_role() IN ('admin', 'receptionist'));

-- ============================================================================
-- MEDICAL RECORDS POLICIES
-- ============================================================================
DROP POLICY IF EXISTS "medical_records_select" ON medical_records;
CREATE POLICY "medical_records_select" ON medical_records
  FOR SELECT TO authenticated
  USING (
    get_my_role() IN ('admin', 'doctor', 'nurse')
    OR patient_id = my_patient_id()
  );

DROP POLICY IF EXISTS "medical_records_insert" ON medical_records;
CREATE POLICY "medical_records_insert" ON medical_records
  FOR INSERT TO authenticated
  WITH CHECK (get_my_role() IN ('admin', 'doctor'));

DROP POLICY IF EXISTS "medical_records_update" ON medical_records;
CREATE POLICY "medical_records_update" ON medical_records
  FOR UPDATE TO authenticated
  USING (get_my_role() IN ('admin', 'doctor'))
  WITH CHECK (get_my_role() IN ('admin', 'doctor'));

DROP POLICY IF EXISTS "medical_records_delete_admin" ON medical_records;
CREATE POLICY "medical_records_delete_admin" ON medical_records
  FOR DELETE TO authenticated
  USING (is_admin());

-- ============================================================================
-- VITALS POLICIES
-- ============================================================================
DROP POLICY IF EXISTS "vitals_select" ON vitals;
CREATE POLICY "vitals_select" ON vitals
  FOR SELECT TO authenticated
  USING (
    get_my_role() IN ('admin', 'doctor', 'nurse')
    OR patient_id = my_patient_id()
  );

DROP POLICY IF EXISTS "vitals_insert" ON vitals;
CREATE POLICY "vitals_insert" ON vitals
  FOR INSERT TO authenticated
  WITH CHECK (get_my_role() IN ('admin', 'doctor', 'nurse'));

DROP POLICY IF EXISTS "vitals_update" ON vitals;
CREATE POLICY "vitals_update" ON vitals
  FOR UPDATE TO authenticated
  USING (get_my_role() IN ('admin', 'doctor', 'nurse'))
  WITH CHECK (get_my_role() IN ('admin', 'doctor', 'nurse'));

DROP POLICY IF EXISTS "vitals_delete_admin" ON vitals;
CREATE POLICY "vitals_delete_admin" ON vitals
  FOR DELETE TO authenticated
  USING (is_admin());

-- ============================================================================
-- PRESCRIPTIONS POLICIES
-- ============================================================================
DROP POLICY IF EXISTS "prescriptions_select" ON prescriptions;
CREATE POLICY "prescriptions_select" ON prescriptions
  FOR SELECT TO authenticated
  USING (
    get_my_role() IN ('admin', 'doctor', 'nurse')
    OR patient_id = my_patient_id()
  );

DROP POLICY IF EXISTS "prescriptions_insert" ON prescriptions;
CREATE POLICY "prescriptions_insert" ON prescriptions
  FOR INSERT TO authenticated
  WITH CHECK (get_my_role() IN ('admin', 'doctor'));

DROP POLICY IF EXISTS "prescriptions_update" ON prescriptions;
CREATE POLICY "prescriptions_update" ON prescriptions
  FOR UPDATE TO authenticated
  USING (get_my_role() IN ('admin', 'doctor'))
  WITH CHECK (get_my_role() IN ('admin', 'doctor'));

DROP POLICY IF EXISTS "prescriptions_delete_admin" ON prescriptions;
CREATE POLICY "prescriptions_delete_admin" ON prescriptions
  FOR DELETE TO authenticated
  USING (is_admin());

-- ============================================================================
-- ADMISSIONS POLICIES
-- ============================================================================
DROP POLICY IF EXISTS "admissions_select" ON admissions;
CREATE POLICY "admissions_select" ON admissions
  FOR SELECT TO authenticated
  USING (is_staff() OR patient_id = my_patient_id());

DROP POLICY IF EXISTS "admissions_insert" ON admissions;
CREATE POLICY "admissions_insert" ON admissions
  FOR INSERT TO authenticated
  WITH CHECK (get_my_role() IN ('admin', 'doctor', 'receptionist'));

DROP POLICY IF EXISTS "admissions_update" ON admissions;
CREATE POLICY "admissions_update" ON admissions
  FOR UPDATE TO authenticated
  USING (get_my_role() IN ('admin', 'doctor', 'nurse', 'receptionist'))
  WITH CHECK (get_my_role() IN ('admin', 'doctor', 'nurse', 'receptionist'));

DROP POLICY IF EXISTS "admissions_delete_admin" ON admissions;
CREATE POLICY "admissions_delete_admin" ON admissions
  FOR DELETE TO authenticated
  USING (is_admin());

-- ============================================================================
-- AUDIT LOGS POLICIES (append-only for staff/triggers, readable by staff/admin)
-- ============================================================================
DROP POLICY IF EXISTS "audit_logs_select_staff" ON audit_logs;
CREATE POLICY "audit_logs_select_staff" ON audit_logs
  FOR SELECT TO authenticated
  USING (is_staff());

DROP POLICY IF EXISTS "audit_logs_insert_authenticated" ON audit_logs;
CREATE POLICY "audit_logs_insert_authenticated" ON audit_logs
  FOR INSERT TO authenticated
  WITH CHECK (auth.uid() IS NOT NULL);

-- ============================================================================
-- AUTOMATIC AUDIT LOG TRIGGERS
-- ============================================================================
CREATE OR REPLACE FUNCTION write_audit_log()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_actor_id UUID := auth.uid();
  v_email TEXT;
  v_role TEXT;
  v_entity_id UUID;
  v_patient_id UUID;
  v_summary TEXT;
  v_action TEXT := lower(TG_OP);
BEGIN
  IF v_actor_id IS NOT NULL THEN
    SELECT email, role::TEXT INTO v_email, v_role FROM public.profiles WHERE id = v_actor_id;
  END IF;

  IF TG_OP = 'DELETE' THEN
    v_entity_id := OLD.id;
  ELSE
    v_entity_id := NEW.id;
  END IF;

  IF TG_TABLE_NAME = 'patients' THEN
    v_patient_id := CASE WHEN TG_OP = 'DELETE' THEN NULL ELSE v_entity_id END;
    IF TG_OP = 'INSERT' THEN
      v_summary := 'Registered patient ' || NEW.full_name || ' (' || NEW.patient_number || ')';
    ELSIF TG_OP = 'UPDATE' THEN
      v_summary := CASE WHEN NEW.is_archived AND NOT OLD.is_archived
        THEN 'Archived patient ' || NEW.full_name || ' (' || NEW.patient_number || ')'
        ELSE 'Updated patient record for ' || NEW.full_name || ' (' || NEW.patient_number || ')'
      END;
    ELSE
      v_summary := 'Deleted patient ' || OLD.full_name;
    END IF;
  ELSIF TG_TABLE_NAME = 'appointments' THEN
    v_patient_id := COALESCE(NEW.patient_id, OLD.patient_id);
    v_summary := CASE TG_OP
      WHEN 'INSERT' THEN 'Scheduled appointment for ' || NEW.appointment_date || ' at ' || left(NEW.start_time::TEXT, 5)
      WHEN 'UPDATE' THEN 'Updated appointment status to ' || NEW.status::TEXT || ' (' || NEW.appointment_date || ')'
      ELSE 'Removed appointment on ' || OLD.appointment_date
    END;
  ELSIF TG_TABLE_NAME = 'medical_records' THEN
    v_patient_id := COALESCE(NEW.patient_id, OLD.patient_id);
    v_summary := CASE TG_OP
      WHEN 'INSERT' THEN 'Created medical record: ' || NEW.diagnosis
      WHEN 'UPDATE' THEN 'Updated medical record: ' || NEW.diagnosis
      ELSE 'Deleted medical record: ' || OLD.diagnosis
    END;
  ELSIF TG_TABLE_NAME = 'vitals' THEN
    v_patient_id := COALESCE(NEW.patient_id, OLD.patient_id);
    v_summary := 'Recorded patient vitals snapshot';
  ELSIF TG_TABLE_NAME = 'prescriptions' THEN
    v_patient_id := COALESCE(NEW.patient_id, OLD.patient_id);
    v_summary := 'Prescribed ' || COALESCE(NEW.medication_name, OLD.medication_name) || ' (' || COALESCE(NEW.dosage, OLD.dosage) || ')';
  ELSIF TG_TABLE_NAME = 'admissions' THEN
    v_patient_id := COALESCE(NEW.patient_id, OLD.patient_id);
    v_summary := CASE TG_OP
      WHEN 'INSERT' THEN 'Admitted patient to ' || NEW.ward_name
      WHEN 'UPDATE' THEN CASE
        WHEN NEW.status = 'discharged' AND OLD.status = 'admitted' THEN 'Discharged patient from ' || OLD.ward_name
        ELSE 'Updated admission in ' || NEW.ward_name || ' (' || NEW.status::TEXT || ')'
      END
      ELSE 'Removed admission record'
    END;
  ELSIF TG_TABLE_NAME = 'doctors' THEN
    v_summary := CASE TG_OP
      WHEN 'INSERT' THEN 'Added doctor ' || NEW.full_name || ' (' || NEW.department || ')'
      WHEN 'UPDATE' THEN 'Updated doctor profile for ' || NEW.full_name
      ELSE 'Removed doctor ' || OLD.full_name
    END;
  ELSE
    v_summary := TG_OP || ' on ' || TG_TABLE_NAME;
  END IF;

  INSERT INTO public.audit_logs (
    actor_id,
    actor_email,
    actor_role,
    action,
    entity_type,
    entity_id,
    patient_id,
    summary
  ) VALUES (
    v_actor_id,
    COALESCE(v_email, 'system@medicore.local'),
    COALESCE(v_role, 'system'),
    v_action,
    TG_TABLE_NAME,
    v_entity_id,
    v_patient_id,
    v_summary
  );

  RETURN COALESCE(NEW, OLD);
END;
$$;

DROP TRIGGER IF EXISTS trg_audit_patients ON patients;
CREATE TRIGGER trg_audit_patients
  AFTER INSERT OR UPDATE OR DELETE ON patients
  FOR EACH ROW EXECUTE FUNCTION write_audit_log();

DROP TRIGGER IF EXISTS trg_audit_appointments ON appointments;
CREATE TRIGGER trg_audit_appointments
  AFTER INSERT OR UPDATE OR DELETE ON appointments
  FOR EACH ROW EXECUTE FUNCTION write_audit_log();

DROP TRIGGER IF EXISTS trg_audit_medical_records ON medical_records;
CREATE TRIGGER trg_audit_medical_records
  AFTER INSERT OR UPDATE OR DELETE ON medical_records
  FOR EACH ROW EXECUTE FUNCTION write_audit_log();

DROP TRIGGER IF EXISTS trg_audit_vitals ON vitals;
CREATE TRIGGER trg_audit_vitals
  AFTER INSERT OR UPDATE ON vitals
  FOR EACH ROW EXECUTE FUNCTION write_audit_log();

DROP TRIGGER IF EXISTS trg_audit_prescriptions ON prescriptions;
CREATE TRIGGER trg_audit_prescriptions
  AFTER INSERT OR UPDATE ON prescriptions
  FOR EACH ROW EXECUTE FUNCTION write_audit_log();

DROP TRIGGER IF EXISTS trg_audit_admissions ON admissions;
CREATE TRIGGER trg_audit_admissions
  AFTER INSERT OR UPDATE OR DELETE ON admissions
  FOR EACH ROW EXECUTE FUNCTION write_audit_log();

DROP TRIGGER IF EXISTS trg_audit_doctors ON doctors;
CREATE TRIGGER trg_audit_doctors
  AFTER INSERT OR UPDATE OR DELETE ON doctors
  FOR EACH ROW EXECUTE FUNCTION write_audit_log();
