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
}

export interface Patient {
  id: number;
  name: string;
  birthDate: string; // yyyy-MM-dd
  address: Address;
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
}

// ---------- Not in the backend yet (provisional names, served by risk.service.ts) ----------
export type RiskLevel = 'Low' | 'Moderate' | 'High' | 'Critical';

export interface RiskAssessment {
  level: RiskLevel;
  score: number;
  reasons: string[];
  referral: string;
}

export interface DashboardSummary {
  triagedToday: number;
  counts: Record<RiskLevel, number>;
}

/** A patient with their latest triage and its risk (null if never triaged). */
export interface PatientRisk {
  patient: Patient;
  latest: Triage | null;
  risk: RiskAssessment | null;
}

/** Everything the home page shows. */
export interface Dashboard extends DashboardSummary {
  totalPatients: number;
  triagedPatients: number;
  bpAboveTarget: number; // latest triage >= 140/90
  highGlucose: number; // latest triage above the fasting/random limit
  priority: PatientRisk[]; // most severe first
  monthly: { labels: string[]; systolic: (number | null)[]; diastolic: (number | null)[]; glucose: (number | null)[] };
}

// ---------- Errors (ProblemDetail) ----------
export interface ProblemDetail {
  title?: string;
  status?: number;
  detail?: string;
  errors?: Record<string, string>; // only on 400 validation errors: {field: message}
}
