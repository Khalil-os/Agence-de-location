/* Tests de fonctions JS avec Node, sans DOM ni serveur. */
'use strict';
const vm = require('node:vm');
const fs = require('node:fs');
const assert = require('node:assert/strict');
const path = require('node:path');
const front = path.join(__dirname, '..', 'front end');
const ctx = vm.createContext({Date, Math, console, assert, document:{querySelector:()=>({}),addEventListener(){}}});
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
// Cas du planning : même date, journée partiellement occupée, fin passée.
const clock='2026-12-24T18:30';
const target='2026-12-25';
c.km=10; c.oil=1000; c.visit='2027-01-10';
db.contracts=[]; db.maintenance=[];
assert.equal(periodError('2026-12-23T09:00','2026-12-24T18:00',clock),
    'La fin prévue est déjà passée. Choisissez une date et une heure futures.');
assert.equal(periodError(target+'T09:00',target+'T18:00',clock),'');
// Même une fin future ne permet pas de créer une réservation rétroactive.
assert.ok(isPastRentalDay('2026-12-23',clock));
assert.equal(isPastRentalDay('2026-12-24T09:00',clock),false);
assert.equal(isPastRentalDay(target,clock),false);
assert.equal(planningPreset(1,'2026-12-23',clock),null);
assert.match(periodError('2026-12-23T09:00',target+'T18:00',clock),/antérieur à aujourd/);
assert.equal(periodError('2026-12-24T09:00','2026-12-24T23:00',clock),'');
assert.match(periodError(target+'T18:00',target+'T18:00',clock),/strictement après/);
const limits={start:{value:target+'T23:59'},finish:{value:''}};
boundPeriod(limits.start,limits.finish,clock,true);
assert.equal(limits.finish.min,'2026-12-26T00:00');

assert.equal(days(target+'T09:00',target+'T18:00'),1);
assert.equal(days('2026-12-25T09:00','2026-12-26T09:00'),1);
assert.equal(days('2026-12-23T09:00','2026-12-24T18:00'),2);
assert.equal(JSON.stringify(planningPreset(1,target,clock)),
    JSON.stringify({start:target+'T09:00',finish:target+'T18:00'}));
assert.equal(JSON.stringify(planningPreset(1,'2026-12-24',clock)),
    JSON.stringify({start:clock,finish:'2026-12-24T23:59'}));
db.contracts=[{car:1,status:'Planifié',start:target+'T09:00',finish:target+'T12:00'}];
assert.equal(JSON.stringify(planningPreset(1,target,clock)),
    JSON.stringify({start:target+'T12:00',finish:target+'T18:00'}));
assert.equal(vehicleIssue(1,target+'T12:00',target+'T18:00',undefined,true,clock),'');
assert.ok(vehicleIssue(1,target+'T10:00',target+'T18:00',undefined,true,clock));
db.maintenance=[{car:1,status:'Planifiée',start:target+'T12:00',finish:target+'T18:00'}];
assert.ok(vehicleIssue(1,target+'T09:00',target+'T18:00',undefined,true,clock));
assert.ok(periodError('2026-12-23T09:00','2026-12-23T18:00',clock));
// Garanties supplémentaires de la version 2.3, conservées par le correctif.
db.contracts=[]; db.maintenance=[];
c.since='2026-12-26';
assert.match(vehicleIssue(1,target+'T09:00',target+'T18:00',undefined,true,clock),/mise en circulation/);
c.since='2020-01-01'; c.repair=true;
assert.match(vehicleIssue(1,target+'T09:00',target+'T18:00',undefined,true,clock),/Réparation requise/);
assert.equal(vehicleIssue(1,target+'T09:00',target+'T18:00',undefined,false,clock),'');
c.repair=false;
db.contracts=[{car:1,status:'Planifié',start:'2026-12-24T09:00',finish:'2026-12-24T17:00'}];
assert.equal(vehicleIssue(1,'2026-12-24T16:00','2026-12-24T20:00',undefined,true,clock),'');
assert.equal(critical(c,target+'T18:00',clock),false);


`,ctx);
console.log('PASS : assertions JavaScript (disponibilité, entretien, montants, permis et planning).');
vm.runInContext(`
assert.match(permitDatesError(p,'2026-12-23'), /2 ans/);
assert.equal(permitDatesError(p,'2026-12-24'),'');
assert.ok(permitAgeError('2024-02-29','2026-02-27'));
assert.equal(permitAgeError('2024-02-29','2026-02-28'),'');
assert.ok(permitAgeError('', '2026-12-24'));
`,ctx);
console.log('PASS : inscription et seuil de deux ans.');

vm.runInContext(fs.readFileSync(path.join(front,'app.js'),'utf8'),ctx);
vm.runInContext(`
const oldCell=planningDayButton(1,'2026-12-23',clock);
assert.match(oldCell,/disabled/);
assert.match(oldCell,/past-day/);
assert.ok(!oldCell.includes('data-do="book'));
assert.match(planningDayButton(1,'2026-12-24',clock),/data-do="book 1 2026-12-24"/);
assert.match(planningDayButton(1,'2026-12-25',clock),/data-do="book 1 2026-12-25"/);
`,ctx);
console.log('PASS : cases passées désactivées, aujourd’hui et futur cliquables.');
