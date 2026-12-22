import { Component, inject, signal } from '@angular/core';
import { RouterLink, RouterOutlet, RouterLinkActive } from '@angular/router';
import { AuthService } from './api';

@Component({
  selector: 'stockroom-app',
  imports: [RouterOutlet, RouterLink, RouterLinkActive],
  template: `
    <header class="topbar">
      <a [routerLink]="auth.session() ? '/products' : '/login'" class="brand">Stockroom <small>Inventory</small></a>
      <nav class="topnav" aria-label="Navigasi tambahan">
        @if (auth.session()) { <a href="/swagger/index.html" target="_blank" rel="noreferrer">API docs</a> }
        <button type="button" class="theme-toggle" [attr.aria-pressed]="dark()" (click)="toggleTheme()">{{ dark() ? 'Dark mode: On' : 'Dark mode: Off' }}</button>
        @if (auth.session()) { <button class="theme-toggle" (click)="auth.logout()">Keluar</button> }
      </nav>
    </header>
    <div [class.shell]="!!auth.session()">
      @if (auth.session(); as session) {
        <aside class="sidebar">
          <div class="sidebar-account"><span class="nav-label">Inventory workspace</span><strong>{{session.username}}</strong><small>{{session.role}} · ASP.NET Core · SQLite</small></div>
          <nav aria-label="Navigasi utama">
            <a routerLink="/products" routerLinkActive="nav-active" [routerLinkActiveOptions]="{exact:true}">Daftar produk</a>
            @if (session.role === 'Admin') { <a routerLink="/products/new" routerLinkActive="nav-active">Tambah produk</a> }
          </nav>
        </aside>
      }
      <main id="content" tabindex="-1" [class.login-page]="!auth.session()"><router-outlet /></main>
    </div>
  `
})
export class AppComponent {
  auth = inject(AuthService);
  dark = signal(this.initialTheme());
  constructor() { this.applyTheme(); }
  initialTheme() {
    try { const saved = localStorage.getItem('stockroom-theme'); if (saved) return saved === 'dark'; } catch {}
    return window.matchMedia('(prefers-color-scheme: dark)').matches;
  }
  toggleTheme() { this.dark.update(v => !v); this.applyTheme(); }
  applyTheme() {
    const value = this.dark() ? 'dark' : 'light';
    document.documentElement.dataset['theme'] = value;
    try { localStorage.setItem('stockroom-theme', value); } catch {}
  }
}
