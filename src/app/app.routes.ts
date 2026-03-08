import { Routes } from '@angular/router';

export const routes: Routes = [
  {
    path: 'session/:token',
    loadComponent: () =>
      import('./pages/session/session.component').then(m => m.SessionComponent),
  },
  {
    path: '**',
    redirectTo: '',
  },
];
