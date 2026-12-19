import assert from 'node:assert/strict'
import { test } from 'node:test'
import { defaultQuery, selectProducts, summarize, stockStatus, csvCell, toCsv } from '../src/inventory.ts'
const products = [
  {id:1,code:'P-2',name:'Keyboard',price:750000,stock:12,isActive:true},
  {id:2,code:'P-10',name:'Mouse',price:250000,stock:3,isActive:true},
  {id:3,code:'P-1',name:'Monitor',price:2100000,stock:0,isActive:false},
  {id:4,code:'P-3',name:'Mouse pad',price:100000,stock:4,isActive:true}
]
test('search, filter and sorting compose without mutating source', () => {
  const before = products.map(p=>p.id)
  assert.deepEqual(selectProducts(products,{...defaultQuery,search:' MOUSE ',stock:'low',active:'active',sort:'price',order:'desc'}).map(p=>p.id),[2,4])
  assert.deepEqual(products.map(p=>p.id),before)
})
test('numeric sorting, direction and natural code ordering', () => {
  assert.deepEqual(selectProducts(products,{...defaultQuery,sort:'stock'}).map(p=>p.stock),[0,3,4,12])
  assert.deepEqual(selectProducts(products,{...defaultQuery,sort:'price',order:'desc'}).map(p=>p.id),[3,1,2,4])
  assert.deepEqual(selectProducts(products,{...defaultQuery,sort:'code'}).map(p=>p.id),[3,1,4,2])
  assert.deepEqual(selectProducts(products,{...defaultQuery,search:'p-10'}).map(p=>p.id),[2])
  assert.deepEqual(selectProducts(products,{...defaultQuery,active:'inactive'}).map(p=>p.id),[3])
})
test('stock boundaries and dashboard totals', () => {
  assert.deepEqual([0,1,4,5].map(stockStatus),['empty','low','low','available'])
  assert.deepEqual(summarize(products),{products:4,stock:19,value:10150000,low:2,empty:1})
})
test('CSV quotes and neutralizes spreadsheet formula injection', () => {
  assert.equal(csvCell('a,"b"'),'"a,""b"""')
  assert.equal(csvCell('=1+1'),'"\'=1+1"')
  assert.equal(csvCell('  @SUM(1)'),'"\'  @SUM(1)"')
  assert.equal(csvCell(-5),'"-5"')
  assert.match(toCsv(products),/^code,name,price,stock,isActive\r\n/)
})
