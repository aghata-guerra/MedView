import { TestBed } from '@angular/core/testing';
import { ThemeService } from './theme.service';

describe('ThemeService', () => {
  beforeEach(() => localStorage.clear());

  it('starts light', () => {
    const theme = TestBed.inject(ThemeService);
    TestBed.tick();
    expect(theme.theme()).toBe('light');
    expect(document.documentElement.dataset['theme']).toBe('light');
  });

  it('toggles to dark and saves the choice', () => {
    const theme = TestBed.inject(ThemeService);
    theme.toggle();
    TestBed.tick();
    expect(document.documentElement.dataset['theme']).toBe('dark');
    expect(localStorage.getItem('medview.theme')).toBe('dark');
  });

  it('restores a saved dark theme', () => {
    localStorage.setItem('medview.theme', 'dark');
    expect(TestBed.inject(ThemeService).theme()).toBe('dark');
  });
});
