import { DOCUMENT } from '@angular/common';
import { inject } from '@angular/core';
import { Routes } from '@angular/router';
import { LandingComponent } from './landing/landing.component';

const loadReader = () =>
  import('./chapters/chapters.component').then(({ ChaptersComponent }) => ChaptersComponent);

export const routes: Routes = [
  {
    path: '',
    pathMatch: 'full',
    canMatch: [() => {
      const hostname = inject(DOCUMENT).location.hostname;
      return hostname === 'www.gita-abhyasa.info' || hostname === 'gita-abhyasa.info';
    }],
    component: LandingComponent,
    title: 'Gita Abhyasa',
  },
  { path: '', pathMatch: 'full', loadComponent: loadReader, title: 'Bhagavad Gita' },
  { path: 'home', component: LandingComponent, title: 'Gita Abhyasa' },
  { path: 'gita', loadComponent: loadReader, title: 'Bhagavad Gita' },
  { path: 'index.html', redirectTo: '', pathMatch: 'full' },
  { path: 'gita/index.html', redirectTo: 'gita', pathMatch: 'full' },
  { path: '**', loadComponent: loadReader, title: 'Bhagavad Gita' },
];
