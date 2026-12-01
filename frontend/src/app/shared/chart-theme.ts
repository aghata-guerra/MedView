import { ApexChart } from 'ng-apexcharts';
import { RiskLevel } from '../core/models';
import { Theme } from '../core/theme.service';

/*
 * Chart colors. The chart library needs real color values, so these repeat
 * the variables in styles.scss — change both together.
 * Risk levels: green, yellow, orange, red (the same in both themes).
 */
export const RISK_COLOR: Record<RiskLevel, string> = {
  LOW: '#16a34a',
  MODERATE: '#ca8a04',
  HIGH: '#ea580c',
  CRITICAL: '#dc2626',
};

/** Colors that change with the theme (same values as --brand, --mute, --line, --card). */
const PALETTE: Record<Theme, { brand: string; mute: string; line: string; card: string }> = {
  light: { brand: '#0a6cf2', mute: '#667085', line: '#e4e7ee', card: '#ffffff' },
  dark: { brand: '#4d94ff', mute: '#98a1b3', line: '#2a3040', card: '#171b25' },
};

/** Options shared by every chart: text, grid and tooltip colors for the theme. */
export function chartTheme(theme: Theme) {
  const p = PALETTE[theme];
  const base: Partial<ApexChart> = {
    background: 'transparent',
    foreColor: p.mute,
    fontFamily: 'inherit',
    toolbar: { show: false },
    zoom: { enabled: false },
  };
  return {
    base,
    grid: { borderColor: p.line },
    tooltip: { theme },
    /** Border between donut slices: same color as the card behind it. */
    sliceBorder: p.card,
    /** Measurement lines (pressure, glucose): not risk colors, to avoid confusion. */
    series: theme === 'dark' ? [p.brand, '#a78bfa', '#2dd4bf'] : [p.brand, '#7c3aed', '#0d9488'],
  };
}
