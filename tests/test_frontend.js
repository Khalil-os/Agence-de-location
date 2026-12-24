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
assert.equal(permitAnniversary('2024-02-29'),'2026-02-28');
assert.equal(validClientName('Élodie'),true);
assert.equal(validClientName('Ray2'),false);
assert.equal(validClientName('El Amrani'),false);
assert.equal(validClientName('a'.repeat(21)),false);
const p={obtained:'2024-12-24',expires:'2027-01-10'};
assert.equal(permitError(p,'2026-12-24T09:00','2027-01-10T23:59'),'');
assert.ok(permitError(p,'2026-12-23T09:00','2027-01-10T23:59'));
assert.ok(permitError(p,'2026-12-24T09:00','2027-01-11T00:00'));
assert.ok(permitError({...p,obtained:null},'2026-12-24T09:00','2027-01-10T23:59'));
assert.equal(totalMoney([{bill:{total:0.1}},{bill:{total:0.2}}]),0.3);
`,ctx);
console.log('PASS : assertions JavaScript (disponibilité, entretien, montants et permis).');
vm.runInContext(`
assert.match(permitDatesError(p,'2026-12-23'), /2 ans/);
assert.equal(permitDatesError(p,'2026-12-24'),'');
assert.ok(permitAgeError('2024-02-29','2026-02-27'));
assert.equal(permitAgeError('2024-02-29','2026-02-28'),'');
assert.ok(permitAgeError('', '2026-12-24'));
`,ctx);
console.log('PASS : inscription et seuil de deux ans.');
