import { Component, computed, inject, input } from '@angular/core';
import { RiskLevel } from '../core/models';
import { I18nService } from '../core/i18n/i18n.service';

/** Levels from most to least severe. Their labels are in core/i18n (risk.LOW, risk.HIGH...). */
export const RISK_LEVELS: RiskLevel[] = ['CRITICAL', 'HIGH', 'MODERATE', 'LOW'];

/**
 * Colored pill with the risk level, in the current language.
 * Accepts null for old triages without classification ("Not classified", gray).
 * Usage: <app-risk-badge [level]="triage.riskLevel" />
 */
@Component({
  selector: 'app-risk-badge',
  template: `<span class="badge" [class]="cssClass()">{{ label() }}</span>`,
})
export class RiskBadge {
  private readonly i18n = inject(I18nService);

  readonly level = input<RiskLevel | null | undefined>(null);
  readonly label = computed(() => this.i18n.riskLabel(this.level()));
  readonly cssClass = computed(() => {
    const level = this.level();
    return level ? 'risk-' + level.toLowerCase() : 'risk-none';
  });
}
