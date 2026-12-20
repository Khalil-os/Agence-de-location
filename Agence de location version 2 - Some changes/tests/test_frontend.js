/* Tests de fonctions JS avec Node, sans DOM ni serveur. */
'use strict';
const vm = require('node:vm');
const fs = require('node:fs');
const assert = require('node:assert/strict');
const path = require('node:path');
const front = path.join(__dirname, '..', 'front end');
const ctx = vm.createContext({Date, Math, console, assert});
vm.runInContext(fs.readFileSync(path.join(front,'data.js'),'utf8'),ctx);
vm.runInContext(`
db={cars:[{id:1,admin:'Actif',km:10,oil:1000,visit:day(90)}],
    contracts:[],maintenance:[],alerts:[]};
const c=db.cars[0];
assert.equal(conflict(1,day(2,9),day(3,9)),false);
db.contracts=[{car:1,status:'Planifié',start:day(2,8),finish:day(2,9)}];
assert.equal(conflict(1,day(2,9),day(3,9)),false);
assert.equal(conflict(1,day(2,8),day(3,9)),true);
db.contracts=[{car:1,status:'En cours',start:day(-2,9),finish:day(-1,9)}];
assert.equal(conflict(1,day(2,9),day(3,9)),true);
db.contracts[0].status='Annulé';
assert.equal(conflict(1,day(2,9),day(3,9)),false);
c.km=c.oil;
assert.equal(conflict(1,day(2,9),day(3,9)),true);
assert.equal(conflict(1,day(2,9),day(3,9),undefined,false),false);
assert.equal(state(c),'Entretien requis');
assert.equal(totalMoney([{bill:{total:0.1}},{bill:{total:0.2}}]),0.3);
`,ctx);
console.log('PASS : 8 assertions JavaScript (disponibilité, entretien, montants).');
