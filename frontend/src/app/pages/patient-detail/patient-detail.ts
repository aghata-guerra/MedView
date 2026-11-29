import { Component, OnInit, computed, inject, input, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { HttpErrorResponse } from '@angular/common/http';
import { forkJoin, map, of, switchMap } from 'rxjs';
import { ApexAxisChartSeries, ApexChart, ChartComponent } from 'ng-apexcharts';
import { PatientService } from '../../core/patient.service';
import { TriageService } from '../../core/triage.service';
import { RiskService } from '../../core/risk.service';
import { errorMessage } from '../../core/api-error';
import { Patient, RiskAssessment, Triage } from '../../core/models';
import { RiskBadge } from '../../shared/risk-badge';
import { ageFrom, formatDate, formatDateTime } from '../../shared/format';
import { BRAND, CHART_BASE, GRID, RISK_COLOR } from '../../shared/chart-theme';

interface HistoryItem {
  triage: Triage;
  risk: RiskAssessment;
}

/** Patient data and triage history (most recent first). */
@Component({
  selector: 'app-patient-detail',
  imports: [RouterLink, RiskBadge, ChartComponent],
  templateUrl: './patient-detail.html',
})
export class PatientDetail implements OnInit {
  private readonly patientService = inject(PatientService);
  private readonly triageService = inject(TriageService);
  private readonly riskService = inject(RiskService);
  private readonly router = inject(Router);

  readonly id = input.required<string>();

  readonly patient = signal<Patient | null>(null);
  readonly history = signal<HistoryItem[]>([]);
  readonly loading = signal(true);
  readonly error = signal('');

  readonly age = ageFrom;
  readonly formatDate = formatDate;
  readonly formatDateTime = formatDateTime;

  ngOnInit(): void {
    const id = Number(this.id());
    this.patientService.getById(id).subscribe({
      next: (patient) => this.patient.set(patient),
      error: (err) => this.error.set(errorMessage(err, 'Paciente não encontrado.')),
    });

    // Loads the triages and asks the risk service for the level of each one.
    this.triageService
      .listByPatient(id)
      .pipe(
        switchMap((triages) =>
          triages.length === 0
            ? of([])
            : forkJoin(
                triages.map((triage) =>
                  this.riskService.assess(triage).pipe(map((risk) => ({ triage, risk }))),
                ),
              ),
        ),
      )
      .subscribe({
        next: (items) => {
          this.history.set(items);
          this.loading.set(false);
        },
        error: (err) => {
          this.loading.set(false);
          this.error.set(errorMessage(err, 'Não foi possível carregar o histórico.'));
        },
      });
  }

  comorbidities(t: Triage): string[] {
    return [
      t.diabetes && 'Diabetes',
      t.hypertension && 'Hipertensão',
      t.cardiovascularDisease && 'Doença cardiovascular',
      t.kidneyDisease && 'Doença renal',
      t.obesity && 'Obesidade',
    ].filter((item): item is string => !!item);
  }

  delete(): void {
    const patient = this.patient();
    if (!patient || !confirm(`Excluir o cadastro de ${patient.name}?`)) return;
    this.patientService.delete(patient.id).subscribe({
      next: () => this.router.navigate(['/patients']),
      error: (err: HttpErrorResponse) =>
        this.error.set(
          err.status === 409
            ? 'Este paciente já tem triagens. O histórico clínico não pode ser apagado.'
            : errorMessage(err),
        ),
    });
  }

  // ---------- Evolution chart (oldest to newest), shown with 2 or more triages ----------
  private readonly chronological = computed(() => [...this.history()].reverse());

  readonly chartSeries = computed<ApexAxisChartSeries>(() => [
    { name: 'PA sistólica (mmHg)', data: this.chronological().map((h) => h.triage.systolicPressure) },
    { name: 'PA diastólica (mmHg)', data: this.chronological().map((h) => h.triage.diastolicPressure) },
    { name: 'Glicemia (mg/dL)', data: this.chronological().map((h) => h.triage.glucoseMgDl) },
  ]);
  readonly chartCategories = computed(() =>
    this.chronological().map((h) => new Date(h.triage.triagedAt).toLocaleDateString('pt-BR')),
  );
  readonly chart: ApexChart = { ...CHART_BASE, type: 'line', height: 280 };
  readonly chartColors = [BRAND, RISK_COLOR.High, RISK_COLOR.Moderate];
  readonly gridOptions = GRID;
}
