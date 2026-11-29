import { Injectable, inject } from '@angular/core';
import { Observable, forkJoin, map, of, switchMap } from 'rxjs';
import { PatientService } from './patient.service';
import { TriageService } from './triage.service';
import {
  Dashboard,
  PatientRisk,
  RiskAssessment,
  RiskLevel,
  Triage,
} from './models';

/*
 * ======================================================================
 *  SIMULATED DATA — this is the only file to change when the backend
 *  delivers the risk classification and the home summary.
 *
 *  Today the backend does not have these endpoints yet, so:
 *   - assess()        classifies a triage here in the browser, with the rules below;
 *   - getPatientRisks() and getDashboard() read the REAL patients and triages
 *     from the API and add the simulated classification on top.
 *
 *  getPatientRisks() makes one request per patient (to get their triages).
 *  That is fine for a demo, but the real backend should give this in one call.
 *
 *  When the real endpoints exist, replace the body of these methods with
 *  HttpClient calls. The components only see these methods, so none of them
 *  needs to change.
 *
 *  The thresholds are teaching examples, adapted from the prototype's
 *  riskEngine.js. They are NOT a validated clinical protocol.
 * ======================================================================
 */
@Injectable({ providedIn: 'root' })
export class RiskService {
  private readonly patientService = inject(PatientService);
  private readonly triageService = inject(TriageService);

  /** Risk classification of one triage. */
  assess(triage: Triage): Observable<RiskAssessment> {
    return of(classifyTriage(triage));
  }

  /**
   * Live preview while the doctor fills in the triage form (before saving).
   * The official result is the one shown after saving, from assess().
   */
  preview(data: TriageData): RiskAssessment {
    return classifyTriage(data);
  }

  /** Every patient with their latest triage and risk, most severe first. */
  getPatientRisks(): Observable<PatientRisk[]> {
    return this.loadAll().pipe(map((all) => all.map((x) => x.item).sort(byPriority)));
  }

  /** Numbers and charts for the home page. */
  getDashboard(): Observable<Dashboard> {
    return this.loadAll().pipe(map((all) => buildDashboard(all)));
  }

  /** Loads all patients and, for each one, their triage history. */
  private loadAll(): Observable<{ item: PatientRisk; triages: Triage[] }[]> {
    return this.patientService.search().pipe(
      switchMap((patients) =>
        patients.length === 0
          ? of([])
          : forkJoin(
              patients.map((patient) =>
                this.triageService.listByPatient(patient.id).pipe(
                  map((triages) => {
                    const latest = triages[0] ?? null; // API returns most recent first
                    const risk = latest ? classifyTriage(latest) : null;
                    return { item: { patient, latest, risk }, triages };
                  }),
                ),
              ),
            ),
      ),
    );
  }
}

// ---------------------------------------------------------------------------
// Dashboard helpers
// ---------------------------------------------------------------------------

const LEVEL_WEIGHT: Record<RiskLevel, number> = { Critical: 4, High: 3, Moderate: 2, Low: 1 };

/** Most severe level first, then highest score; never-triaged patients at the end. */
function byPriority(a: PatientRisk, b: PatientRisk): number {
  const weight = (x: PatientRisk) => (x.risk ? LEVEL_WEIGHT[x.risk.level] * 100 + x.risk.score : -1);
  return weight(b) - weight(a) || a.patient.name.localeCompare(b.patient.name);
}

function isToday(localDateTime: string): boolean {
  const d = new Date(localDateTime);
  const now = new Date();
  return d.toDateString() === now.toDateString();
}

function average(values: number[]): number | null {
  return values.length ? Math.round(values.reduce((s, v) => s + v, 0) / values.length) : null;
}

function buildDashboard(all: { item: PatientRisk; triages: Triage[] }[]): Dashboard {
  const items = all.map((x) => x.item);
  const triaged = items.filter((x) => x.latest && x.risk);
  const allTriages = all.flatMap((x) => x.triages);

  const counts: Record<RiskLevel, number> = { Critical: 0, High: 0, Moderate: 0, Low: 0 };
  triaged.forEach((x) => counts[x.risk!.level]++);

  // Monthly averages of every triage in the last 6 months (oldest month first)
  const months = Array.from({ length: 6 }, (_, i) => {
    const d = new Date();
    d.setDate(1);
    d.setMonth(d.getMonth() - (5 - i));
    return d;
  });
  const inMonth = (m: Date) =>
    allTriages.filter((t) => {
      const d = new Date(t.triagedAt);
      return d.getFullYear() === m.getFullYear() && d.getMonth() === m.getMonth();
    });

  return {
    triagedToday: allTriages.filter((t) => isToday(t.triagedAt)).length,
    counts,
    totalPatients: items.length,
    triagedPatients: triaged.length,
    bpAboveTarget: triaged.filter(
      (x) => x.latest!.systolicPressure >= 140 || x.latest!.diastolicPressure >= 90,
    ).length,
    highGlucose: triaged.filter((x) => x.latest!.glucoseMgDl >= (x.latest!.fasting ? 126 : 200)).length,
    priority: [...triaged].sort(byPriority),
    monthly: {
      labels: months.map((m) => m.toLocaleDateString('pt-BR', { month: 'short' }).replace('.', '')),
      systolic: months.map((m) => average(inMonth(m).map((t) => t.systolicPressure))),
      diastolic: months.map((m) => average(inMonth(m).map((t) => t.diastolicPressure))),
      glucose: months.map((m) => average(inMonth(m).map((t) => t.glucoseMgDl))),
    },
  };
}

