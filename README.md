# MedView

Clinical triage support platform for patients at risk of **diabetes and hypertension**, used by doctors and designed around the city of Gravatá-PE, Brazil. Academic project (UNIT), not for real clinical use.

## Live demo
- App: https://med-view-najd.vercel.app
- API docs (Swagger): https://medview-jg69.onrender.com/swagger-ui.html
- Demo login: `demo@medview.com` / `demo12345`

The free server sleeps when idle, so the first request may take about a minute. Data is reset on restart. Use fictional data only.

## How it works
Doctor logs in → registers or finds a patient → fills in the triage → the system classifies the risk (Low, Moderate, High, Critical) → suggests a referral.

## Tech stack
- Backend: Java 21, Spring Boot (MVC), H2, JWT, Swagger
- Frontend: Angular, SCSS, ApexCharts, English and Portuguese
- External API: ViaCEP (address lookup)
- Hosting: Render (API) and Vercel (web app)

More details in [backend/README.md](backend/README.md).
