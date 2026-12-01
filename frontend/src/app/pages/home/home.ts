import { Component, computed, inject, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { ApexAxisChartSeries, ApexChart, ApexNonAxisChartSeries, ApexXAxis, ChartComponent } from 'ng-apexcharts';
import { DashboardService } from '../../core/dashboard.service';
import { I18nService } from '../../core/i18n/i18n.service';
import { DashboardSummary, PatientWithLatestTriage, RiskLevel } from '../../core/models';
import { RISK_LEVELS, RiskBadge } from '../../shared/risk-badge';
import { RISK_COLOR, chartTheme } from '../../shared/chart-theme';
import { ThemeService } from '../../core/theme.service';
import { todayIso } from '../../shared/format';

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

/** How many patients the priority queue shows when no level is selected. */
const QUEUE_SIZE = 6;

/**
 * Patients shown in the priority queue (the list is already sorted, most severe first).
 * - no level selected: the first patients with a classified latest triage;
 * - a level selected (click on the donut): everyone whose latest triage was done
 *   today (`date`, yyyy-MM-dd) with that level, with no limit.
 */
export function queueFor(
  list: PatientWithLatestTriage[],
  level: RiskLevel | null,
  date: string,
): PatientWithLatestTriage[] {
  if (!level) return list.filter((x) => x.latest?.riskLevel).slice(0, QUEUE_SIZE);
  return list.filter((x) => x.latest?.riskLevel === level && x.latest.triagedAt.startsWith(date));
}

@Component({
  selector: 'app-home',
  imports: [RouterLink, ChartComponent, RiskBadge],
  templateUrl: './home.html',
})
export class Home {
  private readonly router = inject(Router);
  private readonly dashboardService = inject(DashboardService);
  private readonly themeService = inject(ThemeService);
  readonly i18n = inject(I18nService);
  readonly t = this.i18n.t;

  // Cards and charts: GET /api/v1/dashboard/summary
  readonly summary = signal<DashboardSummary | null>(null);
  readonly error = signal('');

  // Priority queue: latest triage of each patient (null while loading)
  private readonly patients = signal<PatientWithLatestTriage[] | null>(null);
  readonly queueError = signal('');

  /** Level picked on the donut (or in its legend); null = no filter. */
  readonly selectedLevel = signal<RiskLevel | null>(null);
  readonly queue = computed(() => {
    const list = this.patients();
    if (!list) return null;
    return queueFor(list, this.selectedLevel(), this.summary()?.date ?? todayIso());
  });

  readonly levels = RISK_LEVELS;

  constructor() {
    this.dashboardService.getSummary().subscribe({
      next: (s) => this.summary.set(s),
      error: (err) => this.error.set(this.i18n.apiError(err, 'error.loadDashboard')),
    });
    this.dashboardService.getPatientsWithLatestTriage().subscribe({
      next: (list) => this.patients.set(list),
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

  /** Click on a slice (or legend item): filter by that level; clicking it again removes the filter. */
  toggleLevel(level: RiskLevel): void {
    this.selectedLevel.update((current) => (current === level ? null : level));
  }

  showAll(): void {
    this.selectedLevel.set(null);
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

  // Theme-dependent options (recomputed when light / dark changes)
  private readonly chartColors = computed(() => chartTheme(this.themeService.theme()));
  readonly gridOptions = computed(() => this.chartColors().grid);
  readonly tooltip = computed(() => this.chartColors().tooltip);
  readonly donutStroke = computed(() => ({ colors: [this.chartColors().sliceBorder] }));

  readonly donutChart = computed<ApexChart>(() => ({
    ...this.chartColors().base,
    type: 'donut',
    height: 280,
    events: {
      // config.dataPointIndex is the position of the slice, in the same order as RISK_LEVELS.
      dataPointSelection: (_event, _chart, options) => {
        const level = RISK_LEVELS[options?.dataPointIndex ?? -1];
        if (level) this.toggleLevel(level);
      },
    },
  }));
  readonly donutSeries = computed<ApexNonAxisChartSeries>(() => this.values());

  readonly barChart = computed<ApexChart>(() => ({ ...this.chartColors().base, type: 'bar', height: 280 }));
  /** Category labels, and only whole numbers on the value axis (no "0.5 triage"). */
  readonly barXaxis = computed<ApexXAxis>(() => ({
    categories: this.labels(),
    labels: { formatter: (value: string) => (Number.isInteger(Number(value)) ? value : '') },
  }));
  /** Number inside each bar; empty bars show nothing instead of a loose "0". */
  readonly barLabels = { enabled: true, formatter: (value: number) => (value ? String(value) : '') };
  readonly barSeries = computed<ApexAxisChartSeries>(() => [
    { name: this.t('home.barSeries'), data: this.values() },
  ]);
  readonly donutOptions = computed(() => ({
    pie: {
      // The selected level is shown in the list heading, so the slice does not need to pop out.
      expandOnClick: false,
      donut: { labels: { show: true, total: { show: true, label: this.t('home.donutTotal') } } },
    },
  }));
}
