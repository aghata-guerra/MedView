import { Component, OnInit, computed, inject, input, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { HttpErrorResponse } from '@angular/common/http';
import { ApexAxisChartSeries, ApexChart, ChartComponent } from 'ng-apexcharts';
import { PatientService } from '../../core/patient.service';
import { TriageService } from '../../core/triage.service';
import { I18nService } from '../../core/i18n/i18n.service';
import { Patient, Triage } from '../../core/models';
import { RiskBadge } from '../../shared/risk-badge';
import { ageFrom } from '../../shared/format';
import { chartTheme } from '../../shared/chart-theme';
import { ThemeService } from '../../core/theme.service';

/** Patient data and triage history (most recent first). */
@Component({
  selector: 'app-patient-detail',
  imports: [RouterLink, RiskBadge, ChartComponent],
  templateUrl: './patient-detail.html',
})
export class PatientDetail implements OnInit {
  private readonly patientService = inject(PatientService);
  private readonly triageService = inject(TriageService);
  private readonly router = inject(Router);
  private readonly themeService = inject(ThemeService);
  readonly i18n = inject(I18nService);
  readonly t = this.i18n.t;

  readonly id = input.required<string>();

  readonly patient = signal<Patient | null>(null);
  readonly history = signal<Triage[]>([]);
  readonly loading = signal(true);
  readonly error = signal('');

  readonly age = ageFrom;

  ngOnInit(): void {
    const id = Number(this.id());
    this.patientService.getById(id).subscribe({
      next: (patient) => this.patient.set(patient),
      error: (err) => this.error.set(this.i18n.apiError(err, 'error.patientNotFound')),
    });

    // Each triage already comes with its risk classification from the server.
    this.triageService.listByPatient(id).subscribe({
        next: (triages) => {
          this.history.set(triages);
          this.loading.set(false);
        },
        error: (err) => {
          this.loading.set(false);
          this.error.set(this.i18n.apiError(err, 'error.loadHistory'));
        },
      });
  }

  comorbidities(t: Triage): string[] {
    return [
      t.diabetes && this.t('comorb.diabetes'),
      t.hypertension && this.t('comorb.hypertension'),
      t.cardiovascularDisease && this.t('comorb.cardiovascularDisease'),
      t.kidneyDisease && this.t('comorb.kidneyDisease'),
      t.obesity && this.t('comorb.obesity'),
    ].filter((item): item is string => !!item);
  }

  delete(): void {
    const patient = this.patient();
    if (!patient || !confirm(this.t('detail.confirmDelete', { name: patient.name }))) return;
    this.patientService.delete(patient.id).subscribe({
      next: () => this.router.navigate(['/patients']),
      error: (err: HttpErrorResponse) =>
        this.error.set(
          err.status === 409
            ? this.t('detail.hasTriages')
            : this.i18n.apiError(err),
        ),
    });
  }

  // ---------- Evolution chart (oldest to newest), shown with 2 or more triages ----------
  private readonly chronological = computed(() => [...this.history()].reverse());

  readonly chartSeries = computed<ApexAxisChartSeries>(() => [
    { name: this.t('chart.systolic'), data: this.chronological().map((t) => t.systolicPressure) },
    { name: this.t('chart.diastolic'), data: this.chronological().map((t) => t.diastolicPressure) },
    { name: this.t('chart.glucose'), data: this.chronological().map((t) => t.glucoseMgDl) },
  ]);
  readonly chartCategories = computed(() =>
    this.chronological().map((t) => new Date(t.triagedAt).toLocaleDateString(this.i18n.locale())),
  );
  // Theme-dependent options (recomputed when light / dark changes)
  private readonly theme = computed(() => chartTheme(this.themeService.theme()));
  readonly chart = computed<ApexChart>(() => ({ ...this.theme().base, type: 'line', height: 280 }));
  readonly chartColors = computed(() => this.theme().series);
  readonly gridOptions = computed(() => this.theme().grid);
  readonly tooltip = computed(() => this.theme().tooltip);
}
