import { Component, OnInit, inject, input, signal } from '@angular/core';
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
import { fieldErrors } from '../../core/api-error';
import { I18nService } from '../../core/i18n/i18n.service';
import { TranslationKey } from '../../core/i18n/en';
import { Patient, Referral, RiskLevel, TriageRequest } from '../../core/models';
import { ageFrom } from '../../shared/format';
import { RISK_LEVELS, RiskBadge } from '../../shared/risk-badge';

/** The API fields are integers; without this, 120.5 would be silently cut to 120. */
const wholeNumber = Validators.pattern(/^\d+$/);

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
  readonly i18n = inject(I18nService);
  readonly t = this.i18n.t;

  /** Patient id from the route /assessment/:id */
  readonly id = input.required<string>();

  readonly patient = signal<Patient | null>(null);
  readonly error = signal('');
  readonly errors = signal<Record<string, string>>({});
  readonly saving = signal(false);
  readonly age = ageFrom;

  /** Comorbidity checkboxes: [field name in the API, translation key of the label]. */
  readonly comorbidities: readonly (readonly [string, TranslationKey])[] = [
    ['diabetes', 'comorb.diabetes'],
    ['hypertension', 'comorb.hypertension'],
    ['cardiovascularDisease', 'comorb.cardiovascularDisease'],
    ['kidneyDisease', 'comorb.kidneyDisease'],
    ['obesity', 'comorb.obesity'],
  ];

  // Limits follow the API: systolic 50–300, diastolic 30–200, glucose 20–1000, notes up to 500.
  readonly form = inject(FormBuilder).group(
    {
      systolicPressure: [null as number | null, [Validators.required, Validators.min(50), Validators.max(300), wholeNumber]],
      diastolicPressure: [null as number | null, [Validators.required, Validators.min(30), Validators.max(200), wholeNumber]],
      glucoseMgDl: [null as number | null, [Validators.required, Validators.min(20), Validators.max(1000), wholeNumber]],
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

  /** Side panel: what each level means and where the patient is referred. */
  readonly levels = RISK_LEVELS;
  readonly levelReferral: Record<RiskLevel, Referral> = {
    LOW: 'PRIMARY_CARE_ROUTINE',
    MODERATE: 'PRIMARY_CARE_PRIORITY',
    HIGH: 'SPECIALIST_VIA_REGULATION',
    CRITICAL: 'EMERGENCY_CARE',
  };

  ngOnInit(): void {
    this.patientService.getById(Number(this.id())).subscribe({
      next: (patient) => this.patient.set(patient),
      error: (err) => this.error.set(this.i18n.apiError(err, 'error.patientNotFound')),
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
        this.error.set(this.i18n.apiError(err, 'error.saveTriage'));
      },
    });
  }
}
