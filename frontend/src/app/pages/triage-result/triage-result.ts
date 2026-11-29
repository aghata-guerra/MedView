import { Component, OnInit, inject, input, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TriageService } from '../../core/triage.service';
import { I18nService } from '../../core/i18n/i18n.service';
import { Triage } from '../../core/models';
import { RiskBadge } from '../../shared/risk-badge';

/** Result of one triage: risk level, reasons and suggested referral, as computed by the server. */
@Component({
  selector: 'app-triage-result',
  imports: [RouterLink, RiskBadge],
  templateUrl: './triage-result.html',
})
export class TriageResult implements OnInit {
  private readonly triageService = inject(TriageService);
  readonly i18n = inject(I18nService);
  readonly t = this.i18n.t;

  /** Triage id from the route /triages/:id */
  readonly id = input.required<string>();

  readonly triage = signal<Triage | null>(null);
  readonly error = signal('');

  ngOnInit(): void {
    this.triageService.getById(Number(this.id())).subscribe({
      next: (triage) => this.triage.set(triage),
      error: (err) => this.error.set(this.i18n.apiError(err, 'error.triageNotFound')),
    });
  }

  /** CSS class of the referral box ("alert-high"...), gray when not classified. */
  alertClass(t: Triage): string {
    return 'alert alert-' + (t.riskLevel ? t.riskLevel.toLowerCase() : 'none');
  }

  yesNo(value: boolean): string {
    return value ? this.t('common.yes') : this.t('common.no');
  }

  print(): void {
    window.print();
  }
}
