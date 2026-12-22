import { Component, inject } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { AuthService, errorMessage } from './api';

@Component({
  imports: [ReactiveFormsModule],
  template: `
    <section class="login-card">
      <h1>Masuk</h1><p class="muted">Masuk menggunakan akun inventori.</p>
      <form [formGroup]="form" (ngSubmit)="submit()">
        <label>Username<input formControlName="username" autocomplete="username" maxlength="64"></label>
        <label>Password<input formControlName="password" type="password" autocomplete="current-password" maxlength="128"></label>
        @if (error || auth.expired()) { <p class="error" role="alert">{{error || 'Sesi berakhir. Silakan masuk kembali.'}}</p> }
        <button class="primary" [disabled]="busy || form.invalid">{{busy ? 'Memproses…' : 'Masuk'}}</button>
      </form>
    </section>
  `
})
export class LoginComponent {
  readonly auth = inject(AuthService);
  private router = inject(Router);
  readonly form = inject(FormBuilder).nonNullable.group({ username: ['', [Validators.required, Validators.maxLength(64)]], password: ['', [Validators.required, Validators.maxLength(128)]] });
  busy = false; error = '';
  async submit() {
    if (this.busy || this.form.invalid) return;
    this.busy = true; this.error = '';
    try {
      const {username, password} = this.form.getRawValue();
      await this.auth.login(username, password);
      this.form.reset();
      await this.router.navigate(['/products']);
    } catch (e) { this.error = errorMessage(e); }
    finally { this.busy = false; }
  }
}
