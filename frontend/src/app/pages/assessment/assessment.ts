import { Component, inject, signal } from '@angular/core';
import { toObservable, toSignal } from '@angular/core/rxjs-interop';
import { Router, RouterLink } from '@angular/router';
import { catchError, debounceTime, of, switchMap, tap } from 'rxjs';
import { PatientService } from '../../core/patient.service';
import { I18nService } from '../../core/i18n/i18n.service';
import { Patient } from '../../core/models';
import { ageFrom } from '../../shared/format';

/** "Avaliação de risco" tab: pick the patient, then go to the triage form. */
@Component({
  selector: 'app-assessment',
  imports: [RouterLink],
  templateUrl: './assessment.html',
})
export class Assessment {
  private readonly patientService = inject(PatientService);
  private readonly router = inject(Router);
  private readonly i18n = inject(I18nService);
  readonly t = this.i18n.t;

  readonly search = signal('');
  readonly loading = signal(true);
  readonly error = signal('');
  readonly age = ageFrom;

  /** Searches the API (GET /patients?name=) 300 ms after the user stops typing. */
  readonly patients = toSignal(
    toObservable(this.search).pipe(
      debounceTime(300),
      tap(() => {
        this.loading.set(true);
        this.error.set(''); // a new search clears the previous error
      }),
      switchMap((name) =>
        this.patientService.search(name).pipe(
          catchError((err) => {
            this.error.set(this.i18n.apiError(err));
            return of([] as Patient[]);
          }),
        ),
      ),
      tap(() => this.loading.set(false)),
    ),
    { initialValue: [] as Patient[] },
  );

  /** Opens the patient's record; the triage starts from its "Update record" button. */
  choose(patient: Patient): void {
    this.router.navigate(['/patients', patient.id]);
  }
}
