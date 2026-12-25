'use strict'
const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const vm = require('node:vm')
const context = vm.createContext({assert, document: {addEventListener() {}}})
for (const file of ['data.js','insights.js']) {
  vm.runInContext(fs.readFileSync(path.join(__dirname,'..','front end',file),'utf8'), context)
}
vm.runInContext(`
db = {
  models: [
    {id:1, brand:'Peugeot', model:'208', price:500},
    {id:2, brand:'Dacia', model:'Duster', price:350}
  ],
  cars: [{id:1,mid:1,plate:'A2'}, {id:2,mid:2,plate:'B1'}, {id:3,mid:1,plate:'A1'}],
  contracts: [
    {car:1,status:'En cours'}, {car:1,status:'Clôturé'}, {car:2,status:'Clôturé'},
    {car:3,status:'Planifié'}, {car:3,status:'Annulé'}
  ]
}
const totals = rentalCounts(db.contracts)
assert.equal(totals.get(1),2)
assert.equal(totals.has(3),false)
for (const [order, ids] of Object.entries({
  '':'123', brand:'231', brandDesc:'312', price:'231', priceDesc:'312', popular:'123'
})) {
  const list = db.cars.slice()
  orderCars(list, order, totals)
  assert.equal(list.map(c=>c.id).join(''), ids)
}
const subset = db.cars.slice().reverse().filter(c=>c.mid===1)
orderCars(subset,'popular',totals)
assert.equal(subset.map(c=>c.id).join(''),'13')
`, context)
console.log('PASS : tri du parc, prix, marque et locations effectives par voiture.')
