import { useEffect, useMemo, useRef, useState } from 'react'
import type { FormEvent } from 'react'
import { login, productApi } from './api'
import type { Session } from './api'
import { defaultQuery, money, selectProducts, stockStatus, summarize, toCsv } from './inventory'
import type { Product, ProductInput, Query, SortKey } from './inventory'

const statusLabels = { available: 'Tersedia', low: 'Menipis', empty: 'Habis' }
const sortOptions: [SortKey, string][] = [['name','Nama produk'],['code','Kode produk'],['price','Harga'],['stock','Jumlah stok'],['id','ID produk']]
const blank = { code: '', name: '', price: '', stock: '', isActive: true }
type Draft = typeof blank
const message = (error: unknown) => error instanceof Error ? error.message : 'Terjadi kesalahan.'

export default function App() {
  const [dark, setDark] = useState(() => {
    try {
      const saved = localStorage.getItem('stockroom-theme')
      if (saved === 'dark' || saved === 'light') return saved === 'dark'
    } catch { /* Theme preference is optional. */ }
    return window.matchMedia('(prefers-color-scheme: dark)').matches
  })
  useEffect(() => {
    document.documentElement.dataset.theme = dark ? 'dark' : 'light'
    try { localStorage.setItem('stockroom-theme', dark ? 'dark' : 'light') } catch { /* Storage may be blocked. */ }
  }, [dark])

  const [session, setSession] = useState<Session | null>(null)
  const [expired, setExpired] = useState(false)
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [loginError, setLoginError] = useState('')
  const [signingIn, setSigningIn] = useState(false)
  const toggleTheme = () => setDark(value => !value)
  // ponytail: keep the short-lived JWT in memory; re-login on reload or expiry rather than persisting access credentials.
  const api = useMemo(() => session ? productApi(session.accessToken, () => {
    setSession(current => current?.accessToken === session.accessToken ? null : current)
    setExpired(true)
  }) : null, [session])

  async function signIn(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (signingIn) return
    setSigningIn(true); setLoginError('')
    try {
      setSession(await login(username.trim(), password)); setExpired(false); setPassword('')
    } catch (e) { setLoginError(message(e)) }
    finally { setSigningIn(false) }
  }

  if (session && api) return <Dashboard key={session.accessToken} session={session} api={api} dark={dark}
    toggleTheme={toggleTheme} logout={() => { setSession(null); setExpired(false); setLoginError('') }} />

  return <>
    <header className="topbar">
      <a href="/" className="brand">Stockroom <small>Inventory</small></a>
      <button type="button" className="theme-toggle" aria-pressed={dark} onClick={toggleTheme}>{dark ? 'Dark mode: On' : 'Dark mode: Off'}</button>
    </header>
    <main className="login-page">
      <section className="login-card" aria-labelledby="login-heading">
        <p className="eyebrow">STOCKROOM / WORKSPACE</p>
        <h1 id="login-heading">Masuk</h1>
        <p className="muted">Masuk menggunakan akun inventori.</p>
        <form onSubmit={signIn}>
          <label>Username<input required autoComplete="username" maxLength={64} value={username} onChange={e => setUsername(e.target.value)} /></label>
          <label>Password<input required type="password" autoComplete="current-password" maxLength={128} value={password} onChange={e => setPassword(e.target.value)} /></label>
          {(loginError || expired) && <p role="alert" className="error">{loginError || 'Sesi berakhir. Silakan masuk kembali.'}</p>}
          <button className="primary" disabled={signingIn}>{signingIn ? 'Memproses…' : 'Masuk'}</button>
        </form>
      </section>
    </main>
  </>
}

