import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import { Triage, TriageRequest } from './models';

/** Calls to the triage endpoints. The doctor is taken from the token by the backend. */
@Injectable({ providedIn: 'root' })
export class TriageService {
  private readonly http = inject(HttpClient);
  private readonly api = environment.apiUrl;

  create(patientId: number, body: TriageRequest): Observable<Triage> {
    return this.http.post<Triage>(`${this.api}/api/v1/patients/${patientId}/triages`, body);
  }

  getById(id: number): Observable<Triage> {
    return this.http.get<Triage>(`${this.api}/api/v1/triages/${id}`);
  }

  /** Patient history, most recent first. */
  listByPatient(patientId: number): Observable<Triage[]> {
    return this.http.get<Triage[]>(`${this.api}/api/v1/patients/${patientId}/triages`);
  }
}
