import { ApexChart } from 'ng-apexcharts';
import { RiskLevel } from '../core/models';

/*
 * Chart colors. The chart library needs real color values, so these repeat
 * the variables in styles.scss — change both together.
 * Risk levels: green, yellow, orange, red.
 */
export const BRAND = '#0a6cf2';
export const RISK_COLOR: Record<RiskLevel, string> = {
  LOW: '#16a34a',
  MODERATE: '#ca8a04',
  HIGH: '#ea580c',
  CRITICAL: '#dc2626',
};
/** Colors for measurement lines (pressure, glucose) — not risk colors, to avoid confusion. */
export const SERIES_COLORS = [BRAND, '#7c3aed', '#0d9488'];
export const MUTE = '#667085';
export const GRID = { borderColor: '#e4e7ee' };

/** Options shared by every chart. */
export const CHART_BASE: Partial<ApexChart> = {
  background: 'transparent',
  foreColor: MUTE,
  fontFamily: 'inherit',
  toolbar: { show: false },
  zoom: { enabled: false },
};
