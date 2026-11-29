import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, forkJoin, map, of, switchMap } from 'rxjs';
import { environment } from '../../environments/environment';
import { PatientService } from './patient.service';
import { TriageService } from './triage.service';
import { DashboardSummary, PatientWithLatestTriage, RiskLevel } from './models';

/** Data for the home page and the patient list. */
@Injectable({ providedIn: 'root' })
export class DashboardService {
  private readonly http = inject(HttpClient);
  private readonly patientService = inject(PatientService);
  private readonly triageService = inject(TriageService);

  /** GET /api/v1/dashboard/summary: triages done today, split by risk level. */
  getSummary(): Observable<DashboardSummary> {
    return this.http.get<DashboardSummary>(`${environment.apiUrl}/api/v1/dashboard/summary`);
  }

  /**
   * Every patient with their latest triage, most severe first.
   *
   * The API has no endpoint for this yet, so it is built here: one request for
   * the patients plus one per patient for their triages. Fine for a demo; the
   * backend should offer it in a single call (see README, "Pedidos ao backend").
   */
  getPatientsWithLatestTriage(): Observable<PatientWithLatestTriage[]> {
    return this.patientService.search().pipe(
      switchMap((patients) =>
        patients.length === 0
          ? of([])
          : forkJoin(
              patients.map((patient) =>
                this.triageService
                  .listByPatient(patient.id)
                  // The API returns the history most recent first.
                  .pipe(map((triages) => ({ patient, latest: triages[0] ?? null }))),
              ),
            ),
      ),
      map((list) => [...list].sort(byPriority)),
    );
  }
}

const LEVEL_WEIGHT: Record<RiskLevel, number> = { CRITICAL: 4, HIGH: 3, MODERATE: 2, LOW: 1 };

/**
 * Sort order: most severe level first, then highest score, then name.
 * Patients whose latest triage has no classification come next, and never-triaged ones last.
 */
export function byPriority(a: PatientWithLatestTriage, b: PatientWithLatestTriage): number {
  const weight = (x: PatientWithLatestTriage) => {
    if (!x.latest) return -2;
    if (!x.latest.riskLevel) return -1;
    return LEVEL_WEIGHT[x.latest.riskLevel] * 1000 + (x.latest.riskScore ?? 0);
  };
  return weight(b) - weight(a) || a.patient.name.localeCompare(b.patient.name);
}
