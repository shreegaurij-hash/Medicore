-- MediCore Hospital Management System
-- Synthetic Seed Data (Fictional test records only)
-- Idempotent where possible; run after migrations 0001 and 0002.

-- ============================================================================
-- 1. DOCTORS (8 realistic fictional specialists)
-- ============================================================================
INSERT INTO doctors (
  id, doctor_number, full_name, specialization, department, phone, email,
  consultation_fee, years_of_experience, availability, working_days, license_number, bio
) VALUES
  ('10000000-0000-0000-0000-000000000001', 'DOC-0201', 'Dr. Priya Rao', 'Interventional Cardiology', 'Cardiology', '+1-555-0101', 'p.rao@medicore.test', 220.00, 14, 'available', ARRAY['Mon','Tue','Wed','Thu','Fri'], 'MD-CA-48291', 'Specializes in preventive cardiology, heart failure management, and non-invasive diagnostics.'),
  ('10000000-0000-0000-0000-000000000002', 'DOC-0202', 'Dr. Arjun Nair', 'Neurology & Stroke Care', 'Neurology', '+1-555-0102', 'a.nair@medicore.test', 240.00, 11, 'in_consultation', ARRAY['Mon','Tue','Thu','Fri'], 'MD-CA-51903', 'Focuses on migraine disorders, epilepsy, and acute cerebrovascular care.'),
  ('10000000-0000-0000-0000-000000000003', 'DOC-0203', 'Dr. Kavitha Reddy', 'General Pediatrics', 'Pediatrics', '+1-555-0103', 'k.reddy@medicore.test', 145.00, 9, 'available', ARRAY['Mon','Tue','Wed','Fri'], 'MD-CA-60214', 'Provides comprehensive newborn, childhood, and adolescent preventive and acute care.'),
  ('10000000-0000-0000-0000-000000000004', 'DOC-0204', 'Dr. Vikram Shetty', 'Orthopedic Surgery', 'Orthopedics', '+1-555-0104', 'v.shetty@medicore.test', 260.00, 16, 'on_duty', ARRAY['Mon','Wed','Thu','Fri'], 'MD-CA-44108', 'Experienced in joint preservation, sports injuries, and trauma reconstruction.'),
  ('10000000-0000-0000-0000-000000000005', 'DOC-0205', 'Dr. Meera Iyer', 'Internal Medicine', 'Internal Medicine', '+1-555-0105', 'm.iyer@medicore.test', 160.00, 12, 'available', ARRAY['Mon','Tue','Wed','Thu'], 'MD-CA-49772', 'Manages complex chronic conditions including diabetes, hypertension, and thyroid disease.'),
  ('10000000-0000-0000-0000-000000000006', 'DOC-0206', 'Dr. Anil Kulkarni', 'Emergency Medicine', 'Emergency', '+1-555-0106', 'a.kulkarni@medicore.test', 195.00, 8, 'on_duty', ARRAY['Tue','Wed','Thu','Sat','Sun'], 'MD-CA-63850', 'Board-certified emergency physician leading acute triage and stabilization.'),
  ('10000000-0000-0000-0000-000000000007', 'DOC-0207', 'Dr. Neha Deshmukh', 'Pulmonology & Critical Care', 'Pulmonology', '+1-555-0107', 'n.deshmukh@medicore.test', 210.00, 10, 'available', ARRAY['Mon','Tue','Thu','Fri'], 'MD-CA-57411', 'Treats asthma, COPD, sleep apnea, and ICU respiratory management.'),
  ('10000000-0000-0000-0000-000000000008', 'DOC-0208', 'Dr. Rajesh Menon', 'Clinical Dermatology', 'Dermatology', '+1-555-0108', 'r.menon@medicore.test', 175.00, 7, 'on_leave', ARRAY['Mon','Wed','Fri'], 'MD-CA-66129', 'Specializes in inflammatory skin disorders, allergy patch testing, and surgical dermatology.')
ON CONFLICT (id) DO NOTHING;

