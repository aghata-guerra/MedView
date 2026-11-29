import { HttpErrorResponse } from '@angular/common/http';
import { Injectable, computed, effect, signal } from '@angular/core';
import { ProblemDetail, Referral, RiskLevel } from '../models';
import { TranslationKey, en } from './en';
import { pt } from './pt';

export type Lang = 'en' | 'pt';

const DICTIONARIES: Record<Lang, Record<TranslationKey, string>> = { en, pt };
const STORAGE_KEY = 'medview.lang';

/**
 * Chooses the language of the screens (i18n = internationalization).
 * English is the default every time the site opens; the EN | PT button in the
 * header switches it, and the choice is kept while the browser tab is open.
 *
 * Usage in a component:  readonly t = inject(I18nService).t;
 * and in its template:   {{ t('nav.home') }}  or  {{ t('common.years', { n: 42 }) }}
 */
@Injectable({ providedIn: 'root' })
export class I18nService {
  readonly lang = signal<Lang>(readStoredLang());

  /** Locale used to format dates and numbers. */
  readonly locale = computed(() => (this.lang() === 'en' ? 'en-US' : 'pt-BR'));

  constructor() {
    // Keeps <html lang> and the stored choice in sync with the current language.
    effect(() => {
      const lang = this.lang();
      document.documentElement.lang = lang === 'en' ? 'en' : 'pt-BR';
      try {
        sessionStorage.setItem(STORAGE_KEY, lang);
      } catch {
        // storage unavailable: the choice just isn't remembered
      }
    });
  }

  setLang(lang: Lang): void {
    this.lang.set(lang);
  }

  /** Text of a key in the current language, with {placeholders} filled in. */
  readonly t = (key: TranslationKey, params?: Record<string, string | number>): string => {
    let text = DICTIONARIES[this.lang()][key];
    for (const [name, value] of Object.entries(params ?? {})) {
      text = text.replace(`{${name}}`, String(value));
    }
    return text;
  };

  /** Label of a risk level sent by the API; "Not classified" for old triages. */
  readonly riskLabel = (level: RiskLevel | null | undefined): string =>
    level ? this.t(`risk.${level}`) : this.t('risk.none');

  /** Label of a referral sent by the API; "–" when missing. */
  readonly referralLabel = (referral: Referral | null | undefined): string =>
    referral ? this.t(`referral.${referral}`) : '–';

  /** "1958-03-14" -> 03/14/1958 (EN) or 14/03/1958 (PT). */
  readonly date = (isoDate: string): string => {
    const [year, month, day] = isoDate.split('-').map(Number);
    return new Date(year, month - 1, day).toLocaleDateString(this.locale());
  };

  /** "2026-11-28T14:05:00" (local time, no time zone) -> short date and time. */
  readonly dateTime = (localDateTime: string): string =>
    new Date(localDateTime).toLocaleString(this.locale(), { dateStyle: 'short', timeStyle: 'short' });

  /** A readable message for any API error (backend messages are shown as they come). */
  readonly apiError = (error: unknown, fallback: TranslationKey = 'error.generic'): string => {
    if (!(error instanceof HttpErrorResponse)) return this.t(fallback);
    if (error.status === 0) return this.t('error.offline');
    const problem = error.error as ProblemDetail | null;
    // 400 with a field map: the details are shown next to each input.
    if (error.status === 400 && problem?.errors) return this.t('error.validation');
    return problem?.detail || problem?.title || this.t(fallback);
  };
}

function readStoredLang(): Lang {
  try {
    return sessionStorage.getItem(STORAGE_KEY) === 'pt' ? 'pt' : 'en';
  } catch {
    return 'en';
  }
}
