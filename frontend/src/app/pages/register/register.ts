import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../core/auth.service';
import { fieldErrors } from '../../core/api-error';
import { I18nService } from '../../core/i18n/i18n.service';
import { Logo } from '../../shared/logo';
import { LangSwitch } from '../../shared/lang-switch';
import { ThemeToggle } from '../../shared/theme-toggle';

@Component({
  selector: 'app-register',
  imports: [ReactiveFormsModule, RouterLink, Logo, LangSwitch, ThemeToggle],
  templateUrl: './register.html',
})
export class Register {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly i18n = inject(I18nService);
  readonly t = this.i18n.t;

  readonly form = inject(FormBuilder).nonNullable.group({
    name: ['', Validators.required],
    email: ['', [Validators.required, Validators.email]],
    cpf: ['', Validators.required],
    password: ['', [Validators.required, Validators.minLength(8), Validators.maxLength(72)]],
  });
  readonly error = signal('');
  readonly errors = signal<Record<string, string>>({}); // field errors sent by the API
  readonly loading = signal(false);

  /** True when the field was touched and is invalid (used to show the hint). */
  invalid(field: keyof typeof this.form.controls): boolean {
    const control = this.form.controls[field];
    return control.touched && control.invalid;
  }

  submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    this.loading.set(true);
    this.error.set('');
    this.errors.set({});
    this.auth.register(this.form.getRawValue()).subscribe({
      next: () => this.router.navigate(['/login'], { queryParams: { registered: 1 } }),
      error: (err) => {
        this.loading.set(false);
        this.errors.set(fieldErrors(err));
        this.error.set(this.i18n.apiError(err)); // e.g. 409: e-mail or CPF already registered
      },
    });
  }
}
