import { Component, inject, OnInit } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators, AbstractControl } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { ProductService, errorMessage } from './api';
import { ProductInput } from '../inventory';

@Component({
  imports: [ReactiveFormsModule, RouterLink],
  template: `
    <a class="back-link" routerLink="/products">← Daftar produk</a>
    <header class="page-header"><div><h1>{{id ? 'Edit produk' : 'Tambah produk'}}</h1><p class="muted">Isi informasi produk dan jumlah persediaan.</p></div></header>
    @if (loading) { <p role="status" class="muted">Memuat produk…</p> }
    @if (error) { <p role="alert" class="error">{{error}}</p> }
    @if (!loading && ready) {
      <section class="panel editor product-editor">
        <form [formGroup]="form" (ngSubmit)="save()">
          <div class="form-grid">
            <label>Kode produk<input formControlName="code" maxlength="20" placeholder="PRD-001">
              @if (invalid('code')) { <span class="field-error">Isi kode produk, maksimum 20 karakter.</span> }
            </label>
            <label>Nama produk<input formControlName="name" maxlength="100" placeholder="Nama produk">
              @if (invalid('name')) { <span class="field-error">Isi nama produk (3–100 karakter).</span> }
            </label>
            <label>Harga (Rp)<input type="number" formControlName="price" min="1" step="0.01">
              @if (invalid('price')) { <span class="field-error">Harga minimal Rp1.</span> }
            </label>
            <label>Jumlah stok<input type="number" formControlName="stock" min="0" step="1" max="2147483647">
              @if (invalid('stock')) { <span class="field-error">Stok harus berupa bilangan bulat nonnegatif.</span> }
            </label>
          </div>
          <label class="check"><input type="checkbox" formControlName="isActive"> Produk aktif</label>
          <div class="actions"><button type="button" class="secondary" (click)="cancel()" [disabled]="busy">Batal</button><button class="primary" [disabled]="busy">{{busy ? 'Menyimpan…' : 'Simpan produk'}}</button></div>
        </form>
      </section>
    } @else if (!loading && id) { <button class="secondary" (click)="load()">Coba lagi</button> }
  `
})
export class ProductFormComponent implements OnInit {
  private api = inject(ProductService);
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  readonly id = this.route.snapshot.paramMap.get('id');
  readonly form = inject(FormBuilder).group({
    code: ['', [Validators.required, Validators.maxLength(20), Validators.pattern(/^(?=.*\S)[^\x00-\x1F\x7F]+$/)]],
    name: ['', [Validators.required, Validators.maxLength(100), Validators.pattern(/^(?=.*\S)[^\x00-\x1F\x7F]+$/), (control: AbstractControl) => String(control.value ?? "").trim().length >= 3 ? null : {minlength: true}]],
    price: [null as number | null, [Validators.required, Validators.min(1)]],
    stock: [null as number | null, [Validators.required, Validators.min(0), Validators.max(2147483647), Validators.pattern(/^\d+$/)]],
    isActive: [true]
  });
  loading = !!this.id; ready = !this.id; busy = false; error = '';
  ngOnInit() { if (this.id) void this.load(); }
  invalid(key: 'code'|'name'|'price'|'stock') { const c = this.form.controls[key]; return c.invalid && c.touched; }
  async load() {
    if (!this.id) return;
    this.loading = true; this.error = ''; this.ready = false;
    try { const p = await firstValueFrom(this.api.get(this.id)); this.form.patchValue(p); this.ready = true; }
    catch (e) { this.error = errorMessage(e); }
    finally { this.loading = false; }
  }
  cancel() { void this.router.navigate(['/products']); }
  async save() {
    if (this.busy || !this.ready) return;
    this.form.markAllAsTouched();
    if (this.form.invalid) return;
    const value = this.form.getRawValue();
    const input: ProductInput = { code: value.code!.trim(), name: value.name!.trim(), price: value.price!, stock: value.stock!, isActive: !!value.isActive };
    this.busy = true; this.error = ''; this.form.disable();
    try {
      if (this.id) await firstValueFrom(this.api.update(this.id, input));
      else await firstValueFrom(this.api.create(input));
      await this.router.navigate(['/products'], {state:{notice:this.id ? 'Produk berhasil diperbarui.' : 'Produk berhasil ditambahkan.'}});
    } catch (e) { this.error = errorMessage(e); }
    finally { this.busy = false; this.form.enable(); }
  }
}
