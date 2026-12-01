import { Component, computed, inject, signal } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { AuthService } from '../core/auth.service';
import { I18nService } from '../core/i18n/i18n.service';
import { Logo } from '../shared/logo';
import { LangSwitch } from '../shared/lang-switch';
import { ThemeToggle } from '../shared/theme-toggle';

/** Layout of the logged-in area: header with navigation and doctor menu, page below. */
@Component({
  selector: 'app-shell',
  imports: [RouterOutlet, RouterLink, RouterLinkActive, Logo, LangSwitch, ThemeToggle],
  templateUrl: './shell.html',
  host: { '(document:click)': 'closeMenuOnOutsideClick($event)' },
})
export class Shell {
  private readonly auth = inject(AuthService);

  readonly t = inject(I18nService).t;

  readonly doctor = this.auth.doctor;
  readonly menuOpen = signal(false);
  readonly initials = computed(() =>
    (this.doctor()?.name ?? '')
      .replace(/^(dr|dra)\.?\s+/i, '')
      .split(' ')
      .filter(Boolean)
      .map((word) => word[0])
      .slice(0, 2)
      .join('')
      .toUpperCase(),
  );

  toggleMenu(): void {
    this.menuOpen.update((open) => !open);
  }

  closeMenuOnOutsideClick(event: MouseEvent): void {
    if (!(event.target as HTMLElement).closest('.user-menu')) this.menuOpen.set(false);
  }

  logout(): void {
    this.auth.logout();
  }
}
