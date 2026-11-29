import { HttpErrorResponse } from '@angular/common/http';
import { ProblemDetail } from './models';

/**
 * Field errors of a 400 response ({field: message}), used next to each form input.
 * (General error messages are built by I18nService.apiError, in the current language.)
 */
export function fieldErrors(error: unknown): Record<string, string> {
  if (error instanceof HttpErrorResponse) {
    return (error.error as ProblemDetail | null)?.errors ?? {};
  }
  return {};
}