-- ============================================================================
-- 2. PATIENTS (20 realistic fictional patients)
-- ============================================================================
INSERT INTO patients (
  id, patient_number, full_name, date_of_birth, gender, blood_group, phone, email,
  address, emergency_contact_name, emergency_contact_phone, known_allergies,
  chronic_conditions, registration_date
) VALUES
  ('20000000-0000-0000-0000-000000000001', 'PAT-01001', 'Ananya Sharma', '1984-03-14', 'female', 'A+', '+1-555-1001', 'ananya.sharma@example.test', '412 Oakwood Ave, Apt 4B', 'Rahul Sharma', '+1-555-2001', ARRAY['Penicillin'], 'Hypertension', CURRENT_DATE - 165),
  ('20000000-0000-0000-0000-000000000002', 'PAT-01002', 'Aarav Reddy', '1976-09-22', 'male', 'O+', '+1-555-1002', 'aarav.reddy@example.test', '88 Pine Ridge Rd', 'Divya Reddy', '+1-555-2002', ARRAY['Sulfa drugs'], 'Type 2 Diabetes', CURRENT_DATE - 148),
  ('20000000-0000-0000-0000-000000000003', 'PAT-01003', 'Diya Patel', '1993-11-05', 'female', 'B+', '+1-555-1003', 'diya.patel@example.test', '1903 Maple St', 'Rohan Patel', '+1-555-2003', ARRAY[]::TEXT[], 'Mild asthma', CURRENT_DATE - 132),
  ('20000000-0000-0000-0000-000000000004', 'PAT-01004', 'Arjun Rao', '1961-01-30', 'male', 'AB-', '+1-555-1004', 'arjun.rao@example.test', '275 Harbor View Dr', 'Sunita Rao', '+1-555-2004', ARRAY['Aspirin', 'NSAIDs'], 'Atrial fibrillation', CURRENT_DATE - 120),
  ('20000000-0000-0000-0000-000000000005', 'PAT-01005', 'Meera Nair', '2018-06-12', 'female', 'O-', '+1-555-1005', 'parent.nair@example.test', '604 Birch Ln', 'Karthik Nair', '+1-555-2005', ARRAY['Peanuts'], 'None', CURRENT_DATE - 108),
  ('20000000-0000-0000-0000-000000000006', 'PAT-01006', 'Rohan Kulkarni', '1989-08-19', 'male', 'A-', '+1-555-1006', 'rohan.kulkarni@example.test', '715 Cedar St', 'Pooja Kulkarni', '+1-555-2006', ARRAY['Latex'], 'Seasonal allergies', CURRENT_DATE - 95),
  ('20000000-0000-0000-0000-000000000007', 'PAT-01007', 'Kavya Iyer', '1972-12-03', 'female', 'B-', '+1-555-1007', 'kavya.iyer@example.test', '1422 Willow Way', 'Suresh Iyer', '+1-555-2007', ARRAY['Iodine contrast'], 'Hypothyroidism', CURRENT_DATE - 86),
  ('20000000-0000-0000-0000-000000000008', 'PAT-01008', 'Ishaan Verma', '1997-04-27', 'male', 'O+', '+1-555-1008', 'ishaan.verma@example.test', '309 Elm Court', 'Nisha Verma', '+1-555-2008', ARRAY[]::TEXT[], 'None', CURRENT_DATE - 74),
  ('20000000-0000-0000-0000-000000000009', 'PAT-01009', 'Sneha Shetty', '1981-07-11', 'female', 'AB+', '+1-555-1009', 'sneha.shetty@example.test', '521 Sycamore Blvd', 'Kiran Shetty', '+1-555-2009', ARRAY['Amoxicillin'], 'Migraine disorder', CURRENT_DATE - 62),
  ('20000000-0000-0000-0000-000000000010', 'PAT-01010', 'Ramesh Joshi', '1954-10-08', 'male', 'A+', '+1-555-1010', 'ramesh.joshi@example.test', '991 Highland Ter', 'Savita Joshi', '+1-555-2010', ARRAY['Codeine'], 'COPD, Osteoarthritis', CURRENT_DATE - 55),
  ('20000000-0000-0000-0000-000000000011', 'PAT-01011', 'Aditi Gupta', '1991-02-15', 'female', 'O+', '+1-555-1011', 'aditi.gupta@example.test', '118 Riverfront Pl', 'Vivek Gupta', '+1-555-2011', ARRAY[]::TEXT[], 'Iron deficiency anemia', CURRENT_DATE - 44),
  ('20000000-0000-0000-0000-000000000012', 'PAT-01012', 'Aditya Menon', '1968-05-23', 'male', 'B+', '+1-555-1012', 'aditya.menon@example.test', '842 Summit Ave', 'Rekha Menon', '+1-555-2012', ARRAY['ACE inhibitors'], 'Coronary artery disease', CURRENT_DATE - 38),
  ('20000000-0000-0000-0000-000000000013', 'PAT-01013', 'Nandini Bhat', '2001-09-09', 'female', 'A+', '+1-555-1013', 'nandini.bhat@example.test', '205 Magnolia Dr', 'Mohan Bhat', '+1-555-2013', ARRAY[]::TEXT[], 'Eczema', CURRENT_DATE - 31),
  ('20000000-0000-0000-0000-000000000014', 'PAT-01014', 'Siddharth Hegde', '1986-11-29', 'male', 'O-', '+1-555-1014', 'siddharth.hegde@example.test', '460 Fairview Rd', 'Anjali Hegde', '+1-555-2014', ARRAY['Shellfish'], 'None', CURRENT_DATE - 26),
  ('20000000-0000-0000-0000-000000000015', 'PAT-01015', 'Shruti Chatterjee', '1979-01-17', 'female', 'A-', '+1-555-1015', 'shruti.chatterjee@example.test', '734 Meadow Creek Ct', 'Subhash Chatterjee', '+1-555-2015', ARRAY['Cephalexin'], 'Rheumatoid arthritis', CURRENT_DATE - 19),
  ('20000000-0000-0000-0000-000000000016', 'PAT-01016', 'Vihaan Kapoor', '2014-08-04', 'male', 'O+', '+1-555-1016', 'family.kapoor@example.test', '387 Orchard St', 'Ritu Kapoor', '+1-555-2016', ARRAY[]::TEXT[], 'Mild asthma', CURRENT_DATE - 14),
  ('20000000-0000-0000-0000-000000000017', 'PAT-01017', 'Aisha Khan', '1995-12-21', 'female', 'B+', '+1-555-1017', 'aisha.khan@example.test', '1510 Linden Ave', 'Imran Khan', '+1-555-2017', ARRAY['Ibuprofen'], 'None', CURRENT_DATE - 9),
  ('20000000-0000-0000-0000-000000000018', 'PAT-01018', 'Manoj Deshpande', '1965-03-02', 'male', 'AB+', '+1-555-1018', 'manoj.deshpande@example.test', '629 Chestnut Hill', 'Vandana Deshpande', '+1-555-2018', ARRAY[]::TEXT[], 'Hyperlipidemia', CURRENT_DATE - 6),
  ('20000000-0000-0000-0000-000000000019', 'PAT-01019', 'Tanvi Mukherjee', '1990-07-28', 'female', 'O+', '+1-555-1019', 'tanvi.mukherjee@example.test', '214 Beacon St', 'Debasis Mukherjee', '+1-555-2019', ARRAY['Penicillin', 'Latex'], 'None', CURRENT_DATE - 3),
  ('20000000-0000-0000-0000-000000000020', 'PAT-01020', 'Prakash Subramanian', '1974-04-10', 'male', 'A+', '+1-555-1020', 'prakash.subramanian@example.test', '802 Greenway Dr', 'Lakshmi Subramanian', '+1-555-2020', ARRAY[]::TEXT[], 'Sleep apnea', CURRENT_DATE - 1)
