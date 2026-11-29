import { HttpClient } from '@angular/common/http';
import { Injectable, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { Observable, tap } from 'rxjs';
import { environment } from '../../environments/environment';
import { DoctorResponse, LoggedDoctor, LoginRequest, LoginResponse, RegisterRequest } from './models';

const TOKEN_KEY = 'medview.token';

/**
 * Login, registration and the JWT of the logged-in doctor.
 * The token is kept in sessionStorage: closing the browser tab ends the session.
 */
@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly router = inject(Router);
  private readonly url = `${environment.apiUrl}/api/v1/auth`;

  readonly token = signal<string | null>(readStoredToken());

  /** Doctor data decoded from the token; null when there is no valid token. */
  readonly doctor = computed(() => decodeToken(this.token()));
  readonly isLoggedIn = computed(() => this.doctor() !== null);

  login(body: LoginRequest): Observable<LoginResponse> {
    return this.http.post<LoginResponse>(`${this.url}/login`, body).pipe(
      tap((response) => {
        sessionStorage.setItem(TOKEN_KEY, response.token);
        this.token.set(response.token);
      }),
    );
  }

  register(body: RegisterRequest): Observable<DoctorResponse> {
    return this.http.post<DoctorResponse>(`${this.url}/register`, body);
  }

  /** Clears the token and goes to the login page. */
  logout(sessionExpired = false): void {
    sessionStorage.removeItem(TOKEN_KEY);
    this.token.set(null);
    this.router.navigate(['/login'], sessionExpired ? { queryParams: { expired: 1 } } : {});
  }
}

function readStoredToken(): string | null {
  try {
    return sessionStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
}

/** Reads the JWT payload (the middle part). Returns null if missing, malformed or expired. */
function decodeToken(token: string | null): LoggedDoctor | null {
  if (!token) return null;
  try {
    const base64 = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
    const bytes = Uint8Array.from(atob(base64), (c) => c.charCodeAt(0));
    const payload = JSON.parse(new TextDecoder().decode(bytes));
    if (payload.exp && payload.exp * 1000 < Date.now()) return null;
    return { id: String(payload.sub), name: payload.name ?? '', email: payload.email ?? '' };
  } catch {
    return null;
  }
}
