import { Component, OnInit, inject, input, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { PatientService } from '../../core/patient.service';
import { fieldErrors } from '../../core/api-error';
import { I18nService } from '../../core/i18n/i18n.service';
import { todayIso } from '../../shared/format';

/** Used for both routes: /patients/new (create) and /patients/:id/edit (update). */
@Component({
  selector: 'app-patient-form',
  imports: [ReactiveFormsModule, RouterLink],
  templateUrl: './patient-form.html',
})
export class PatientForm implements OnInit {
  private readonly patientService = inject(PatientService);
  private readonly router = inject(Router);
  private readonly i18n = inject(I18nService);
  readonly t = this.i18n.t;

  /** Route param; undefined on /patients/new. */
  readonly id = input<string>();

  readonly maxDate = todayIso();
  readonly form = inject(FormBuilder).nonNullable.group({
    name: ['', Validators.required],
    birthDate: ['', Validators.required],
    address: inject(FormBuilder).nonNullable.group({
      street: ['', Validators.required],
      city: ['', Validators.required],
      state: ['', [Validators.required, Validators.maxLength(2)]],
    }),
  });
  readonly error = signal('');
  readonly errors = signal<Record<string, string>>({});
  readonly saving = signal(false);

  get isEdit(): boolean {
    return !!this.id();
  }

  ngOnInit(): void {
    if (this.isEdit) {
      this.patientService.getById(Number(this.id())).subscribe({
        next: (patient) => this.form.patchValue(patient),
        error: (err) => this.error.set(this.i18n.apiError(err, 'error.patientNotFound')),
      });
    }
  }

  /** "address.city" style paths, same names the API uses in its error map. */
  invalid(path: string): boolean {
    const control = this.form.get(path);
    return !!control && control.touched && control.invalid;
  }

  submit(): void {
    const birthDate = this.form.controls.birthDate.value;
    if (birthDate && birthDate >= this.maxDate) {
      this.form.controls.birthDate.setErrors({ future: true });
    }
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    this.saving.set(true);
    this.error.set('');
    this.errors.set({});

    const body = this.form.getRawValue();
    body.address.state = body.address.state.toUpperCase();
    const onError = (err: unknown) => {
      this.saving.set(false);
      this.errors.set(fieldErrors(err));
      this.error.set(this.i18n.apiError(err, 'error.savePatient'));
    };

    if (this.isEdit) {
      const id = Number(this.id());
      this.patientService.update(id, body).subscribe({
        next: () => this.router.navigate(['/patients', id]),
        error: onError,
      });
    } else {
      // After creating, go straight to the triage of the new patient.
      this.patientService.create(body).subscribe({
        next: (patient) => this.router.navigate(['/assessment', patient.id]),
        error: onError,
      });
    }
  }
}
