import { Component, OnInit, computed, inject, input, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import {
  AbstractControl,
  FormBuilder,
  ReactiveFormsModule,
  ValidationErrors,
  Validators,
} from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { PatientService } from '../../core/patient.service';
import { TriageService } from '../../core/triage.service';
import { RiskService } from '../../core/risk.service';
import { errorMessage, fieldErrors } from '../../core/api-error';
import { Patient, TriageRequest } from '../../core/models';
import { ageFrom } from '../../shared/format';
import { RiskBadge } from '../../shared/risk-badge';

/** Same rule as the backend: systolic must be greater than diastolic. */
function systolicAboveDiastolic(group: AbstractControl): ValidationErrors | null {
  const sys = group.get('systolicPressure')?.value;
  const dia = group.get('diastolicPressure')?.value;
  return sys != null && dia != null && sys <= dia ? { systolicNotAbove: true } : null;
}

@Component({
  selector: 'app-triage-form',
  imports: [ReactiveFormsModule, RouterLink, RiskBadge],
  templateUrl: './triage-form.html',
})
export class TriageForm implements OnInit {
  private readonly patientService = inject(PatientService);
  private readonly triageService = inject(TriageService);
  private readonly router = inject(Router);
  private readonly riskService = inject(RiskService);

  /** Patient id from the route /assessment/:id */
  readonly id = input.required<string>();

  readonly patient = signal<Patient | null>(null);
  readonly error = signal('');
  readonly errors = signal<Record<string, string>>({});
  readonly saving = signal(false);
  readonly age = ageFrom;

  /** Comorbidity checkboxes: [field name in the API, label on screen]. */
  readonly comorbidities = [
    ['diabetes', 'Diabetes'],
    ['hypertension', 'Hipertensão'],
    ['cardiovascularDisease', 'Doença cardiovascular'],
    ['kidneyDisease', 'Doença renal'],
    ['obesity', 'Obesidade'],
  ] as const;

  // Limits follow the API: systolic 50–300, diastolic 30–200, glucose 20–1000, notes up to 500.
  readonly form = inject(FormBuilder).group(
    {
      systolicPressure: [null as number | null, [Validators.required, Validators.min(50), Validators.max(300)]],
      diastolicPressure: [null as number | null, [Validators.required, Validators.min(30), Validators.max(200)]],
      glucoseMgDl: [null as number | null, [Validators.required, Validators.min(20), Validators.max(1000)]],
      fasting: [null as boolean | null, Validators.required],
      diabetes: [false],
      hypertension: [false],
      cardiovascularDisease: [false],
      kidneyDisease: [false],
      obesity: [false],
      notes: ['', Validators.maxLength(500)],
    },
    { validators: systolicAboveDiastolic },
  );

  /** Form values as a signal, so the preview updates while the doctor types. */
  private readonly values = toSignal(this.form.valueChanges, { initialValue: this.form.value });

  /** Live risk preview (side panel). null until pressure, glucose and fasting are filled in. */
  readonly preview = computed(() => {
    const v = this.values();
    const patient = this.patient();
    if (!patient || v.systolicPressure == null || v.diastolicPressure == null || v.glucoseMgDl == null || v.fasting == null) {
      return null;
    }
    return this.riskService.preview({
      systolicPressure: v.systolicPressure,
      diastolicPressure: v.diastolicPressure,
      glucoseMgDl: v.glucoseMgDl,
      fasting: v.fasting,
      diabetes: !!v.diabetes,
      hypertension: !!v.hypertension,
      cardiovascularDisease: !!v.cardiovascularDisease,
      kidneyDisease: !!v.kidneyDisease,
      obesity: !!v.obesity,
      ageAtTriage: ageFrom(patient.birthDate),
    });
  });

  ngOnInit(): void {
    this.patientService.getById(Number(this.id())).subscribe({
      next: (patient) => this.patient.set(patient),
      error: (err) => this.error.set(errorMessage(err, 'Paciente não encontrado.')),
    });
  }

  invalid(field: string): boolean {
    const control = this.form.get(field);
    return !!control && control.touched && control.invalid;
  }

  submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    this.saving.set(true);
    this.error.set('');
    this.errors.set({});

    const v = this.form.getRawValue();
    const body: TriageRequest = {
      systolicPressure: v.systolicPressure!,
      diastolicPressure: v.diastolicPressure!,
      glucoseMgDl: v.glucoseMgDl!,
      fasting: v.fasting!,
      diabetes: !!v.diabetes,
      hypertension: !!v.hypertension,
      cardiovascularDisease: !!v.cardiovascularDisease,
      kidneyDisease: !!v.kidneyDisease,
      obesity: !!v.obesity,
      notes: v.notes?.trim() || null,
    };

    this.triageService.create(Number(this.id()), body).subscribe({
      next: (triage) => this.router.navigate(['/triages', triage.id]),
      error: (err) => {
        this.saving.set(false);
        this.errors.set(fieldErrors(err));
        // 422 = business rule, e.g. systolic not above diastolic or patient without birth date
        this.error.set(errorMessage(err, 'Não foi possível salvar a triagem.'));
      },
    });
  }
}
