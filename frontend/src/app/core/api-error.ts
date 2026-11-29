import { HttpErrorResponse } from '@angular/common/http';
import { ProblemDetail } from './models';

/** Field errors of a 400 response ({field: message}), used next to each form input. */
export function fieldErrors(error: unknown): Record<string, string> {
  if (error instanceof HttpErrorResponse) {
    return (error.error as ProblemDetail | null)?.errors ?? {};
  }
  return {};
}

/** A readable message for any API error. */
export function errorMessage(error: unknown, fallback = 'Algo deu errado. Tente novamente.'): string {
  if (!(error instanceof HttpErrorResponse)) return fallback;
  if (error.status === 0) {
    return 'Não foi possível conectar à API. Verifique se o backend está rodando.';
  }
  const problem = error.error as ProblemDetail | null;
  return problem?.detail || problem?.title || fallback;
}
