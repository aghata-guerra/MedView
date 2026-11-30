import { Routes } from '@angular/router';
import { authGuard, guestGuard } from './core/auth.guard';
import { Shell } from './layout/shell';
import { Login } from './pages/login/login';
import { Register } from './pages/register/register';
import { Home } from './pages/home/home';
import { PatientList } from './pages/patient-list/patient-list';
import { PatientForm } from './pages/patient-form/patient-form';
import { PatientDetail } from './pages/patient-detail/patient-detail';
import { TriageForm } from './pages/triage-form/triage-form';
import { TriageResult } from './pages/triage-result/triage-result';
import { Assessment } from './pages/assessment/assessment';

// Titles are translation keys (see core/i18n/en.ts), shown in the current language.
export const routes: Routes = [
  // Public pages
  { path: 'login', component: Login, canActivate: [guestGuard], title: 'title.login' },
  { path: 'register', component: Register, canActivate: [guestGuard], title: 'title.register' },

  // Pages that require a logged-in doctor, all inside the layout with the header
  {
    path: '',
    component: Shell,
    canActivate: [authGuard],
    children: [
      { path: '', pathMatch: 'full', redirectTo: 'home' },
      { path: 'home', component: Home, title: 'title.home' },
      { path: 'patients', component: PatientList, title: 'title.patients' },
      { path: 'patients/new', component: PatientForm, title: 'title.patientNew' },
      { path: 'patients/:id', component: PatientDetail, title: 'title.patientDetail' },
      { path: 'patients/:id/edit', component: PatientForm, title: 'title.patientEdit' },
      { path: 'assessment/:id', component: TriageForm, title: 'title.assessmentForm' },
      { path: 'assessment', component: Assessment, title: 'title.assessment' },
      { path: 'triages/:id', component: TriageResult, title: 'title.result' },
    ],
  },

  { path: '**', redirectTo: '' },
];
