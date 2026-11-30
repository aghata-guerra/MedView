import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import { AddressLookup } from './models';

/** Calls to /api/v1/addresses. */
@Injectable({ providedIn: 'root' })
export class AddressService {
  private readonly http = inject(HttpClient);

  /** 400 invalid CEP, 404 CEP not found, 502 ViaCEP unavailable. */
  findByCep(cep: string): Observable<AddressLookup> {
    return this.http.get<AddressLookup>(`${environment.apiUrl}/api/v1/addresses/cep/${encodeURIComponent(cep)}`);
  }
}
