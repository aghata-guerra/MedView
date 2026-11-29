import { Component, computed, inject, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { ApexAxisChartSeries, ApexChart, ApexNonAxisChartSeries, ApexXAxis, ChartComponent } from 'ng-apexcharts';
import { DashboardService } from '../../core/dashboard.service';
import { I18nService } from '../../core/i18n/i18n.service';
import { DashboardSummary, PatientWithLatestTriage, RiskLevel } from '../../core/models';
import { RISK_LEVELS, RiskBadge } from '../../shared/risk-badge';
import { CHART_BASE, GRID, RISK_COLOR } from '../../shared/chart-theme';

/** Count of today's triages for one level, read from the summary. */
function countOf(summary: DashboardSummary, level: RiskLevel): number {
  const counts: Record<RiskLevel, number> = {
    CRITICAL: summary.critical,
    HIGH: summary.high,
    MODERATE: summary.moderate,
    LOW: summary.low,
  };
  return counts[level];
}

@Component({
  selector: 'app-home',
  imports: [RouterLink, ChartComponent, RiskBadge],
  templateUrl: './home.html',
})
export class Home {
  private readonly router = inject(Router);
  private readonly dashboardService = inject(DashboardService);
  readonly i18n = inject(I18nService);
  readonly t = this.i18n.t;

  // Cards and charts: GET /api/v1/dashboard/summary
  readonly summary = signal<DashboardSummary | null>(null);
  readonly error = signal('');

  // Priority queue: latest triage of each patient
  readonly queue = signal<PatientWithLatestTriage[] | null>(null);
  readonly queueError = signal('');

  readonly levels = RISK_LEVELS;
  readonly gridOptions = GRID;

  constructor() {
    this.dashboardService.getSummary().subscribe({
      next: (s) => this.summary.set(s),
      error: (err) => this.error.set(this.i18n.apiError(err, 'error.loadDashboard')),
    });
    this.dashboardService.getPatientsWithLatestTriage().subscribe({
      next: (list) => this.queue.set(list.filter((x) => x.latest?.riskLevel).slice(0, 6)),
      error: (err) => this.queueError.set(this.i18n.apiError(err, 'error.loadQueue')),
    });
  }

  count(level: RiskLevel): number {
    const s = this.summary();
    return s ? countOf(s, level) : 0;
  }

  /** Share of today's triages in a level. */
  percent(level: RiskLevel): number {
    const total = this.summary()?.triagedToday ?? 0;
    return total ? Math.round((100 * this.count(level)) / total) : 0;
  }

  colorOf(level: RiskLevel): string {
    return RISK_COLOR[level];
  }

  openPatient(id: number): void {
    this.router.navigate(['/patients', id]);
  }

  /** Levels with at least one triage today (segments of the stratification bar). */
  readonly segments = computed(() =>
    RISK_LEVELS.filter((l) => this.count(l) > 0).map((l) => ({ level: l, n: this.count(l) })),
  );

  // ---------- Charts, built only from the summary numbers ----------
  private readonly values = computed(() => RISK_LEVELS.map((l) => this.count(l)));
  readonly colors = RISK_LEVELS.map((l) => RISK_COLOR[l]);
  /** Level names in the current language (recomputed when EN | PT changes). */
  readonly labels = computed(() => RISK_LEVELS.map((l) => this.i18n.riskLabel(l)));

  readonly donutChart: ApexChart = { ...CHART_BASE, type: 'donut', height: 280 };
  readonly donutSeries = computed<ApexNonAxisChartSeries>(() => this.values());

  readonly barChart: ApexChart = { ...CHART_BASE, type: 'bar', height: 280 };
  /** Category labels, and only whole numbers on the value axis (no "0.5 triage"). */
  readonly barXaxis = computed<ApexXAxis>(() => ({
    categories: this.labels(),
    labels: { formatter: (value: string) => (Number.isInteger(Number(value)) ? value : '') },
  }));
  readonly barSeries = computed<ApexAxisChartSeries>(() => [
    { name: this.t('home.barSeries'), data: this.values() },
  ]);
  readonly donutOptions = computed(() => ({
    pie: { donut: { labels: { show: true, total: { show: true, label: this.t('home.donutTotal') } } } },
  }));
}
