import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { catchError, throwError } from 'rxjs';
import { environment } from '../../environments/environment';
import { AuthService } from './auth.service';
import { I18nService } from './i18n/i18n.service';

/**
 * Runs on every HTTP call:
 * 0. sends "Accept-Language", so the API validation messages follow the EN | PT switch;
 * 1. adds "Authorization: Bearer <token>" to API calls (except /api/v1/auth);
 * 2. if the API answers 401, clears the token and sends the user to the login page.
 */
export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const auth = inject(AuthService);
  const i18n = inject(I18nService);
  const token = auth.token();
  const isApiCall = req.url.startsWith(environment.apiUrl);
  const isAuthCall = req.url.startsWith(`${environment.apiUrl}/api/v1/auth`);

  const headers: Record<string, string> = {};
  if (isApiCall) headers['Accept-Language'] = i18n.locale();
  if (isApiCall && !isAuthCall && token) headers['Authorization'] = `Bearer ${token}`;
  const request = req.clone({ setHeaders: headers });

  return next(request).pipe(
    catchError((error: HttpErrorResponse) => {
      // On /auth/login a 401 just means wrong password; the login page shows it.
      if (error.status === 401 && !isAuthCall) {
        auth.logout(true);
      }
      return throwError(() => error);
    }),
  );
};
