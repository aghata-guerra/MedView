import { Component, OnInit, inject, input, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { switchMap, tap } from 'rxjs';
import { TriageService } from '../../core/triage.service';
import { RiskService } from '../../core/risk.service';
import { errorMessage } from '../../core/api-error';
import { RiskAssessment, Triage } from '../../core/models';
import { RiskBadge } from '../../shared/risk-badge';
import { formatDateTime } from '../../shared/format';

/** Result of one triage: risk level, reasons and suggested referral. */
@Component({
  selector: 'app-triage-result',
  imports: [RouterLink, RiskBadge],
  templateUrl: './triage-result.html',
})
export class TriageResult implements OnInit {
  private readonly triageService = inject(TriageService);
  private readonly riskService = inject(RiskService);

  /** Triage id from the route /triages/:id */
  readonly id = input.required<string>();

  readonly triage = signal<Triage | null>(null);
  readonly risk = signal<RiskAssessment | null>(null);
  readonly error = signal('');
  readonly formatDateTime = formatDateTime;

  ngOnInit(): void {
    this.triageService
      .getById(Number(this.id()))
      .pipe(
        tap((triage) => this.triage.set(triage)),
        switchMap((triage) => this.riskService.assess(triage)),
      )
      .subscribe({
        next: (risk) => this.risk.set(risk),
        error: (err) => this.error.set(errorMessage(err, 'Triagem não encontrada.')),
      });
  }

  yesNo(value: boolean): string {
    return value ? 'Sim' : 'Não';
  }

  print(): void {
    window.print();
  }
}
