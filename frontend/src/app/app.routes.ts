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

export const routes: Routes = [
  // Public pages
  { path: 'login', component: Login, canActivate: [guestGuard], title: 'MedView – Entrar' },
  { path: 'register', component: Register, canActivate: [guestGuard], title: 'MedView – Criar conta' },

  // Pages that require a logged-in doctor, all inside the layout with the header
  {
    path: '',
    component: Shell,
    canActivate: [authGuard],
    children: [
      { path: '', pathMatch: 'full', redirectTo: 'home' },
      { path: 'home', component: Home, title: 'MedView – Painel' },
      { path: 'patients', component: PatientList, title: 'MedView – Pacientes' },
      { path: 'patients/new', component: PatientForm, title: 'MedView – Novo paciente' },
      { path: 'patients/:id', component: PatientDetail, title: 'MedView – Histórico do paciente' },
      { path: 'patients/:id/edit', component: PatientForm, title: 'MedView – Editar paciente' },
      { path: 'assessment/:id', component: TriageForm, title: 'MedView – Nova avaliação' },
      { path: 'assessment', component: Assessment, title: 'MedView – Avaliação de risco' },
      { path: 'triages/:id', component: TriageResult, title: 'MedView – Resultado da triagem' },
    ],
  },

  { path: '**', redirectTo: '' },
];
