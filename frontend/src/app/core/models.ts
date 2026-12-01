/*
 * Types that mirror the backend contract (field names exactly as in the API).
 * Source of truth: Swagger at http://localhost:8080/swagger-ui.html
 */

// ---------- Auth (/api/v1/auth) ----------
export interface LoginRequest {
  email: string;
  password: string;
}

export interface LoginResponse {
  token: string;
  tokenType: string;
  expiresIn: number; // seconds
}

export interface RegisterRequest {
  name: string;
  email: string;
  cpf: string;
  password: string;
}

export interface DoctorResponse {
  id: number;
  name: string;
  email: string;
  cpf: string;
}

/** Data read from the JWT: sub = doctor id, plus the name and email claims. */
export interface LoggedDoctor {
  id: string;
  name: string;
  email: string;
}

// ---------- Patients (/api/v1/patients) ----------
export interface Address {
  street: string;
  city: string;
  state: string;
}

export interface PatientRequest {
  name: string;
  birthDate: string; // yyyy-MM-dd
  address: Address;
  /** Always sent, also when editing: if missing, the API saves it as false. */
  transferredFromAnotherHospital: boolean;
}

export interface Patient {
  id: number;
  name: string;
  birthDate: string; // yyyy-MM-dd
  address: Address;
  transferredFromAnotherHospital: boolean;
}

// ---------- Address lookup (/api/v1/addresses/cep/{cep}) ----------
export interface AddressLookup {
  cep: string; // digits only
  street: string; // may be empty (city-wide CEP)
  neighborhood: string; // not part of the patient address in the API
  city: string;
  state: string;
}

// ---------- Triages ----------
export interface TriageRequest {
  systolicPressure: number;
  diastolicPressure: number;
  glucoseMgDl: number;
  fasting: boolean;
  diabetes: boolean;
  hypertension: boolean;
  cardiovascularDisease: boolean;
  kidneyDisease: boolean;
  obesity: boolean;
  notes: string | null;
}

export interface Triage {
  id: number;
  patientId: number;
  patientName: string;
  doctorId: number;
  doctorName: string;
  triagedAt: string; // local date-time, no time zone
  ageAtTriage: number;
  systolicPressure: number;
  diastolicPressure: number;
  glucoseMgDl: number;
  fasting: boolean;
  diabetes: boolean;
  hypertension: boolean;
  cardiovascularDisease: boolean;
  kidneyDisease: boolean;
  obesity: boolean;
  notes: string | null;

  // Risk classification, computed by the server when the triage is created.
  // Triages created before the risk engine existed may have these empty (null or []).
  riskLevel: RiskLevel | null;
  riskScore: number | null;
  riskReasons: string[] | null; // in English, e.g. "Stage 1 hypertension range (150/95 mmHg)"
  referral: Referral | null;
}

export type RiskLevel = 'LOW' | 'MODERATE' | 'HIGH' | 'CRITICAL';

export type Referral =
  | 'PRIMARY_CARE_ROUTINE'
  | 'PRIMARY_CARE_PRIORITY'
  | 'SPECIALIST_VIA_REGULATION'
  | 'EMERGENCY_CARE';

// ---------- Dashboard (/api/v1/dashboard/summary) ----------
export interface DashboardSummary {
  date: string; // today, yyyy-MM-dd
  triagedToday: number;
  critical: number;
  high: number;
  moderate: number;
  low: number;
}

// ---------- Built by the front end (no endpoint for this yet) ----------
/** A patient with their latest triage (null if never triaged). */
export interface PatientWithLatestTriage {
  patient: Patient;
  latest: Triage | null;
}

// ---------- Errors (ProblemDetail) ----------
export interface ProblemDetail {
  title?: string;
  status?: number;
  detail?: string;
  errors?: Record<string, string>; // only on 400 validation errors: {field: message}
}