ON CONFLICT (id) DO NOTHING;

-- ============================================================================
-- 3. WARDS & BEDS (6 wards, 24 beds)
-- ============================================================================
INSERT INTO beds (id, ward_name, room_number, bed_number, floor, bed_type, status, daily_rate) VALUES
  -- Intensive Care Unit (4 beds)
  ('30000000-0000-0000-0000-000000000001', 'Intensive Care Unit', 'ICU-101', 'A', 2, 'icu', 'available', 1200.00),
  ('30000000-0000-0000-0000-000000000002', 'Intensive Care Unit', 'ICU-101', 'B', 2, 'icu', 'available', 1200.00),
  ('30000000-0000-0000-0000-000000000003', 'Intensive Care Unit', 'ICU-102', 'A', 2, 'icu', 'available', 1200.00),
  ('30000000-0000-0000-0000-000000000004', 'Intensive Care Unit', 'ICU-102', 'B', 2, 'icu', 'maintenance', 1200.00),
  -- Cardiology Ward (4 beds)
  ('30000000-0000-0000-0000-000000000005', 'Cardiology Ward', 'C-201', 'A', 3, 'private', 'available', 680.00),
  ('30000000-0000-0000-0000-000000000006', 'Cardiology Ward', 'C-202', 'A', 3, 'standard', 'available', 420.00),
  ('30000000-0000-0000-0000-000000000007', 'Cardiology Ward', 'C-202', 'B', 3, 'standard', 'available', 420.00),
  ('30000000-0000-0000-0000-000000000008', 'Cardiology Ward', 'C-203', 'A', 3, 'private', 'cleaning', 680.00),
  -- General Medical Ward (4 beds)
  ('30000000-0000-0000-0000-000000000009', 'General Medical Ward', 'GM-301', 'A', 3, 'standard', 'available', 320.00),
  ('30000000-0000-0000-0000-000000000010', 'General Medical Ward', 'GM-301', 'B', 3, 'standard', 'available', 320.00),
  ('30000000-0000-0000-0000-000000000011', 'General Medical Ward', 'GM-302', 'A', 3, 'standard', 'available', 320.00),
  ('30000000-0000-0000-0000-000000000012', 'General Medical Ward', 'GM-302', 'B', 3, 'standard', 'available', 320.00),
  -- Pediatrics Ward (4 beds)
  ('30000000-0000-0000-0000-000000000013', 'Pediatrics Ward', 'P-401', 'A', 4, 'pediatric', 'available', 360.00),
  ('30000000-0000-0000-0000-000000000014', 'Pediatrics Ward', 'P-401', 'B', 4, 'pediatric', 'available', 360.00),
  ('30000000-0000-0000-0000-000000000015', 'Pediatrics Ward', 'P-402', 'A', 4, 'pediatric', 'available', 360.00),
  ('30000000-0000-0000-0000-000000000016', 'Pediatrics Ward', 'P-402', 'B', 4, 'pediatric', 'available', 360.00),
  -- Orthopedic Ward (4 beds)
  ('30000000-0000-0000-0000-000000000017', 'Orthopedic Ward', 'O-501', 'A', 5, 'standard', 'available', 390.00),
  ('30000000-0000-0000-0000-000000000018', 'Orthopedic Ward', 'O-501', 'B', 5, 'standard', 'available', 390.00),
  ('30000000-0000-0000-0000-000000000019', 'Orthopedic Ward', 'O-502', 'A', 5, 'private', 'available', 610.00),
  ('30000000-0000-0000-0000-000000000020', 'Orthopedic Ward', 'O-502', 'B', 5, 'standard', 'available', 390.00),
  -- Observation & Isolation (4 beds)
  ('30000000-0000-0000-0000-000000000021', 'Observation Ward', 'OB-101', 'A', 1, 'observation', 'available', 450.00),
  ('30000000-0000-0000-0000-000000000022', 'Observation Ward', 'OB-101', 'B', 1, 'observation', 'available', 450.00),
  ('30000000-0000-0000-0000-000000000023', 'Observation Ward', 'IS-102', 'A', 1, 'isolation', 'available', 740.00),
  ('30000000-0000-0000-0000-000000000024', 'Observation Ward', 'IS-102', 'B', 1, 'isolation', 'available', 740.00)
