import { Component, inject } from '@angular/core';
import { I18nService } from '../core/i18n/i18n.service';

/** EN | PT buttons that switch the language of the whole site. */
@Component({
  selector: 'app-lang-switch',
  template: `
    <div class="lang-switch" role="group" [attr.aria-label]="i18n.t('lang.aria')">
      <button type="button" [class.active]="i18n.lang() === 'en'" [attr.aria-pressed]="i18n.lang() === 'en'" (click)="i18n.setLang('en')">EN</button>
      <button type="button" [class.active]="i18n.lang() === 'pt'" [attr.aria-pressed]="i18n.lang() === 'pt'" (click)="i18n.setLang('pt')">PT</button>
    </div>
  `,
})
export class LangSwitch {
  readonly i18n = inject(I18nService);
}
