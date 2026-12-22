import { HttpClient, HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { Injectable, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, firstValueFrom, throwError } from 'rxjs';
import { Product, ProductInput } from '../inventory';

// Same origin: Angular proxies these requests in development; ASP.NET serves production.
const API = '/api';
export interface Session { accessToken: string; username: string; role: 'Admin' | 'Viewer' }

@Injectable({ providedIn: 'root' })
export class AuthService {
  private http = inject(HttpClient);
  private router = inject(Router);
  // ponytail: in-memory token keeps credentials out of persistent browser storage.
  readonly session = signal<Session | null>(null);
  readonly expired = signal(false);
  async login(username: string, password: string) {
    const session = await firstValueFrom(this.http.post<Session>(API + '/auth/login', { username: username.trim(), password }));
    this.session.set(session);
    this.expired.set(false);
  }
  logout(expired = false) {
    this.session.set(null);
    this.expired.set(expired);
    void this.router.navigate(['/login']);
  }
}
export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const auth = inject(AuthService);
  const token = auth.session()?.accessToken;
  if (!token || !req.url.startsWith(API + '/products')) return next(req);
  return next(req.clone({ setHeaders: { Authorization: 'Bearer ' + token } })).pipe(
    catchError((error: HttpErrorResponse) => {
      if (error.status === 401 && auth.session()?.accessToken === token) auth.logout(true);
      return throwError(() => error);
    })
  );
};
@Injectable({ providedIn: 'root' })
export class ProductService {
  private http = inject(HttpClient);
  private url = API + '/products';
  list() { return this.http.get<Product[]>(this.url); }
  get(id: string) { return this.http.get<Product>(this.url + '/' + encodeURIComponent(id)); }
  create(input: ProductInput) { return this.http.post<Product>(this.url, input); }
  update(id: string, input: ProductInput) { return this.http.put<void>(this.url + '/' + encodeURIComponent(id), input); }
  remove(id: number) { return this.http.delete<void>(this.url + '/' + id); }
}
export function errorMessage(e: unknown): string {
  if (!(e instanceof HttpErrorResponse)) return 'Terjadi kesalahan. Silakan coba lagi.';
  if (e.status === 0) return 'Backend tidak dapat dihubungi. Pastikan API berjalan.';
  if (e.status === 401) return 'Username/password salah atau sesi berakhir.';
  if (e.status === 403) return 'Anda tidak memiliki izin untuk tindakan ini.';
  if (e.status === 404) return 'Produk tidak ditemukan.';
  if (e.status === 409) return 'Kode produk sudah digunakan.';
  if (e.status === 429) return 'Terlalu banyak percobaan. Tunggu satu menit.';
  if (e.status === 400 && e.error?.errors) {
    const errors = Object.values(e.error.errors).flat().filter(x => typeof x === 'string');
    if (errors.length) return errors.join(' ');
  }
  return 'Permintaan gagal (HTTP ' + e.status + ').';
}