ON CONFLICT (id) DO NOTHING;

-- ============================================================================
-- 4. APPOINTMENTS (15 realistic appointments across past, today & upcoming)
-- ============================================================================
INSERT INTO appointments (
  id, patient_id, doctor_id, appointment_date, start_time, end_time,
  department, reason, status, notes
) VALUES
  ('40000000-0000-0000-0000-000000000001', '20000000-0000-0000-0000-000000000001', '10000000-0000-0000-0000-000000000001', CURRENT_DATE, '09:00', '09:30', 'Cardiology', 'Blood pressure review and ECG follow-up', 'confirmed', 'Bring home BP log'),
  ('40000000-0000-0000-0000-000000000002', '20000000-0000-0000-0000-000000000002', '10000000-0000-0000-0000-000000000005', CURRENT_DATE, '09:30', '10:00', 'Internal Medicine', 'Quarterly HbA1c lab review', 'completed', 'Fasting labs completed'),
  ('40000000-0000-0000-0000-000000000003', '20000000-0000-0000-0000-000000000005', '10000000-0000-0000-0000-000000000003', CURRENT_DATE, '10:30', '11:00', 'Pediatrics', 'Annual wellness check and immunizations', 'confirmed', 'Guardian accompanying'),
  ('40000000-0000-0000-0000-000000000004', '20000000-0000-0000-0000-000000000009', '10000000-0000-0000-0000-000000000002', CURRENT_DATE, '11:30', '12:00', 'Neurology', 'Recurrent aura migraine assessment', 'scheduled', 'Diary reviewed at intake'),
  ('40000000-0000-0000-0000-000000000005', '20000000-0000-0000-0000-000000000014', '10000000-0000-0000-0000-000000000004', CURRENT_DATE, '14:00', '14:30', 'Orthopedics', 'Right knee ACL post-op check', 'scheduled', 'X-ray already on file'),
  ('40000000-0000-0000-0000-000000000006', '20000000-0000-0000-0000-000000000003', '10000000-0000-0000-0000-000000000007', CURRENT_DATE + 1, '09:00', '09:30', 'Pulmonology', 'Spirometry and inhaler adjustment', 'confirmed', NULL),
  ('40000000-0000-0000-0000-000000000007', '20000000-0000-0000-0000-000000000007', '10000000-0000-0000-0000-000000000005', CURRENT_DATE + 1, '10:30', '11:00', 'Internal Medicine', 'Thyroid panel follow-up', 'scheduled', NULL),
  ('40000000-0000-0000-0000-000000000008', '20000000-0000-0000-0000-000000000013', '10000000-0000-0000-0000-000000000008', CURRENT_DATE + 2, '13:00', '13:30', 'Dermatology', 'Persistent eczema flare evaluation', 'scheduled', NULL),
  ('40000000-0000-0000-0000-000000000009', '20000000-0000-0000-0000-000000000016', '10000000-0000-0000-0000-000000000003', CURRENT_DATE + 3, '10:00', '10:30', 'Pediatrics', 'Sports clearance physical', 'confirmed', NULL),
  ('40000000-0000-0000-0000-000000000010', '20000000-0000-0000-0000-000000000018', '10000000-0000-0000-0000-000000000001', CURRENT_DATE + 4, '15:00', '15:30', 'Cardiology', 'Lipid panel and statin titration', 'scheduled', NULL),
  ('40000000-0000-0000-0000-000000000011', '20000000-0000-0000-0000-000000000004', '10000000-0000-0000-0000-000000000001', CURRENT_DATE - 1, '10:00', '10:30', 'Cardiology', 'Palpitations and INR monitoring', 'completed', 'Escalated for observation'),
  ('40000000-0000-0000-0000-000000000012', '20000000-0000-0000-0000-000000000010', '10000000-0000-0000-0000-000000000007', CURRENT_DATE - 2, '11:00', '11:30', 'Pulmonology', 'Shortness of breath evaluation', 'completed', 'Admitted to ward'),
  ('40000000-0000-0000-0000-000000000013', '20000000-0000-0000-0000-000000000011', '10000000-0000-0000-0000-000000000005', CURRENT_DATE - 3, '14:30', '15:00', 'Internal Medicine', 'Fatigue and ferritin recheck', 'completed', NULL),
  ('40000000-0000-0000-0000-000000000014', '20000000-0000-0000-0000-000000000006', '10000000-0000-0000-0000-000000000004', CURRENT_DATE - 4, '09:30', '10:00', 'Orthopedics', 'Lower back pain consultation', 'cancelled', 'Rescheduled due to work travel'),
  ('40000000-0000-0000-0000-000000000015', '20000000-0000-0000-0000-000000000017', '10000000-0000-0000-0000-000000000006', CURRENT_DATE - 5, '16:00', '16:30', 'Emergency', 'Follow-up after minor ankle sprain', 'no_show', 'Left voicemail to reschedule')
