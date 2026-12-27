# MediCore — Hospital Management Web Application

MediCore is a lightweight, realistic Hospital Management Web Application built with **React, TypeScript, Vite, Tailwind CSS, shadcn/ui, Recharts, and Supabase (PostgreSQL + Auth)** for testing interconnected hospital workflows with synthetic data only.

> **Synthetic Testing Environment:** This application is **not** a certified or production-ready clinical system. Use synthetic/fictional data only.

## Features & Modules

- **Dashboard**: Real database-driven KPIs (total patients, doctors, today's appointments, admitted patients, available beds), Recharts visualizations (registration trends & appointment status breakdown), upcoming visits, recent registrations, and live audit feed.
- **Patients**: Full registration, directory with search/filters/sorting, archival & restore, editing, allergy tags, and detailed Patient Profile pages showing appointment, medical record, vitals, prescription, and admission history.
- **Doctors**: Directory cards with department/availability filters, working days, consultation fees, experience, and Admin add/edit dialogs.
- **Appointments**: Table and weekly calendar view, booking, rescheduling, status transitions (`scheduled`, `confirmed`, `completed`, `cancelled`, `no_show`), and **PostgreSQL-enforced conflict prevention** preventing overlapping bookings for the same doctor.
- **Medical Records**: Chronological clinical timeline, diagnosis & ICD-10 coding, symptoms, clinical notes, treatment plans, vitals recording (`BP`, `HR`, `Temp`, `SpO2`, `RR`), and prescriptions with **documented allergy warnings** (checks documented allergies only — does **not** perform comprehensive drug-interaction screening).
- **Admissions & Wards**: Visual ward & bed occupancy grid across 6 wards (24 beds), patient admission, discharge summaries, bed maintenance toggling, and **PostgreSQL-enforced double-allocation protection**.
- **Settings**: User profile preferences persisted in Supabase `profiles`, backend connection status, RBAC matrix overview, and recent audit trail.

## Tech Stack

- React 18 + TypeScript + Vite
- Tailwind CSS + Radix / shadcn/ui
- React Router v6
- React Hook Form + Zod
- Recharts
- Lucide React icons
- Sonner toast notifications
- Supabase PostgreSQL + Supabase Auth (with Row Level Security)

## Project Setup

### 1. Install dependencies
```bash
npm install
```

### 2. Configure Supabase
1. Create a Supabase project (local or cloud).
2. Copy `.env.example` to `.env.local` and fill in your credentials (never put the `service_role` key in frontend env vars):
   ```env
   VITE_SUPABASE_URL=https://your-project-id.supabase.co
   VITE_SUPABASE_ANON_KEY=your-anon-public-key
   ```
3. Run the SQL files in order inside the Supabase SQL Editor (or via `supabase db reset`):
   1. `supabase/migrations/0001_initial_schema.sql` — Tables, enums, sequences, indexes, appointment conflict trigger, and atomic bed-allocation trigger.
   2. `supabase/migrations/0002_rls_and_audit.sql` — Row Level Security policies for all 10 tables and automatic PostgreSQL audit log triggers.
   3. `supabase/seed.sql` — Synthetic dataset (20 patients, 8 doctors, 6 wards / 24 beds, 15 appointments, 7 medical records, 9 vitals entries, 8 prescriptions, and 6 admissions).

### 3. Assign a Staff / Admin Role
New self-registered accounts default to the `patient` role via the `handle_new_user()` trigger for security. To test admin or clinical staff workflows, promote your user in the Supabase SQL Editor:
```sql
UPDATE public.profiles
SET role = 'admin'
WHERE email = 'your-email@example.com';
```
Supported roles: `admin`, `doctor`, `nurse`, `receptionist`, `patient`.

### 4. Run locally
```bash
npm run dev
```

### 5. Build for production
```bash
npm run build
```

## Database Tables

1. `profiles`
2. `patients`
3. `doctors`
4. `beds`
5. `appointments`
6. `medical_records`
7. `vitals`
8. `prescriptions`
9. `admissions`
10. `audit_logs`
