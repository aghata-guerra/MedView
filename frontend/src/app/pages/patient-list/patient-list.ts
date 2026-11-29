import { Component, computed, inject, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { DashboardService } from '../../core/dashboard.service';
import { I18nService } from '../../core/i18n/i18n.service';
import { PatientWithLatestTriage, RiskLevel, Triage } from '../../core/models';
import { RISK_LEVELS, RiskBadge } from '../../shared/risk-badge';
import { ageFrom } from '../../shared/format';

/** Patient table in priority order, like the prototype. */
@Component({
  selector: 'app-patient-list',
  imports: [RouterLink, RiskBadge],
  templateUrl: './patient-list.html',
})
export class PatientList {
  private readonly router = inject(Router);
  readonly i18n = inject(I18nService);
  readonly t = this.i18n.t;

  readonly all = signal<PatientWithLatestTriage[]>([]);
  readonly loading = signal(true);
  readonly error = signal('');

  readonly search = signal('');
  readonly levelFilter = signal<'all' | RiskLevel>('all');

  readonly levels = RISK_LEVELS;
  readonly age = ageFrom;

  /** Name and level filters, applied in the browser. */
  readonly rows = computed(() => {
    const q = this.search().trim().toLowerCase();
    const level = this.levelFilter();
    return this.all().filter(
      (r) =>
        r.patient.name.toLowerCase().includes(q) && (level === 'all' || r.latest?.riskLevel === level),
    );
  });

  constructor() {
    inject(DashboardService)
      .getPatientsWithLatestTriage()
      .subscribe({
        next: (list) => {
          this.all.set(list);
          this.loading.set(false);
        },
        error: (err) => {
          this.loading.set(false);
          this.error.set(this.i18n.apiError(err, 'error.loadPatients'));
        },
      });
  }

  conditions(t: Triage | null): string {
    if (!t) return '–';
    return (
      [t.hypertension && this.t('cond.htn'), t.diabetes && this.t('cond.dm')].filter(Boolean).join(' + ') || '–'
    );
  }

  setLevel(value: string): void {
    this.levelFilter.set(value as 'all' | RiskLevel);
  }

  open(item: PatientWithLatestTriage): void {
    this.router.navigate(['/patients', item.patient.id]);
  }
}
