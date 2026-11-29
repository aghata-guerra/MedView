import { Component, computed, inject, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import {
  ApexAnnotations,
  ApexAxisChartSeries,
  ApexChart,
  ApexNonAxisChartSeries,
  ChartComponent,
} from 'ng-apexcharts';
import { RiskService } from '../../core/risk.service';
import { errorMessage } from '../../core/api-error';
import { Dashboard, RiskLevel } from '../../core/models';
import { RISK_LABEL, RISK_LEVELS, RiskBadge } from '../../shared/risk-badge';
import { BRAND, CHART_BASE, GOAL_COLOR, GRID, RISK_COLOR } from '../../shared/chart-theme';

@Component({
  selector: 'app-home',
  imports: [RouterLink, ChartComponent, RiskBadge],
  templateUrl: './home.html',
})
export class Home {
  private readonly router = inject(Router);

  readonly data = signal<Dashboard | null>(null);
  readonly error = signal('');

  readonly levels = RISK_LEVELS;
  readonly label = RISK_LABEL;
  readonly riskColor = RISK_COLOR;
  readonly gridOptions = GRID;

  constructor() {
    inject(RiskService)
      .getDashboard()
      .subscribe({
        next: (d) => this.data.set(d),
        error: (err) => this.error.set(errorMessage(err, 'Não foi possível carregar o painel.')),
      });
  }

  openPatient(id: number): void {
    this.router.navigate(['/patients', id]);
  }

  /** Levels that have at least one patient (for the stratification bar). */
  readonly segments = computed(() => {
    const d = this.data();
    return d ? RISK_LEVELS.filter((l) => d.counts[l] > 0).map((l) => ({ level: l, n: d.counts[l] })) : [];
  });

  readonly referred = computed(() => {
    const d = this.data();
    return d ? d.counts.Critical + d.counts.High : 0;
  });

  // ---------- Trend summaries above the line charts ----------
  /** Last month with data, and the change since the first month with data. */
  trend(values: (number | null)[]): { last: number | null; delta: number | null } {
    const known = values.filter((v): v is number => v !== null);
    if (known.length === 0) return { last: null, delta: null };
    return { last: known.at(-1)!, delta: known.length > 1 ? known.at(-1)! - known[0] : null };
  }
  readonly systolicTrend = computed(() => this.trend(this.data()?.monthly.systolic ?? []));
  readonly diastolicTrend = computed(() => this.trend(this.data()?.monthly.diastolic ?? []));
  readonly glucoseTrend = computed(() => this.trend(this.data()?.monthly.glucose ?? []));
  abs = Math.abs;

  // ---------- Charts ----------
  readonly lineChart: ApexChart = { ...CHART_BASE, type: 'line', height: 260 };
  readonly categories = computed(() => this.data()?.monthly.labels ?? []);

  readonly bpSeries = computed<ApexAxisChartSeries>(() => [
    { name: 'Sistólica', data: this.data()?.monthly.systolic ?? [] },
    { name: 'Diastólica', data: this.data()?.monthly.diastolic ?? [] },
  ]);
  readonly bpColors = [BRAND, RISK_COLOR.High];
  readonly bpGoals: ApexAnnotations = {
    yaxis: [
      { y: 140, strokeDashArray: 6, borderColor: GOAL_COLOR, label: { text: 'Meta sistólica 140', style: { color: GOAL_COLOR, background: 'transparent' }, borderColor: 'transparent' } },
      { y: 90, strokeDashArray: 6, borderColor: GOAL_COLOR, label: { text: 'Meta diastólica 90', style: { color: GOAL_COLOR, background: 'transparent' }, borderColor: 'transparent' } },
    ],
  };

  readonly glucoseSeries = computed<ApexAxisChartSeries>(() => [
    { name: 'Glicemia média', data: this.data()?.monthly.glucose ?? [] },
  ]);
  readonly glucoseGoal: ApexAnnotations = {
    yaxis: [
      { y: 126, strokeDashArray: 6, borderColor: GOAL_COLOR, label: { text: 'Referência jejum 126', style: { color: GOAL_COLOR, background: 'transparent' }, borderColor: 'transparent' } },
    ],
  };

  readonly donutChart: ApexChart = { ...CHART_BASE, type: 'donut', height: 240 };
  readonly donutSeries = computed<ApexNonAxisChartSeries>(() =>
    RISK_LEVELS.map((l) => this.data()?.counts[l] ?? 0),
  );
  readonly donutLabels = RISK_LEVELS.map((l) => RISK_LABEL[l]);
  readonly donutColors = RISK_LEVELS.map((l) => RISK_COLOR[l]);
  colorOf(level: RiskLevel): string {
    return RISK_COLOR[level];
  }
}
