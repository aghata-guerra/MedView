import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { environment } from '../../../environments/environment';
import { PatientForm } from './patient-form';

const url = (cep: string) => `${environment.apiUrl}/api/v1/addresses/cep/${cep}`;

describe('PatientForm CEP lookup', () => {
  let form: PatientForm;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    });
    form = TestBed.createComponent(PatientForm).componentInstance;
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  function type(cep: string): void {
    form.cep.setValue(cep);
    form.onCepInput();
  }

  it('fills street, city and state and keeps them editable', () => {
    type('55641-000');
    http.expectOne(url('55641000')).flush({
      cep: '55641000', street: 'Rua A', neighborhood: 'Centro', city: 'Gravatá', state: 'PE',
    });
    expect(form.form.controls.address.getRawValue()).toEqual({ street: 'Rua A', city: 'Gravatá', state: 'PE' });
    expect(form.form.controls.address.enabled).toBe(true);
  });

  it('keeps the typed street when the CEP has none', () => {
    form.form.controls.address.controls.street.setValue('Sítio Novo, 3');
    type('55640000');
    http.expectOne(url('55640000')).flush({
      cep: '55640000', street: '', neighborhood: '', city: 'Gravatá', state: 'PE',
    });
    expect(form.form.controls.address.controls.street.value).toBe('Sítio Novo, 3');
    expect(form.cepMessage()?.key).toBe('cep.foundNoStreet');
  });

  for (const [status, key] of [[400, 'cep.invalid'], [404, 'cep.notFound'], [502, 'cep.unavailable']] as const) {
    it(`shows a friendly message on ${status}`, () => {
      type('12345678');
      http.expectOne(url('12345678')).flush({ detail: 'x' }, { status, statusText: 'Error' });
      expect(form.cepMessage()).toEqual({ key, isError: true });
    });
  }

  it('does not call the API with an incomplete CEP', () => {
    type('5564');
    form.checkCep();
    expect(form.cepMessage()?.key).toBe('cep.invalid');
  });

  it('ignores the answer of a CEP that was replaced', () => {
    type('11111111');
    const old = http.expectOne(url('11111111'));
    type('22222222');
    expect(old.cancelled).toBe(true);
    http.expectOne(url('22222222')).flush({}, { status: 404, statusText: 'Not Found' });
  });
});
