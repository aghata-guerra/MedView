import { Component, DestroyRef, OnInit, inject, input, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { HttpErrorResponse } from '@angular/common/http';
import { FormBuilder, FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { Subject, catchError, map, of, startWith, switchMap } from 'rxjs';
import { AddressService } from '../../core/address.service';
import { PatientService } from '../../core/patient.service';
import { fieldErrors } from '../../core/api-error';
import { I18nService } from '../../core/i18n/i18n.service';
import { TranslationKey } from '../../core/i18n/en';
import { AddressLookup } from '../../core/models';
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
  private readonly addressService = inject(AddressService);
  private readonly destroyRef = inject(DestroyRef);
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
    // Part of the form value, so it is sent on create AND on edit (the API would reset it to false).
    transferredFromAnotherHospital: [false],
  });
  readonly error = signal('');
  readonly errors = signal<Record<string, string>>({});
  readonly saving = signal(false);

  /** CEP is only a helper to fill the address: it is not part of the patient sent to the API. */
  readonly cep = new FormControl('', { nonNullable: true });
  /** Message under the CEP field, as a translation key so it follows the EN | PT switch. */
  readonly cepMessage = signal<{ key: TranslationKey; isError: boolean } | null>(null);
  /** Emits the 8 digits to look up, or null to cancel a lookup that is no longer wanted. */
  private readonly cepLookup = new Subject<string | null>();
  private filledStreet = '';

  constructor() {
    // switchMap: only the answer for the last CEP typed is used.
    this.cepLookup
      .pipe(
        switchMap((cep) => {
          if (!cep) return of(null);
          return this.addressService.findByCep(cep).pipe(
            map((address) => ({ address })),
            catchError((error: HttpErrorResponse) => of({ error })),
            startWith({ searching: true as const }),
          );
        }),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe((result) => {
        if (!result) this.cepMessage.set(null);
        else if ('searching' in result) this.cepMessage.set({ key: 'cep.searching', isError: false });
        else if ('address' in result) this.fillAddress(result.address);
        else this.cepMessage.set({ key: cepErrorKey(result.error.status), isError: true });
      });
  }

  /** Searches as soon as the CEP has 8 digits (with or without the dash). */
  onCepInput(): void {
    const digits = this.cep.value.replace(/\D/g, '');
    this.cepLookup.next(digits.length === 8 ? digits : null);
  }

  /** Leaving the field (or pressing Enter) with an incomplete CEP shows the "invalid" message. */
  checkCep(): void {
    const value = this.cep.value.trim();
    if (value && value.replace(/\D/g, '').length !== 8) {
      this.cepMessage.set({ key: 'cep.invalid', isError: true });
    }
  }

  private fillAddress(found: AddressLookup): void {
    const { street, city, state } = this.form.controls.address.controls;
    if (found.street) {
      street.setValue(found.street);
    } else if (street.value === this.filledStreet) {
      street.setValue(''); // do not keep the street of the previous CEP
    }
    this.filledStreet = found.street;
    city.setValue(found.city);
    state.setValue(found.state);
    this.cepMessage.set({ key: found.street ? 'cep.found' : 'cep.foundNoStreet', isError: false });
  }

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
      // After creating, open the new patient's record.
      this.patientService.create(body).subscribe({
        next: (patient) => this.router.navigate(['/patients', patient.id]),
        error: onError,
      });
    }
  }
}

/** Friendly message for each error of the CEP endpoint. */
function cepErrorKey(status: number): TranslationKey {
  if (status === 400) return 'cep.invalid';
  if (status === 404) return 'cep.notFound';
  if (status === 502) return 'cep.unavailable';
  if (status === 0) return 'error.offline';
  return 'cep.failed';
}