ON CONFLICT (id) DO NOTHING;

-- ============================================================================
-- 5. MEDICAL RECORDS (7 clinical records)
-- ============================================================================
INSERT INTO medical_records (
  id, patient_id, doctor_id, appointment_id, record_date, diagnosis, icd10_code,
  symptoms, clinical_notes, treatment_plan, follow_up_date
) VALUES
  ('50000000-0000-0000-0000-000000000001', '20000000-0000-0000-0000-000000000001', '10000000-0000-0000-0000-000000000001', '40000000-0000-0000-0000-000000000001', NOW() - INTERVAL '21 days', 'Essential (primary) hypertension', 'I10', 'Occasional morning headache, mild dizziness', 'BP trending down on current regimen. ECG shows normal sinus rhythm without LVH.', 'Continue Amlodipine 5mg daily; low-sodium diet (<2g/day); log home readings twice weekly.', CURRENT_DATE + 14),
  ('50000000-0000-0000-0000-000000000002', '20000000-0000-0000-0000-000000000002', '10000000-0000-0000-0000-000000000005', '40000000-0000-0000-0000-000000000002', NOW() - INTERVAL '14 days', 'Type 2 diabetes mellitus without complications', 'E11.9', 'Mild polyuria, fatigue after meals', 'HbA1c improved from 7.8% to 7.1%. Foot exam intact bilaterally.', 'Maintain Metformin 1000mg BID with meals; 150 min/week brisk walking.', CURRENT_DATE + 90),
  ('50000000-0000-0000-0000-000000000003', '20000000-0000-0000-0000-000000000004', '10000000-0000-0000-0000-000000000001', '40000000-0000-0000-0000-000000000011', NOW() - INTERVAL '1 day', 'Paroxysmal atrial fibrillation', 'I48.0', 'Palpitations, mild exertional dyspnea', 'Irregularly irregular rhythm on telemetry; rate controlled below 100 bpm.', 'Inpatient telemetry monitoring for 48 hours. Adjust beta-blocker dose per response.', CURRENT_DATE + 7),
  ('50000000-0000-0000-0000-000000000004', '20000000-0000-0000-0000-000000000010', '10000000-0000-0000-0000-000000000007', '40000000-0000-0000-0000-000000000012', NOW() - INTERVAL '2 days', 'COPD with acute exacerbation', 'J44.1', 'Increased wheezing, productive cough, dyspnea', 'Reduced breath sounds at bases with scattered expiratory wheeze. SpO2 91% on room air, improved to 95% on 2L NC.', 'Supplemental O2 to keep SpO2 92-95%, nebulized bronchodilators q4h, oral corticosteroid taper.', CURRENT_DATE + 5),
  ('50000000-0000-0000-0000-000000000005', '20000000-0000-0000-0000-000000000011', '10000000-0000-0000-0000-000000000005', '40000000-0000-0000-0000-000000000013', NOW() - INTERVAL '3 days', 'Iron deficiency anemia', 'D50.9', 'Fatigue, brittle nails, cold intolerance', 'Ferritin 11 ng/mL, Hgb 10.4 g/dL. No GI bleeding symptoms reported.', 'Oral ferrous sulfate 325mg every other day with vitamin C; repeat CBC in 8 weeks.', CURRENT_DATE + 56),
  ('50000000-0000-0000-0000-000000000006', '20000000-0000-0000-0000-000000000009', '10000000-0000-0000-0000-000000000002', '40000000-0000-0000-0000-000000000004', NOW() - INTERVAL '10 days', 'Migraine with aura, not intractable', 'G43.109', 'Visual scintillating scotoma, unilateral throbbing headache', 'Neurological exam completely normal. Triggers include sleep disruption and skipped meals.', 'Abortive sumatriptan PRN at aura onset; magnesium glycinate 400mg nightly.', CURRENT_DATE + 30),
  ('50000000-0000-0000-0000-000000000007', '20000000-0000-0000-0000-000000000012', '10000000-0000-0000-0000-000000000001', NULL, NOW() - INTERVAL '35 days', 'Atherosclerotic heart disease', 'I25.10', 'Stable mild chest tightness on steep incline', 'Exercise stress echo negative for reversible ischemia. Lipid profile improving.', 'Continue Rosuvastatin 20mg daily and low-dose aspirin; avoid ACE inhibitors due to documented allergy.', CURRENT_DATE + 45)
