import { Routes } from '@angular/router';

export const routes: Routes = [
  {
    path: '',
    loadComponent: () =>
      import('./pages/admin/admin.component').then((m) => m.AdminComponent),
  },
  {
    path: 'session/:token',
    loadComponent: () =>
      import('./pages/session/session.component').then((m) => m.SessionComponent),
  },
  {
    path: '**',
    redirectTo: '',
  },
];