function Dashboard({ session, api, dark, toggleTheme, logout }: {
  session: Session; api: ReturnType<typeof productApi>; dark: boolean; toggleTheme: () => void; logout: () => void
}) {
  const canEdit = session.role === 'Admin'
  const [products, setProducts] = useState<Product[]>([])
  const [query, setQuery] = useState<Query>(defaultQuery)
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [editor, setEditor] = useState<number | 'new' | null>(null)
  const [draft, setDraft] = useState<Draft>(blank)
  const [formError, setFormError] = useState('')
  const codeRef = useRef<HTMLInputElement>(null)
  const visible = useMemo(() => selectProducts(products, query), [products,query])
  const stats = useMemo(() => summarize(products), [products])

  async function refresh(signal?: AbortSignal) {
    setLoading(true)
    setError('')
    try { const data = await api.list(signal); if (!signal?.aborted) setProducts(data) }
    catch (e) { if (!signal?.aborted) setError(message(e)) }
    finally { if (!signal?.aborted) setLoading(false) }
  }
  useEffect(() => {
    const controller = new AbortController()
    void refresh(controller.signal)
    return () => controller.abort()
  }, [])
  useEffect(() => { if (editor !== null) codeRef.current?.focus() }, [editor])

  function openEditor(product?: Product) {
    if (!canEdit) return
    setFormError(''); setNotice('')
    setDraft(product ? { code: product.code, name: product.name, price: String(product.price), stock: String(product.stock), isActive: product.isActive } : blank)
    setEditor(product?.id ?? 'new')
  }
  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!canEdit || busy || editor === null) return
    const price = Number(draft.price), stock = Number(draft.stock)
    if (!draft.code.trim() || !draft.name.trim() || !draft.price.trim() || !Number.isFinite(price) || price <= 0 ||
        !draft.stock.trim() || !Number.isInteger(stock) || stock < 0 || stock > 2147483647) {
      setFormError('Isi kode dan nama, harga positif, serta stok bilangan bulat nonnegatif.'); return
    }
    const input: ProductInput = { code: draft.code.trim(), name: draft.name.trim(), price, stock, isActive: draft.isActive }
    setBusy(true); setFormError(''); setNotice('')
    try {
      if (editor === 'new') await api.create(input)
      else await api.update(editor, input)
      setNotice(editor === 'new' ? 'Produk berhasil ditambahkan.' : 'Produk berhasil diperbarui.')
      setEditor(null)
      await refresh()
    } catch(e) { setFormError(message(e)) }
    finally { setBusy(false) }
  }
  async function remove(product: Product) {
    if (!canEdit || busy || !window.confirm('Hapus produk ' + product.name + '? Tindakan ini tidak dapat dibatalkan.')) return
    setBusy(true); setError(''); setNotice('')
    try {
      await api.remove(product.id)
      if (editor === product.id) setEditor(null)
      setNotice('Produk berhasil dihapus.')
      await refresh()
    } catch(e) { setError(message(e)) }
    finally { setBusy(false) }
  }
  function exportCsv() {
    const url = URL.createObjectURL(new Blob(['\uFEFF',toCsv(visible)], { type: 'text/csv;charset=utf-8' }))
    const a = document.createElement('a')
    a.href = url; a.download = 'stockroom-products.csv'
    document.body.appendChild(a); a.click(); a.remove()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
  }
  function change<K extends keyof Query>(key: K, value: Query[K]) { setQuery(prev => ({ ...prev, [key]: value })) }
  function sortBy(key: SortKey) {
    setQuery(prev => ({ ...prev, sort: key, order: prev.sort === key && prev.order === 'asc' ? 'desc' : 'asc' }))
  }

  return <>
    <a className="skip-link" href="#overview">Lewati ke konten utama</a>
    <header className="topbar">
      <a href="#overview" className="brand">Stockroom <small>Inventory</small></a>
      <nav className="topnav" aria-label="Navigasi tambahan">
        <a href="/swagger/index.html" target="_blank" rel="noreferrer">API docs</a>
        <button type="button" className="theme-toggle" aria-pressed={dark} onClick={toggleTheme} aria-label="Dark mode">{dark ? 'Dark mode: On' : 'Dark mode: Off'}</button>
        <button type="button" className="theme-toggle" onClick={logout}>Keluar</button>
      </nav>
    </header>
    <div className="shell">
    <aside className="sidebar">
      <div className="sidebar-account"><span className="nav-label">Inventory workspace</span><strong>{session.username}</strong><small>{session.role} · ASP.NET Core · SQLite</small></div>
      <nav aria-label="Navigasi utama"><a href="#overview">Ringkasan</a><a href="#products">Daftar produk</a></nav>
      {canEdit && <div className="side-note"><span className="nav-label">Quick actions</span><button className="text-button" onClick={() => openEditor()} disabled={busy || loading}>Tambah produk</button></div>}
    </aside>
    <main id="overview">
      <header className="page-header"><div><p className="eyebrow">INVENTORY / OVERVIEW</p><h1>Inventori</h1><p className="muted">Kelola persediaan, pantau stok, dan temukan produk dengan cepat.</p></div>{canEdit && <button className="primary" onClick={() => openEditor()} disabled={busy || loading}>+ Tambah produk</button>}</header>
      <section className="stats" aria-label="Ringkasan inventori">
        {[['Total produk', stats.products.toLocaleString('id-ID'),'Seluruh produk'],['Total stok',stats.stock.toLocaleString('id-ID'),'Unit persediaan'],['Nilai inventori',money(stats.value),'Harga × stok'],['Stok menipis',stats.low.toLocaleString('id-ID'),'1–4 unit'],['Stok habis',stats.empty.toLocaleString('id-ID'),'0 unit']].map(([label,value,sub]) =>
          <article className="stat" key={label}><span>{label}</span><strong>{loading && !products.length ? '…' : value}</strong><small>{sub}</small></article>)}
      </section>
      {error && <div role="alert" className="error">{error} <button onClick={() => void refresh()} disabled={busy || loading}>Coba lagi</button></div>}
      {notice && <div role="status" className="notice">{notice}</div>}
      {editor !== null && <section className="panel editor" aria-labelledby="edit-heading">
        <header className="panel-header"><div><p className="eyebrow">PRODUCT DETAILS</p><h2 id="edit-heading">{editor === 'new' ? 'Tambah produk' : 'Edit produk'}</h2></div><button className="secondary" onClick={() => setEditor(null)} disabled={busy}>Tutup</button></header>
        <form onSubmit={save}>
          <div className="form-grid">
            <label>Kode produk<input ref={codeRef} required maxLength={20} value={draft.code} onChange={e => setDraft({...draft,code:e.target.value})} placeholder="PRD-001" /></label>
            <label>Nama produk<input required maxLength={100} value={draft.name} onChange={e => setDraft({...draft,name:e.target.value})} placeholder="Keyboard Mechanical" /></label>
            <label>Harga (Rp)<input required type="number" min="0" step="any" value={draft.price} onChange={e => setDraft({...draft,price:e.target.value})} /></label>
            <label>Stok<input required type="number" min="0" max="2147483647" step="1" value={draft.stock} onChange={e => setDraft({...draft,stock:e.target.value})} /></label>
          </div>
          <label className="check"><input type="checkbox" checked={draft.isActive} onChange={e => setDraft({...draft,isActive:e.target.checked})}/> Produk aktif</label>
          {formError && <p role="alert" className="error">{formError}</p>}
          <div className="actions"><button className="secondary" type="button" disabled={busy} onClick={() => setEditor(null)}>Batal</button><button className="primary" disabled={busy}>{busy ? 'Menyimpan…' : 'Simpan produk'}</button></div>
        </form>
      </section>}
      <section id="products" className="panel" aria-labelledby="product-heading">
        <header className="panel-header"><div><p className="eyebrow">CATALOG</p><h2 id="product-heading">Daftar produk <span className="count">{products.length}</span></h2><p className="muted">Pencarian, filter, dan pengurutan dapat digunakan bersamaan.</p></div><button className="secondary" disabled={!visible.length || loading || busy} onClick={exportCsv}>↓ Export CSV</button></header>
        <div className="filters">
          <label className="search">Cari<input type="search" placeholder="Cari nama atau kode…" value={query.search} onChange={e => change('search',e.target.value)} /></label>
          <label>Kondisi stok<select value={query.stock} onChange={e => change('stock',e.target.value as Query['stock'])}><option value="all">Semua stok</option><option value="available">Tersedia</option><option value="low">Menipis</option><option value="empty">Habis</option></select></label>
          <label>Status<select value={query.active} onChange={e => change('active',e.target.value as Query['active'])}><option value="all">Semua status</option><option value="active">Aktif</option><option value="inactive">Nonaktif</option></select></label>
          <label>Urutkan<select value={query.sort} onChange={e => change('sort',e.target.value as SortKey)}>{sortOptions.map(([v,l]) => <option key={v} value={v}>{l}</option>)}</select></label>
          <label>Arah<select value={query.order} onChange={e => change('order',e.target.value as Query['order'])}><option value="asc">Menaik ↑</option><option value="desc">Menurun ↓</option></select></label>
        </div>
        <div className="table-meta"><span>{visible.length} dari {products.length} produk</span><button className="text-button" onClick={() => setQuery(defaultQuery)}>Reset filter</button><button className="text-button" onClick={() => void refresh()} disabled={loading || busy}>↻ Refresh</button></div>
        <div className="table-wrap"><table>
          <thead><tr>{(['code','name','price','stock'] as SortKey[]).map((key,i) => <th key={key} scope="col" aria-sort={query.sort===key ? query.order==='asc' ? 'ascending' : 'descending' : 'none'}><button className="sort-head" onClick={() => sortBy(key)}>{['Kode','Nama produk','Harga','Stok'][i]} {query.sort===key ? query.order==='asc'?'↑':'↓':'↕'}</button></th>)}<th scope="col">Kondisi</th><th scope="col">Status</th><th scope="col">Aksi</th></tr></thead>
          <tbody>{loading && !products.length ? <tr><td colSpan={7} className="empty">Memuat inventori…</td></tr> : !visible.length ? <tr><td colSpan={7} className="empty">{error && !products.length ? 'Data belum dapat dimuat.' : products.length ? 'Tidak ada produk yang cocok.' : 'Belum ada produk. Tambahkan produk pertama.'}</td></tr> : visible.map(p => <tr key={p.id}><td className="mono">{p.code}</td><td><strong>{p.name}</strong></td><td className="number">{money(p.price)}</td><td className="number">{p.stock.toLocaleString('id-ID')}</td><td><span className={'chip '+stockStatus(p.stock)}>{statusLabels[stockStatus(p.stock)]}</span></td><td><span className={'chip '+(p.isActive?'active':'inactive')}>{p.isActive?'Aktif':'Nonaktif'}</span></td><td>{canEdit ? <div className="row-actions"><button className="text-button" disabled={busy || loading} onClick={() => openEditor(p)} aria-label={'Edit '+p.name}>Edit</button><button className="delete" disabled={busy || loading} onClick={() => void remove(p)} aria-label={'Hapus '+p.name}>Hapus</button></div> : <span className="muted">Read only</span>}</td></tr>)}</tbody>
        </table></div>
        <footer className="panel-footer">Stok menipis: 1–4 unit. Nilai inventori menghitung seluruh produk, termasuk produk nonaktif. CSV mengikuti hasil filter dan sorting.</footer>
      </section>
      <footer className="app-footer">STOCKROOM &nbsp; / &nbsp; INVENTORY MANAGEMENT SYSTEM</footer>
    </main>
    </div>
  </>
}
