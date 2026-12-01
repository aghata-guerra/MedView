import { Component, inject } from '@angular/core';
import { ThemeService } from '../core/theme.service';
import { I18nService } from '../core/i18n/i18n.service';

/** Button that switches between the light and the dark theme. */
@Component({
  selector: 'app-theme-toggle',
  template: `
    <button
      type="button"
      class="theme-toggle"
      [attr.aria-label]="t('theme.toggle')"
      [attr.aria-pressed]="dark()"
      [title]="dark() ? t('theme.toLight') : t('theme.toDark')"
      (click)="themeService.toggle()"
    >
      @if (dark()) {
        <!-- sun: click to go back to light -->
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <circle cx="12" cy="12" r="4.5" />
          <path d="M12 2v2.5M12 19.5V22M2 12h2.5M19.5 12H22M4.9 4.9l1.8 1.8M17.3 17.3l1.8 1.8M4.9 19.1l1.8-1.8M17.3 6.7l1.8-1.8" />
        </svg>
      } @else {
        <!-- moon: click to go dark -->
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M20.5 14.5A8.5 8.5 0 0 1 9.5 3.5a8.5 8.5 0 1 0 11 11Z" />
        </svg>
      }
    </button>
  `,
})
export class ThemeToggle {
  readonly themeService = inject(ThemeService);
  readonly t = inject(I18nService).t;
  dark = () => this.themeService.theme() === 'dark';
}
