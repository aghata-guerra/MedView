import { TestBed } from '@angular/core/testing';
import { I18nService } from './i18n.service';
import { en } from './en';
import { pt } from './pt';

describe('I18nService', () => {
  beforeEach(() => sessionStorage.clear());

  it('starts in English', () => {
    const i18n = TestBed.inject(I18nService);
    expect(i18n.lang()).toBe('en');
    expect(i18n.t('nav.home')).toBe('Dashboard');
  });

  it('switches to Portuguese', () => {
    const i18n = TestBed.inject(I18nService);
    i18n.setLang('pt');
    expect(i18n.t('nav.home')).toBe('Painel');
    expect(i18n.t('risk.HIGH')).toBe('Alto risco');
  });

  it('fills in placeholders', () => {
    const i18n = TestBed.inject(I18nService);
    expect(i18n.t('common.years', { n: 42 })).toBe('42 years old');
  });

  it('formats dates for each language', () => {
    const i18n = TestBed.inject(I18nService);
    expect(i18n.date('2026-03-14')).toBe('3/14/2026');
    i18n.setLang('pt');
    expect(i18n.date('2026-03-14')).toBe('14/03/2026');
  });

  it('has a Portuguese text for every English key', () => {
    for (const key of Object.keys(en) as (keyof typeof en)[]) {
      expect(pt[key], key).toBeTruthy();
    }
  });
});
