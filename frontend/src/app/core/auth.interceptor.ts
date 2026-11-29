import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { catchError, throwError } from 'rxjs';
import { environment } from '../../environments/environment';
import { AuthService } from './auth.service';

/**
 * Runs on every HTTP call:
 * 1. adds "Authorization: Bearer <token>" to API calls (except /api/v1/auth);
 * 2. if the API answers 401, clears the token and sends the user to the login page.
 */
export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const auth = inject(AuthService);
  const token = auth.token();
  const isApiCall = req.url.startsWith(environment.apiUrl);
  const isAuthCall = req.url.startsWith(`${environment.apiUrl}/api/v1/auth`);

  const request =
    token && isApiCall && !isAuthCall
      ? req.clone({ setHeaders: { Authorization: `Bearer ${token}` } })
      : req;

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
