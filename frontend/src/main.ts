import { inject, provideZoneChangeDetection } from '@angular/core';
import { bootstrapApplication } from '@angular/platform-browser';
import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { CanActivateFn, provideRouter, Router, Routes } from '@angular/router';
import { AppComponent } from './app/app';
import { AuthService, authInterceptor } from './app/api';
import { LoginComponent } from './app/login';
import { ProductListComponent } from './app/product-list';
import { ProductFormComponent } from './app/product-form';
import { ProductDetailComponent } from './app/product-detail';

const signedIn: CanActivateFn = () => inject(AuthService).session() !== null || inject(Router).createUrlTree(['/login']);
const admin: CanActivateFn = () => {
  const session = inject(AuthService).session();
  return session?.role === 'Admin' || inject(Router).createUrlTree([session ? '/products' : '/login']);
};
const routes: Routes = [
  { path: '', redirectTo: 'products', pathMatch: 'full' },
  { path: 'login', component: LoginComponent, canActivate: [() => !inject(AuthService).session() || inject(Router).createUrlTree(['/products'])] },
  { path: 'products', component: ProductListComponent, canActivate: [signedIn] },
  { path: 'products/new', component: ProductFormComponent, canActivate: [admin] },
  { path: 'products/:id/edit', component: ProductFormComponent, canActivate: [admin] },
  { path: 'products/:id', component: ProductDetailComponent, canActivate: [signedIn] },
  { path: '**', redirectTo: 'products' }
];
bootstrapApplication(AppComponent, {
  providers: [provideZoneChangeDetection(), provideRouter(routes), provideHttpClient(withInterceptors([authInterceptor]))]
}).catch(console.error);