// ---------------------------------------------------------------------------
// Classification rules
// ---------------------------------------------------------------------------

/** Fields the rules need (a subset of Triage), so the rules are easy to test. */
export type TriageData = Pick<
  Triage,
  | 'systolicPressure'
  | 'diastolicPressure'
  | 'glucoseMgDl'
  | 'fasting'
  | 'diabetes'
  | 'hypertension'
  | 'cardiovascularDisease'
  | 'kidneyDisease'
  | 'obesity'
  | 'ageAtTriage'
>;

const REFERRAL: Record<RiskLevel, string> = {
  Critical: 'Encaminhar à emergência imediatamente (pronto atendimento / SAMU 192).',
  High: 'Encaminhar ao especialista (cardiologia, endocrinologia ou nefrologia) com prioridade, em até 7 dias.',
  Moderate: 'Acompanhar na atenção primária: ajustar o tratamento e reavaliar em 30 dias.',
  Low: 'Manter o acompanhamento de rotina na atenção primária, com reavaliação em 6 meses.',
};

/**
 * Scoring rules:
 * - alarm signs (hypertensive or glycemic crisis) make the triage Critical right away;
 * - otherwise each finding adds points, and the total decides the level:
 *   0–2 Low · 3–5 Moderate · 6 or more High.
 */
export function classifyTriage(t: TriageData): RiskAssessment {
  const reasons: string[] = [];
  let score = 0;
  let critical = false;
  const add = (points: number, reason: string) => {
    score += points;
    reasons.push(reason);
  };

  // Blood pressure
  const sys = t.systolicPressure;
  const dia = t.diastolicPressure;
  if (sys >= 180 || dia >= 120) {
    critical = true;
    add(5, `Pressão ${sys}/${dia} mmHg: possível crise hipertensiva (≥ 180/120)`);
  } else if (sys >= 160 || dia >= 100) {
    add(3, `Pressão ${sys}/${dia} mmHg: hipertensão estágio 2 (≥ 160/100)`);
  } else if (sys >= 140 || dia >= 90) {
    add(2, `Pressão ${sys}/${dia} mmHg: hipertensão estágio 1 (≥ 140/90)`);
  } else if (sys >= 130 || dia >= 85) {
    add(1, `Pressão ${sys}/${dia} mmHg: pré-hipertensão (≥ 130/85)`);
  }

  // Blood glucose (fasting and random have different limits)
  const g = t.glucoseMgDl;
  const kind = t.fasting ? 'em jejum' : 'casual';
  if (g < 54) {
    critical = true;
    add(5, `Glicemia ${g} mg/dL: hipoglicemia grave (< 54)`);
  } else if (g >= 300) {
    critical = true;
    add(5, `Glicemia ${g} mg/dL: possível crise hiperglicêmica (≥ 300)`);
  } else if (g < 70) {
    add(3, `Glicemia ${g} mg/dL: hipoglicemia (< 70)`);
  } else if (t.fasting && g >= 200) {
    add(3, `Glicemia ${kind} ${g} mg/dL: muito elevada (≥ 200)`);
  } else if (t.fasting && g >= 126) {
    add(2, `Glicemia ${kind} ${g} mg/dL: compatível com diabetes (≥ 126)`);
  } else if (t.fasting && g >= 100) {
    add(1, `Glicemia ${kind} ${g} mg/dL: glicemia alterada (≥ 100)`);
  } else if (!t.fasting && g >= 200) {
    add(2, `Glicemia ${kind} ${g} mg/dL: elevada (≥ 200)`);
  } else if (!t.fasting && g >= 140) {
    add(1, `Glicemia ${kind} ${g} mg/dL: acima do esperado (≥ 140)`);
  }

  // Comorbidities and age
  if (t.cardiovascularDisease) add(2, 'Doença cardiovascular');
  if (t.kidneyDisease) add(2, 'Doença renal');
  if (t.diabetes) add(1, 'Diabetes diagnosticado');
  if (t.hypertension) add(1, 'Hipertensão diagnosticada');
  if (t.obesity) add(1, 'Obesidade');
  if (t.ageAtTriage >= 65) add(1, `Idade ${t.ageAtTriage} anos (≥ 65)`);

  const level: RiskLevel = critical ? 'Critical' : score >= 6 ? 'High' : score >= 3 ? 'Moderate' : 'Low';
  if (reasons.length === 0) {
    reasons.push('Pressão e glicemia dentro do esperado, sem comorbidades registradas');
  }
  return { level, score, reasons, referral: REFERRAL[level] };
}
