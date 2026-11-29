import { Component, computed, inject, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { RiskService } from '../../core/risk.service';
import { errorMessage } from '../../core/api-error';
import { PatientRisk, RiskLevel, Triage } from '../../core/models';
import { RISK_LABEL, RISK_LEVELS, RiskBadge } from '../../shared/risk-badge';
import { ageFrom, formatDateTime } from '../../shared/format';

/** Short referral text for the table (the full text is on the result page). */
const REFERRAL_SHORT: Record<RiskLevel, string> = {
  Critical: 'Emergência imediata',
  High: 'Especialista em até 7 dias',
  Moderate: 'Não necessário',
  Low: 'Não necessário',
};

/** Patient table in priority order, like the prototype. */
@Component({
  selector: 'app-patient-list',
  imports: [RouterLink, RiskBadge],
  templateUrl: './patient-list.html',
})
export class PatientList {
  private readonly router = inject(Router);

  readonly all = signal<PatientRisk[]>([]);
  readonly loading = signal(true);
  readonly error = signal('');

  readonly search = signal('');
  readonly levelFilter = signal<'all' | RiskLevel>('all');

  readonly levels = RISK_LEVELS;
  readonly label = RISK_LABEL;
  readonly referralShort = REFERRAL_SHORT;
  readonly age = ageFrom;
  readonly formatDateTime = formatDateTime;

  /** Name and level filters, applied in the browser. */
  readonly rows = computed(() => {
    const q = this.search().trim().toLowerCase();
    const level = this.levelFilter();
    return this.all().filter(
      (r) =>
        r.patient.name.toLowerCase().includes(q) && (level === 'all' || r.risk?.level === level),
    );
  });

  constructor() {
    inject(RiskService)
      .getPatientRisks()
      .subscribe({
        next: (list) => {
          this.all.set(list);
          this.loading.set(false);
        },
        error: (err) => {
          this.loading.set(false);
          this.error.set(errorMessage(err, 'Não foi possível carregar os pacientes.'));
        },
      });
  }

  conditions(t: Triage | null): string {
    if (!t) return '–';
    return [t.hypertension && 'HAS', t.diabetes && 'DM'].filter(Boolean).join(' + ') || '–';
  }

  setLevel(value: string): void {
    this.levelFilter.set(value as 'all' | RiskLevel);
  }

  open(item: PatientRisk): void {
    this.router.navigate(['/patients', item.patient.id]);
  }
}
