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
db.contracts=[{car:1,status:'Planifié',start:day(-1,9),finish:day(1,9)}];
assert.equal(state(c),'Réservé');
db.contracts[0].status='En cours';
db.maintenance=[{car:1,status:'Planifiée',start:day(-1,9),finish:day(1,9)}];
assert.equal(state(c),'En location');
db.contracts=[];
assert.equal(state(c),'Maintenance prévue');
db.maintenance[0].status='En cours';
assert.equal(state(c),'Maintenance');
db.maintenance=[];
const opts=[{value:'1',disabled:true},{value:'2',disabled:false}];
assert.equal(vehicleIndex(opts,1),-1);
assert.equal(vehicleIndex(opts,undefined),1);
opts[0].disabled=false;
assert.equal(vehicleIndex(opts,1),0);
c.km=c.oil;
assert.equal(conflict(1,day(2,9),day(3,9)),true);
assert.equal(conflict(1,day(2,9),day(3,9),undefined,false),false);
assert.equal(state(c),'Entretien requis');
assert.equal(totalMoney([{bill:{total:0.1}},{bill:{total:0.2}}]),0.3);
`,ctx);
console.log('PASS : 16 assertions JavaScript (disponibilité, entretien, montants).');

ctx.document = {querySelector: () => ({}), addEventListener: () => {}};
vm.runInContext(fs.readFileSync(path.join(front,'app.js'),'utf8'),ctx);
vm.runInContext(`
Object.assign(c,{km:10,mid:1,plate:'TEST-1',since:day()});
db.models=[{id:1,brand:'Renault',model:'Clio V'}];
db.clients=[{id:1,first:'Bob',last:'Martin',email:'bob&alice@example.com'}];
db.contracts=[{id:1,car:1,client:1,status:'Planifié',start:day(-2,9),finish:day(-1,9)}];
assert.equal(expiredPlan(db.contracts[0]), true);
assert.equal(active(db.contracts[0]), false);
assert.equal(conflict(1,day(-1,10),day(1,9)), true);
assert.equal(conflict(1,day(-1,10),day(1,9),undefined,false), true);
c.since=day(-3);
assert.equal(conflict(1,day(-2,10),day(1,9)), false);
db.contracts[0].status='En cours';
assert.equal(active(db.contracts[0]), true);
assert.equal(runningFor(1), true);
assert.equal(conflict(1,day(1,10),day(2,9)), true);
assert.ok(rows('clients','Bob&Alice').includes('bob&amp;alice'));
assert.equal(rows('contracts','photo'), '');
assert.ok(rows('contracts','test-1'));
assert.ok(rows('contracts','Renault Clio V'));
`,ctx);
console.log('PASS : 12 assertions supplémentaires (dates, compteur et recherche).');

vm.runInContext('refresh = async () => {}', ctx);
vm.runInContext(fs.readFileSync(path.join(front,'forms.js'),'utf8'),ctx);
vm.runInContext(`
db.contracts=[]
c.repair=true
assert.equal(state(c),'Réparation requise')
assert.equal(conflict(1,day(1,9),day(2,9)),true)
assert.equal(conflict(1,day(1,9),day(2,9),undefined,false),false)
assert.equal(alerts()[0].type,'Réparation')
const p22={obtained:'2022-03-05',expires:'2030-01-01'}
assert.ok(licenceError(p22,'2024-03-04','2024-03-07'))
assert.equal(licenceError(p22,'2024-03-05','2024-03-07'),'')
assert.ok(licenceError({},'2024-03-05','2024-03-07'))
assert.ok(field('outside',null,'arrival').includes('Rayure'))
assert.ok(field('inside',null,'arrival').includes('Siège déchiré'))
assert.ok(field('outside',null,'departure').includes('<input'))
assert.ok(field('restored',null,'done').includes('Non'))
assert.ok(field('obtained',null).includes('type="date"'))
`,ctx);
console.log('PASS : 12 assertions de permis et de retour.');
