import { Component, computed, input } from '@angular/core';
import { RiskLevel } from '../core/models';

/** Levels from most to least severe, and their labels on screen. */
export const RISK_LEVELS: RiskLevel[] = ['Critical', 'High', 'Moderate', 'Low'];
export const RISK_LABEL: Record<RiskLevel, string> = {
  Critical: 'Crítico',
  High: 'Alto',
  Moderate: 'Moderado',
  Low: 'Baixo',
};

/** Colored pill with the risk level. Usage: <app-risk-badge [level]="'High'" /> */
@Component({
  selector: 'app-risk-badge',
  template: `<span class="badge" [class]="'risk-' + level().toLowerCase()">{{ label() }}</span>`,
})
export class RiskBadge {
  readonly level = input.required<RiskLevel>();
  readonly label = computed(() => RISK_LABEL[this.level()]);
}
