export interface Product {
  id: number
  code: string
  name: string
  price: number
  stock: number
  isActive: boolean
}
export type ProductInput = Omit<Product, 'id'>
export type SortKey = 'name' | 'code' | 'price' | 'stock' | 'id'
export type StockFilter = 'all' | 'available' | 'low' | 'empty'
export type ActiveFilter = 'all' | 'active' | 'inactive'
export interface Query {
  search: string; stock: StockFilter; active: ActiveFilter; sort: SortKey; order: 'asc' | 'desc'
}
export const defaultQuery: Query = { search: '', stock: 'all', active: 'all', sort: 'name', order: 'asc' }
export const lowStock = 5
export const stockStatus = (stock: number) => stock === 0 ? 'empty' : stock < lowStock ? 'low' : 'available'
export const money = (price: number) => new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 2 }).format(price)
const collator = new Intl.Collator('id', { numeric: true, sensitivity: 'base' })
export function selectProducts(products: Product[], q: Query): Product[] {
  const term = q.search.trim().toLocaleLowerCase('id')
  return products.filter(p =>
    (!term || [p.code, p.name].some(s => s.toLocaleLowerCase('id').includes(term))) &&
    (q.stock === 'all' || stockStatus(p.stock) === q.stock) &&
    (q.active === 'all' || p.isActive === (q.active === 'active'))
  ).sort((a, b) => {
    const av = a[q.sort], bv = b[q.sort]
    const delta = typeof av === 'number' && typeof bv === 'number' ? av - bv : collator.compare(String(av), String(bv))
    return delta * (q.order === 'asc' ? 1 : -1) || a.id - b.id
  })
}
export function summarize(products: Product[]) {
  return products.reduce((s, p) => ({
    products: s.products + 1,
    stock: s.stock + p.stock,
    value: s.value + p.stock * p.price,
    low: s.low + Number(stockStatus(p.stock) === 'low'),
    empty: s.empty + Number(p.stock === 0)
  }), { products: 0, stock: 0, value: 0, low: 0, empty: 0 })
}
export function csvCell(value: string | number | boolean): string {
  let text = String(value)
  if (typeof value === 'string' && (/^[\s\uFEFF]*[=+\-@]/u.test(text) || /^[\t\r\n]/.test(text))) text = "'" + text
  return '"' + text.replaceAll('"', '""') + '"'
}
export function toCsv(products: Product[]): string {
  return ['code,name,price,stock,isActive', ...products.map(p =>
    [p.code,p.name,p.price,p.stock,p.isActive].map(csvCell).join(',')
  )].join('\r\n') + '\r\n'
}
