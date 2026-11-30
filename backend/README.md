# MedView API (backend)

REST API that supports clinical triage of patients in the diabetes and hypertension risk groups.
Built with Java 21, Spring Boot, JPA and H2, following the **MVC pattern** in layers.

## Run

```
cd backend
./mvnw spring-boot:run
```

- Swagger UI: http://localhost:8080/swagger-ui.html
- H2 console: http://localhost:8080/h2-console (JDBC URL `jdbc:h2:file:./data/medview-db`, user `sa`, empty password)

## Tests

```
./mvnw test
```

## Architecture (MVC)

```
com.guerra.medview
├── controller     C - receives the HTTP request, validates the body, calls the service, returns the status code
├── service        business rules, transactions
├── repository     data access (Spring Data JPA)
├── model          M - JPA entities: Patient, Address, Doctor, Triage
├── security       JWT issuing (JwtService)
├── dto            V - the JSON the client sends and receives (records)
├── exception      domain exceptions and the global handler that turns them into HTTP responses
└── config         Spring Security (stateless JWT) and OpenAPI (Swagger) configuration
```

In a REST API the **View** is the JSON representation of the data, built here by the DTOs
(`PatientRequest`, `PatientResponse`, ...). The Angular front end renders it for the user.

Request flow: `Controller -> Service -> Repository -> Model (database)`, and back as a DTO.

## Authentication

Every endpoint except `/api/v1/auth/**`, Swagger and the H2 console requires `Authorization: Bearer <token>`.
Doctors register (CPF validated, password stored as a BCrypt hash) and log in to get a JWT (HS256).
In Swagger UI, call `POST /api/v1/auth/login`, copy the token and press **Authorize**.

The signing secret comes from the `JWT_SECRET` environment variable (at least 32 characters).
`application.yml` has a development default; set your own outside development.

## CORS

The browser only lets the Angular app call the API if the API allows its origin.
Allowed origins come from `medview.cors.allowed-origins` (env `CORS_ORIGINS`, comma separated);
the default is `http://localhost:4200`. When the front end is deployed, add its URL, e.g.
`CORS_ORIGINS=http://localhost:4200,https://medview.vercel.app`.

## Endpoints

| Method | Path                                | Success | Errors   |
|--------|-------------------------------------|---------|----------|
| POST   | `/api/v1/auth/register`             | 201 (public) | 400, 409 |
| POST   | `/api/v1/auth/login`                | 200 + token (public) | 400, 401 |
| POST   | `/api/v1/patients`                  | 201 + `Location` header and body | 400 |
| GET    | `/api/v1/patients?name=`            | 200 + list (all patients when `name` is omitted) | |
| GET    | `/api/v1/patients/{id}`             | 200     | 404      |
| PUT    | `/api/v1/patients/{id}`             | 204     | 400, 404 |
| DELETE | `/api/v1/patients/{id}`             | 204     | 404, 409 (patient has triages) |
| POST   | `/api/v1/patients/{patientId}/triages` | 201 + `Location` header and body | 400, 404, 422 |
| GET    | `/api/v1/patients/{patientId}/triages` | 200 + history, most recent first | 404 |
| GET    | `/api/v1/triages/{id}`              | 200     | 404      |
| GET    | `/api/v1/addresses/cep/{cep}`       | 200 + address (calls the external ViaCEP API) | 400, 404, 502 |

The patient and triage endpoints also answer **401** when the token is missing or invalid.

Patient body (`birthDate` is required because age is a risk factor):

```json
{
  "name": "Maria Silva",
  "birthDate": "1980-05-20",
  "address": { "street": "Rua da Aurora, 100", "city": "Recife", "state": "PE" },
  "transferredFromAnotherHospital": false
}
```

Triage body (the doctor comes from the token, the age is computed from the birth date;
omitted comorbidity flags count as `false`):

```json
{
  "systolicPressure": 150,
  "diastolicPressure": 95,
  "glucoseMgDl": 180,
  "fasting": true,
  "diabetes": true,
  "hypertension": true,
  "cardiovascularDisease": false,
  "kidneyDisease": false,
  "obesity": false,
  "notes": "first visit"
}
```

Error rules: **400** invalid fields (body has an `errors` map), **404** patient/triage not found,
**409** duplicate doctor or deleting a patient that has triages, **422** business rule broken
(systolic must be greater than diastolic).

## Demo data

For presentations, start the API with the `demo` profile. On an empty database it creates a doctor
(`demo@medview.com` / `demo12345`) and 10 patients from Gravata-PE with one triage each
(2 critical, 3 high, 2 moderate, 3 low), so the dashboard is not empty:

```
./mvnw spring-boot:run -Dspring-boot.run.profiles=demo
```

It does nothing if the demo doctor already exists. Without the profile nothing is created.
## External API (ViaCEP)

`GET /api/v1/addresses/cep/{cep}` calls the public **ViaCEP** API (https://viacep.com.br) and returns
`{cep, street, neighborhood, city, state}`, so the patient form can fill the address from the CEP.
The call has timeouts (3 s to connect, 5 s to read); if ViaCEP is down the API answers **502** instead of hanging.
The URL can be changed with `VIACEP_URL`. The tests replace the external API with a mock server (no internet needed).

## Database

The `triages` table has foreign keys `patient_id -> patients` and `doctor_id -> doctors`.
`patients` got a new `birth_date` column; if the app fails to start because of an old local database,
delete the `backend/data` folder (it is recreated empty on the next run).
