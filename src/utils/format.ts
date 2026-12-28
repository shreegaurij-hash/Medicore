import { format, parseISO, differenceInYears, isValid } from "date-fns";

export function formatDate(value: string | null | undefined, pattern = "MMM d, yyyy"): string {
  if (!value) return "—";
  const date = typeof value === "string" ? parseISO(value) : value;
  if (!isValid(date)) return "—";
  return format(date, pattern);
}

export function formatDateTime(value: string | null | undefined): string {
  if (!value) return "—";
  const date = parseISO(value);
  if (!isValid(date)) return "—";
  return format(date, "MMM d, yyyy · HH:mm");
}

export function formatTime(time: string | null | undefined): string {
  if (!time) return "—";
  const [hStr, mStr] = time.split(":");
  const h = Number(hStr);
  const m = Number(mStr);
  if (Number.isNaN(h) || Number.isNaN(m)) return time;
  const suffix = h >= 12 ? "PM" : "AM";
  const hour12 = h % 12 === 0 ? 12 : h % 12;
  return `${hour12}:${String(m).padStart(2, "0")} ${suffix}`;
}

export function getAge(dob: string | null | undefined): number | null {
  if (!dob) return null;
  const date = parseISO(dob);
  if (!isValid(date)) return null;
  return differenceInYears(new Date(), date);
}

export function getInitials(name: string | null | undefined): string {
  if (!name) return "MC";
  const cleaned = name.replace(/^Dr\.\s+/i, "").trim();
  const parts = cleaned.split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "MC";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export function formatCurrency(amount: number | string | null | undefined): string {
  const num = Number(amount ?? 0);
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  }).format(Number.isFinite(num) ? num : 0);
}

export function formatINR(amount: number | string | null | undefined): string {
  const num = Number(amount ?? 0);
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(Number.isFinite(num) ? num : 0);
}

export function extractErrorMessage(err: unknown, fallback = "An unexpected error occurred."): string {
  if (!err) return fallback;
  if (typeof err === "string") return err;
  if (typeof err === "object") {
    const record = err as { message?: string; details?: string; code?: string; hint?: string };
    if (record.code === "23505") {
      if (record.message?.includes("uq_appointments_active_slot")) {
        return "Scheduling conflict: this doctor already has an appointment booked for that time slot.";
      }
      if (record.message?.includes("uq_admissions_active_bed")) {
        return "Bed conflict: this bed is already occupied by an admitted patient.";
      }
      if (record.message?.includes("uq_admissions_active_patient")) {
        return "This patient already has an active admission. Discharge or transfer them first.";
      }
      if (record.message?.includes("email")) {
        return "A record with this email address already exists.";
      }
      return "A duplicate record already exists. Please verify your entries.";
    }
    if (record.code === "23P01") {
      return record.message ?? "Conflict detected with an existing schedule or bed assignment.";
    }
    if (record.code === "42501") {
      return "You do not have permission to perform this action with your current role.";
    }
    if (record.message) return record.message;
  }
  return fallback;
}

export function checkAllergyMatch(medicationName: string, knownAllergies: string[]): string[] {
  const med = medicationName.trim().toLowerCase();
  if (!med || knownAllergies.length === 0) return [];
  const matches: string[] = [];

  const keywordGroups: Record<string, string[]> = {
    penicillin: ["penicillin", "amoxicillin", "ampicillin", "augmentin", "piperacillin"],
    amoxicillin: ["amoxicillin", "penicillin", "augmentin", "ampicillin"],
    sulfa: ["sulfa", "sulfamethoxazole", "bactrim", "sulfasalazine", "furosemide"],
    aspirin: ["aspirin", "salicylate", "acetylsalicylic", "bayer"],
    nsaid: ["nsaid", "ibuprofen", "naproxen", "diclofenac", "ketorolac", "aspirin", "celecoxib"],
    ibuprofen: ["ibuprofen", "advil", "motrin", "naproxen", "nsaid"],
    codeine: ["codeine", "morphine", "oxycodone", "hydrocodone", "tramadol"],
    cephalexin: ["cephalexin", "ceftriaxone", "cefuroxime", "keflex", "cefazolin"],
    "ace inhibitor": ["lisinopril", "enalapril", "ramipril", "captopril", "benazepril", "ace"],
  };

  for (const allergy of knownAllergies) {
    const al = allergy.trim().toLowerCase();
    if (!al) continue;
    if (med.includes(al) || al.includes(med)) {
      matches.push(allergy);
      continue;
    }
    for (const [key, group] of Object.entries(keywordGroups)) {
      if (al.includes(key) && group.some((token) => med.includes(token))) {
        matches.push(allergy);
        break;
      }
    }
  }

  return Array.from(new Set(matches));
}
