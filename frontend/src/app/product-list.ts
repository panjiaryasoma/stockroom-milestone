import { Component, inject, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { AuthService, ProductService, errorMessage } from './api';
import { Product, Query, SortKey, defaultQuery, money, selectProducts, stockStatus, summarize, toCsv } from '../inventory';

@Component({
  imports: [FormsModule, RouterLink],
  template: `
    <header class="page-header"><div><h1>Inventori</h1><p class="muted">Kelola persediaan dan pantau stok produk.</p></div>
      @if (admin) { <a class="primary" routerLink="/products/new">+ Tambah produk</a> }
    </header>
    <section class="stats" aria-label="Ringkasan inventori">
      @for (stat of stats; track stat.label) {
        <article class="stat"><span>{{stat.label}}</span><strong>{{loading ? '…' : stat.value}}</strong></article>
      }
    </section>
    @if (notice) { <p role="status" class="notice">{{notice}}</p> }
    @if (error) { <div role="alert" class="error">{{error}} <button (click)="refresh()" [disabled]="loading || busy">Coba lagi</button></div> }
    <section class="panel">
      <header class="panel-header"><h2>Daftar produk <span class="count">{{products.length}}</span></h2>
        <button class="secondary" (click)="exportCsv()" [disabled]="loading || !visible.length">Export CSV</button></header>
      <div class="filters">
        <label class="search">Cari produk<input placeholder="Nama atau kode" [(ngModel)]="query.search"></label>
        <label>Kondisi stok<select [(ngModel)]="query.stock"><option value="all">Semua</option><option value="available">Tersedia</option><option value="low">Menipis</option><option value="empty">Habis</option></select></label>
        <label>Status<select [(ngModel)]="query.active"><option value="all">Semua</option><option value="active">Aktif</option><option value="inactive">Nonaktif</option></select></label>
        <label>Urutkan<select [(ngModel)]="query.sort"><option value="name">Nama produk</option><option value="code">Kode produk</option><option value="price">Harga</option><option value="stock">Jumlah stok</option><option value="id">ID</option></select></label>
        <label>Arah<select [(ngModel)]="query.order"><option value="asc">Menaik ↑</option><option value="desc">Menurun ↓</option></select></label>
      </div>
      <div class="table-meta"><span>{{visible.length}} dari {{products.length}} produk</span><button class="text-button" (click)="reset()">Reset filter</button><button class="text-button" (click)="refresh()" [disabled]="loading || busy">↻ Refresh</button></div>
      <div class="table-wrap"><table>
        <thead><tr>
          @for (col of columns; track col.key) { <th [attr.aria-sort]="query.sort === col.key ? (query.order === 'asc' ? 'ascending' : 'descending') : 'none'" scope="col"><button class="sort-head" (click)="sortBy(col.key)">{{col.label}} {{query.sort === col.key ? (query.order === 'asc' ? '↑' : '↓') : '↕'}}</button></th> }
          <th scope="col">Kondisi</th><th scope="col">Status</th><th scope="col">Aksi</th>
        </tr></thead>
        <tbody>
          @if (loading) { <tr><td colspan="7" class="empty">Memuat inventori…</td></tr> }
          @else if (!visible.length) { <tr><td colspan="7" class="empty">{{error ? 'Data belum dapat dimuat.' : products.length ? 'Tidak ada produk yang cocok.' : 'Belum ada produk.'}}</td></tr> }
          @else {
            @for (p of visible; track p.id) {
              <tr><td class="mono">{{p.code}}</td><td><strong><a [routerLink]="['/products', p.id]">{{p.name}}</a></strong></td><td class="number">{{money(p.price)}}</td><td class="number">{{p.stock}}</td><td><span [class]="'chip ' + stockStatus(p.stock)">{{statusLabels[stockStatus(p.stock)]}}</span></td><td><span [class]="p.isActive ? 'chip active' : 'chip inactive'">{{p.isActive ? 'Aktif' : 'Nonaktif'}}</span></td><td><div class="row-actions">
                <a class="text-button" [routerLink]="['/products', p.id]">Detail</a>
                @if (admin) {
                  <a class="text-button" [routerLink]="['/products', p.id, 'edit']">Edit</a>
                  <button class="delete" (click)="remove(p)" [disabled]="busy">Hapus</button>
                }
              </div></td></tr>
            }
          }
        </tbody></table></div>
      <p class="panel-footer">Stok menipis: 1–4 unit. Nilai inventori = harga × stok. CSV mengikuti filter dan urutan.</p>
    </section>
  `
})
export class ProductListComponent implements OnInit {
  private api = inject(ProductService);
  private auth = inject(AuthService);
  products: Product[] = [];
  query: Query = {...defaultQuery};
  loading = true; busy = false; error = ''; notice = '';
  readonly money = money;
  readonly stockStatus = stockStatus;
  readonly statusLabels = {available:'Tersedia', low:'Menipis', empty:'Habis'};
  readonly columns: {key: SortKey; label: string}[] = [{key:'code',label:'Kode'},{key:'name',label:'Nama produk'},{key:'price',label:'Harga'},{key:'stock',label:'Stok'}];
  get admin() { return this.auth.session()?.role === 'Admin'; }
  get visible() { return selectProducts(this.products, this.query); }
  get stats() { const s = summarize(this.products); return [{label:'Total produk',value:s.products},{label:'Total stok',value:s.stock},{label:'Nilai inventori',value:money(s.value)},{label:'Stok menipis',value:s.low},{label:'Stok habis',value:s.empty}]; }
  ngOnInit() { this.notice = history.state?.notice ?? ''; if (this.notice) history.replaceState({...history.state, notice: undefined}, ''); void this.refresh(); }
  async refresh() {
    this.loading = true; this.error = '';
    try { this.products = await firstValueFrom(this.api.list()); }
    catch (e) { this.error = errorMessage(e); this.products = []; }
    finally { this.loading = false; }
  }
  reset() { this.query = {...defaultQuery}; }
  sortBy(key: SortKey) { this.query.order = this.query.sort === key && this.query.order === 'asc' ? 'desc' : 'asc'; this.query.sort = key; }
  async remove(product: Product) {
    if (!this.admin || this.busy || !window.confirm('Hapus produk ' + product.name + '? Tindakan ini tidak dapat dibatalkan.')) return;
    this.busy = true; this.error = ''; this.notice = '';
    try { await firstValueFrom(this.api.remove(product.id)); this.notice = 'Produk berhasil dihapus.'; await this.refresh(); }
    catch (e) { this.error = errorMessage(e); }
    finally { this.busy = false; }
  }
  exportCsv() {
    const url = URL.createObjectURL(new Blob(['\uFEFF', toCsv(this.visible)], {type:'text/csv;charset=utf-8'}));
    const a = document.createElement('a'); a.href = url; a.download = 'stockroom-products.csv'; a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
}
