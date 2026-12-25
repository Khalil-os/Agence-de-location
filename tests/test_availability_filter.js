/* Régression du filtre Véhicules : limites réciproques, égalité et saisie directe. */
'use strict';
const vm = require('node:vm');
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const front = path.join(__dirname, '..', 'front end');
const handlers = {};

function field(id) {
  return {
    id, value:'', min:'', max:'', required:false, badInput:false, custom:'', attrs:{},
    setCustomValidity(message) { this.custom = message; },
    setAttribute(key, value) { this.attrs[key] = value; },
    removeAttribute(key) { delete this.attrs[key]; },
    get validity() {
      const badInput = this.badInput;
      return {badInput, valid: !(badInput || this.custom || (this.required && !this.value) ||
        (this.value && this.min && this.value < this.min) ||
        (this.value && this.max && this.value > this.max))};
    },
  };
}

const start = field('from'), finish = field('until'), results = {innerHTML:''};
const elements = {'#from':start,'#until':finish,'#results':results,'dialog':{}};
let calls = [];
let pending;
const ctx = vm.createContext({
  console, Date:class extends Date {
    constructor(...args) { super(...(args.length ? args : ['2027-01-02T10:00'])) }
  }, Math, assert, URLSearchParams,
  document:{querySelector:s=>elements[s],addEventListener:(k,h)=>{handlers[k]=h;}},
  api:url=>{calls.push(url); return new Promise(resolve=>{pending=resolve;});},
  inventory:allowed=>allowed ? 'PERIODE:'+[...allowed].join(',') : 'INVENTAIRE COMPLET'
});
vm.runInContext(fs.readFileSync(path.join(front,'data.js'),'utf8'),ctx);
vm.runInContext(fs.readFileSync(path.join(front,'app.js'),'utf8'),ctx);
vm.runInContext("page='cars'",ctx);
const tick = () => new Promise(resolve=>setImmediate(resolve));
const enter = (input,value) => {
  input.value=value;
  handlers.input({target:input});
};
const requireInvalid = () => {
  assert.match(results.innerHTML,/role="alert"/);
  assert.match(results.innerHTML,/strictement antérieures/);
  assert.equal(start.validity.valid,false);
  assert.equal(finish.validity.valid,false);
  assert.equal(start.attrs['aria-invalid'],'true');
  assert.equal(finish.attrs['aria-invalid'],'true');
};

(async () => {
  const morning='2027-01-04T09:00', evening='2027-01-04T18:00';
  await vm.runInContext('list()',ctx);
  assert.equal(results.innerHTML,'INVENTAIRE COMPLET');
  assert.equal(start.min,'2027-01-02T00:00');
  enter(start,'2027-01-01T23:59');
  enter(finish,evening);
  assert.match(results.innerHTML,/antérieur à aujourd/);
  assert.equal(calls.length,0);
  enter(finish,'');
  assert.match(vm.runInContext('toolbar()',ctx),/id="from" type="datetime-local" step="60"/);
  enter(start,morning);
  assert.equal(finish.min,'2027-01-04T09:01');
  assert.equal(finish.required,true);
  assert.equal(calls.length,0);
  assert.match(results.innerHTML,/Renseignez les deux/);
  enter(finish,morning); // égalité refusée
  assert.equal(start.max,'2027-01-04T08:59');
  requireInvalid();
  assert.equal(calls.length,0);
  enter(finish,'2027-01-03T18:00'); // fin avant le départ
  requireInvalid();
  assert.equal(calls.length,0);
  enter(finish,evening);
  assert.equal(start.max,'2027-01-04T17:59');
  assert.equal(finish.min,'2027-01-04T09:01');
  assert.equal(start.validity.valid,true);
  assert.equal(finish.validity.valid,true);
  assert.equal(start.attrs['aria-invalid'],undefined);
  assert.equal(finish.attrs['aria-invalid'],undefined);
  assert.equal(calls.length,1);
  assert.equal(new URLSearchParams(calls[0].split('?')[1]).get('start'),morning);
  assert.equal(new URLSearchParams(calls[0].split('?')[1]).get('finish'),evening);
  const stale=pending;
  enter(start,evening); // une modification de la date de début invalide aussi
  requireInvalid();
  assert.equal(calls.length,1);
  stale({ids:[10]});
  await tick();
  requireInvalid(); // une réponse asynchrone ancienne ne réaffiche pas les véhicules
  enter(start,'2027-01-04T17:59'); // un écart d'une minute suffit
  assert.equal(calls.length,2);
  pending({ids:[1,2]});
  await tick();
  assert.equal(results.innerHTML,'PERIODE:1,2');
  enter(start,'');
  assert.equal(finish.min,'2027-01-02T00:01');
  assert.equal(start.max,'2027-01-04T17:59');
  assert.equal(calls.length,2);
  enter(finish,'');
  assert.equal(start.max,'');
  assert.equal(finish.min,'2027-01-02T00:01');
  assert.equal(start.required,false);
  assert.equal(finish.required,false);
  assert.equal(results.innerHTML,'INVENTAIRE COMPLET');
  // Bornes en fin de mois, d'année et de jour bissextile.
  for (const [value,delta,expected] of [
    ['2026-12-31T23:59',1,'2027-01-01T00:00'],
    ['2027-01-01T00:00',-1,'2026-12-31T23:59'],
    ['2028-02-29T23:59',1,'2028-03-01T00:00'],
    ['2027-03-28T01:59',1,'2027-03-28T02:00']
  ]) {
    assert.equal(vm.runInContext('shiftAvailabilityMinute('+JSON.stringify(value)+','+delta+')',ctx),expected);
  }
  // Une saisie incomplète ne lance ni recherche ni affichage de disponibilités.
  start.badInput=true;
  enter(start,'');
  assert.match(results.innerHTML,/complètes et valides/);
  assert.equal(calls.length,2);
  console.log('PASS : filtre Véhicules, Du < Au, même jour, bornes, saisies invalides, réponse obsolète.');
})().catch(error=>{console.error(error);process.exitCode=1;});