ON CONFLICT (id) DO NOTHING;

-- ============================================================================
-- 6. VITALS
-- ============================================================================
INSERT INTO vitals (
  id, patient_id, medical_record_id, recorded_at, systolic_bp, diastolic_bp,
  heart_rate, temperature_c, oxygen_saturation, respiratory_rate, notes
) VALUES
  ('60000000-0000-0000-0000-000000000001', '20000000-0000-0000-0000-000000000001', '50000000-0000-0000-0000-000000000001', NOW() - INTERVAL '21 days', 142, 88, 76, 36.7, 98, 16, 'Seated right arm'),
  ('60000000-0000-0000-0000-000000000002', '20000000-0000-0000-0000-000000000001', '50000000-0000-0000-0000-000000000001', NOW() - INTERVAL '2 hours', 128, 82, 72, 36.6, 99, 15, 'Morning triage check'),
  ('60000000-0000-0000-0000-000000000003', '20000000-0000-0000-0000-000000000002', '50000000-0000-0000-0000-000000000002', NOW() - INTERVAL '14 days', 132, 84, 78, 36.8, 98, 16, 'Routine clinic vitals'),
  ('60000000-0000-0000-0000-000000000004', '20000000-0000-0000-0000-000000000004', '50000000-0000-0000-0000-000000000003', NOW() - INTERVAL '1 day', 138, 86, 108, 36.9, 96, 19, 'On telemetry admission'),
  ('60000000-0000-0000-0000-000000000005', '20000000-0000-0000-0000-000000000004', '50000000-0000-0000-0000-000000000003', NOW() - INTERVAL '4 hours', 126, 78, 86, 36.7, 97, 16, 'Rate improved after beta-blocker'),
  ('60000000-0000-0000-0000-000000000006', '20000000-0000-0000-0000-000000000010', '50000000-0000-0000-0000-000000000004', NOW() - INTERVAL '2 days', 146, 90, 96, 37.6, 91, 24, 'Initial ED arrival on room air'),
  ('60000000-0000-0000-0000-000000000007', '20000000-0000-0000-0000-000000000010', '50000000-0000-0000-0000-000000000004', NOW() - INTERVAL '3 hours', 130, 80, 82, 37.0, 95, 18, 'Stable on 2L nasal cannula'),
  ('60000000-0000-0000-0000-000000000008', '20000000-0000-0000-0000-000000000011', '50000000-0000-0000-0000-000000000005', NOW() - INTERVAL '3 days', 112, 70, 88, 36.6, 99, 14, 'Mild resting tachycardia'),
  ('60000000-0000-0000-0000-000000000009', '20000000-0000-0000-0000-000000000009', '50000000-0000-0000-0000-000000000006', NOW() - INTERVAL '10 days', 118, 74, 70, 36.5, 99, 15, NULL)
