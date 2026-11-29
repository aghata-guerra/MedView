import { Component, computed, inject, signal } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { AuthService } from '../core/auth.service';
import { Logo } from '../shared/logo';

/** Layout of the logged-in area: header with navigation and doctor menu, page below. */
@Component({
  selector: 'app-shell',
  imports: [RouterOutlet, RouterLink, RouterLinkActive, Logo],
  templateUrl: './shell.html',
  host: { '(document:click)': 'closeMenuOnOutsideClick($event)' },
})
export class Shell {
  private readonly auth = inject(AuthService);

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
