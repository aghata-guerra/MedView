import { ApexChart } from 'ng-apexcharts';
import { RiskLevel } from '../core/models';

/*
 * Chart colors. The chart library needs real color values, so these repeat
 * the variables in styles.scss — change both together.
 */
export const BRAND = '#0a6cf2';
export const RISK_COLOR: Record<RiskLevel, string> = {
  Critical: '#c81e3a',
  High: '#d9480f',
  Moderate: '#b7791f',
  Low: '#12a150',
};
export const GOAL_COLOR = '#12a150';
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