ON CONFLICT (id) DO NOTHING;

-- ============================================================================
-- 7. PRESCRIPTIONS
-- ============================================================================
INSERT INTO prescriptions (
  id, patient_id, doctor_id, medical_record_id, medication_name, dosage,
  frequency, duration, instructions, prescribed_at
) VALUES
  ('70000000-0000-0000-0000-000000000001', '20000000-0000-0000-0000-000000000001', '10000000-0000-0000-0000-000000000001', '50000000-0000-0000-0000-000000000001', 'Amlodipine', '5 mg', 'Once daily', '90 days', 'Take in the morning with or without food.', NOW() - INTERVAL '21 days'),
  ('70000000-0000-0000-0000-000000000002', '20000000-0000-0000-0000-000000000002', '10000000-0000-0000-0000-000000000005', '50000000-0000-0000-0000-000000000002', 'Metformin', '1000 mg', 'Twice daily', '90 days', 'Take with breakfast and dinner to minimize GI upset.', NOW() - INTERVAL '14 days'),
  ('70000000-0000-0000-0000-000000000003', '20000000-0000-0000-0000-000000000004', '10000000-0000-0000-0000-000000000001', '50000000-0000-0000-0000-000000000003', 'Metoprolol Succinate', '50 mg', 'Once daily', '30 days', 'Monitor heart rate and blood pressure daily.', NOW() - INTERVAL '1 day'),
  ('70000000-0000-0000-0000-000000000004', '20000000-0000-0000-0000-000000000010', '10000000-0000-0000-0000-000000000007', '50000000-0000-0000-0000-000000000004', 'Prednisone', '40 mg', 'Once daily', '5 days', 'Short taper course; take with food in the morning.', NOW() - INTERVAL '2 days'),
  ('70000000-0000-0000-0000-000000000005', '20000000-0000-0000-0000-000000000010', '10000000-0000-0000-0000-000000000007', '50000000-0000-0000-0000-000000000004', 'Albuterol Inhaler', '90 mcg/actuation', '2 puffs every 4-6 hours PRN', '30 days', 'Use spacer for optimal delivery.', NOW() - INTERVAL '2 days'),
  ('70000000-0000-0000-0000-000000000006', '20000000-0000-0000-0000-000000000011', '10000000-0000-0000-0000-000000000005', '50000000-0000-0000-0000-000000000005', 'Ferrous Sulfate', '325 mg', 'Every other day', '60 days', 'Pair with vitamin C juice; avoid calcium within 2 hours.', NOW() - INTERVAL '3 days'),
  ('70000000-0000-0000-0000-000000000007', '20000000-0000-0000-0000-000000000009', '10000000-0000-0000-0000-000000000002', '50000000-0000-0000-0000-000000000006', 'Sumatriptan', '50 mg', 'As needed at onset', '10 tablets', 'May repeat once after 2 hours; max 200mg/24h.', NOW() - INTERVAL '10 days'),
  ('70000000-0000-0000-0000-000000000008', '20000000-0000-0000-0000-000000000012', '10000000-0000-0000-0000-000000000001', '50000000-0000-0000-0000-000000000007', 'Rosuvastatin', '20 mg', 'Once daily at bedtime', '90 days', 'Report any unusual muscle aches promptly.', NOW() - INTERVAL '35 days')
