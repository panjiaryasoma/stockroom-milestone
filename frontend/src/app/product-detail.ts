import { Component, inject, OnInit } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { AuthService, ProductService, errorMessage } from './api';
import { money, Product, stockStatus } from '../inventory';

@Component({
  imports: [RouterLink],
  template: `
    <a routerLink="/products" class="back-link">← Daftar produk</a>
    @if (loading) { <p role="status" class="muted">Memuat produk…</p> }
    @if (error) { <p role="alert" class="error">{{error}}</p> }
    @if (product; as p) {
      <header class="page-header"><div><p class="mono">{{p.code}}</p><h1>{{p.name}}</h1></div>
        @if (admin) { <a class="primary" [routerLink]="['/products', p.id, 'edit']">Edit produk</a> }
      </header>
      <dl class="detail-grid">
        <div><dt>Harga</dt><dd>{{money(p.price)}}</dd></div>
        <div><dt>Stok</dt><dd>{{p.stock}} unit</dd></div>
        <div><dt>Kondisi stok</dt><dd [class]="stockStatus(p.stock)">{{statusLabels[stockStatus(p.stock)]}}</dd></div>
        <div><dt>Status</dt><dd>{{p.isActive ? 'Aktif' : 'Nonaktif'}}</dd></div>
      </dl>
      @if (admin) { <button class="delete detail-delete" (click)="remove(p)" [disabled]="busy">{{busy ? 'Menghapus…' : 'Hapus produk'}}</button> }
    } @else if (!loading) { <button class="secondary" (click)="load()">Coba lagi</button> }
  `
})
export class ProductDetailComponent implements OnInit {
  private api = inject(ProductService);
  private auth = inject(AuthService);
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  product: Product | null = null; loading = true; busy = false; error = '';
  money = money; stockStatus = stockStatus; statusLabels = {available:'Tersedia',low:'Menipis',empty:'Habis'};
  get admin() { return this.auth.session()?.role === 'Admin'; }
  ngOnInit() { void this.load(); }
  async load() {
    this.loading = true; this.error = '';
    try { this.product = await firstValueFrom(this.api.get(this.route.snapshot.paramMap.get('id')!)); }
    catch(e) { this.error = errorMessage(e); }
    finally { this.loading = false; }
  }
  async remove(product: Product) {
    if (this.busy || !this.admin || !window.confirm('Hapus produk ' + product.name + '?')) return;
    this.busy = true; this.error = '';
    try { await firstValueFrom(this.api.remove(product.id)); await this.router.navigate(['/products'], {state:{notice:'Produk berhasil dihapus.'}}); }
    catch(e) { this.error = errorMessage(e); }
    finally { this.busy = false; }
  }
}
