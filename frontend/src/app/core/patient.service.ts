import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import { Patient, PatientRequest } from './models';

/** Calls to /api/v1/patients. */
@Injectable({ providedIn: 'root' })
export class PatientService {
  private readonly http = inject(HttpClient);
  private readonly url = `${environment.apiUrl}/api/v1/patients`;

  /** Searches by part of the name (case-insensitive). Without a name, lists everyone. */
  search(name = ''): Observable<Patient[]> {
    const params = name.trim() ? new HttpParams().set('name', name.trim()) : undefined;
    return this.http.get<Patient[]>(this.url, { params });
  }

  getById(id: number): Observable<Patient> {
    return this.http.get<Patient>(`${this.url}/${id}`);
  }

  create(body: PatientRequest): Observable<Patient> {
    return this.http.post<Patient>(this.url, body);
  }

  /** Answers 204 with no body. */
  update(id: number, body: PatientRequest): Observable<void> {
    return this.http.put<void>(`${this.url}/${id}`, body);
  }

  /** 409 if the patient already has triages (clinical history cannot be deleted). */
  delete(id: number): Observable<void> {
    return this.http.delete<void>(`${this.url}/${id}`);
  }
}