ON CONFLICT (id) DO NOTHING;

-- ============================================================================
-- 8. ADMISSIONS (4 currently admitted — triggers automatically mark beds occupied)
-- ============================================================================
INSERT INTO admissions (
  id, patient_id, doctor_id, bed_id, ward_name, admission_date, discharge_date,
  status, reason, discharge_summary
) VALUES
  ('80000000-0000-0000-0000-000000000001', '20000000-0000-0000-0000-000000000004', '10000000-0000-0000-0000-000000000001', '30000000-0000-0000-0000-000000000005', 'Cardiology Ward', NOW() - INTERVAL '1 day', NULL, 'admitted', 'Telemetry monitoring for paroxysmal atrial fibrillation', NULL),
  ('80000000-0000-0000-0000-000000000002', '20000000-0000-0000-0000-000000000010', '10000000-0000-0000-0000-000000000007', '30000000-0000-0000-0000-000000000001', 'Intensive Care Unit', NOW() - INTERVAL '2 days', NULL, 'admitted', 'Acute COPD exacerbation requiring oxygen support', NULL),
  ('80000000-0000-0000-0000-000000000003', '20000000-0000-0000-0000-000000000015', '10000000-0000-0000-0000-000000000004', '30000000-0000-0000-0000-000000000017', 'Orthopedic Ward', NOW() - INTERVAL '3 days', NULL, 'admitted', 'Post-operative recovery following arthroscopic procedure', NULL),
  ('80000000-0000-0000-0000-000000000004', '20000000-0000-0000-0000-000000000020', '10000000-0000-0000-0000-000000000006', '30000000-0000-0000-0000-000000000021', 'Observation Ward', NOW() - INTERVAL '8 hours', NULL, 'admitted', 'Overnight respiratory observation', NULL),
  ('80000000-0000-0000-0000-000000000005', '20000000-0000-0000-0000-000000000008', '10000000-0000-0000-0000-000000000004', '30000000-0000-0000-0000-000000000018', 'Orthopedic Ward', NOW() - INTERVAL '18 days', NOW() - INTERVAL '14 days', 'discharged', 'Clavicle fracture stabilization', 'Discharged in stable condition with physical therapy plan.'),
  ('80000000-0000-0000-0000-000000000006', '20000000-0000-0000-0000-000000000019', '10000000-0000-0000-0000-000000000005', '30000000-0000-0000-0000-000000000009', 'General Medical Ward', NOW() - INTERVAL '12 days', NOW() - INTERVAL '10 days', 'discharged', 'Dehydration and acute viral gastroenteritis', 'Rehydrated orally/IV; tolerating regular diet.')
ON CONFLICT (id) DO NOTHING;

-- Advance sequences past seeded human-readable IDs
SELECT setval('patient_number_seq', GREATEST(1021, (SELECT COALESCE(max(substring(patient_number from 5)::int), 1000) + 1 FROM patients)));
SELECT setval('doctor_number_seq', GREATEST(209, (SELECT COALESCE(max(substring(doctor_number from 5)::int), 200) + 1 FROM doctors)));
