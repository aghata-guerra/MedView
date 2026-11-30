import { Component } from '@angular/core';

/** MedView logo (heart with a pulse line), taken from the static prototype. */
@Component({
  selector: 'app-logo',
  template: `
    <svg viewBox="0 0 40 40" aria-hidden="true">
      <path
        d="M20 34C6 24 3 17.5 3 12.5 3 7.5 7 4 11.5 4 15 4 18 6 20 9 22 6 25 4 28.5 4 33 4 37 7.5 37 12.5 37 17.5 34 24 20 34Z"
        fill="var(--brand)"
      />
      <polyline
        points="8,19 14,19 17,13.5 21,25 24,19 32,19"
        fill="none"
        stroke="var(--on-brand)"
        stroke-width="2.2"
        stroke-linecap="round"
        stroke-linejoin="round"
      />
    </svg>
    <span>MEDVIEW</span>
  `,
  host: { class: 'logo' },
})
export class Logo {}
