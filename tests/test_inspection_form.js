/* Régression : mêmes choix d'état des lieux et transitions distinctes. */
'use strict';
const vm = require('node:vm');
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const front = path.join(__dirname, '..', 'front end');
const ctx = vm.createContext({Date, Math, console, assert, document: {addEventListener(){}}});
vm.runInContext(fs.readFileSync(path.join(front,'data.js'),'utf8'),ctx);
vm.runInContext('refresh = () => {};',ctx);
vm.runInContext(fs.readFileSync(path.join(front,'forms.js'),'utf8'),ctx);
vm.runInContext(`
const esc = v => String(v ?? '').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const carOf = x => get('cars',x.car), num = n => String(n);
const x = {id:1,car:1,status:'Planifié',start:iso(new Date(Date.now()-3600000)),
           finish:iso(new Date(Date.now()+3600000))};
db={contracts:[x],maintenance:[],cars:[{id:1,km:1000}],conflicts:[]};
for (const [key, labels] of Object.entries(inspectionOptions)) {
  const departure = field(key,undefined,'departure');
  const arrival = field(key,undefined,'arrival');
  assert.equal(departure,arrival);
  assert.match(departure,new RegExp('<select required name="' + key + '">'));
  assert.match(departure,/<option value="">Choisir…<\\/option>/);
  for (const label of labels) assert.ok(departure.includes('<option>' + label + '</option>'));
}
assert.match(field('notes','','departure'),/name="notes"/);
assert.doesNotMatch(field('notes','','departure'),/required/);
assert.match(field('restored','','done'),/<option>Oui<\\/option>/);
assert.match(field('restored','','done'),/<option>Non<\\/option>/);
let formResult;
const changes=[];
commit = (...args) => {changes.push(args);};
form = (title,keys,data,submit,onSubmit,step) => {
  const hint = {textContent:''};
  formResult={title,keys,submit,onSubmit,step,hint,
    elements:{inside:{value:''},outside:{value:''},time:{value:data.time}},querySelector:()=>hint};
  return formResult;
};
const obs={time:now(),km:1000,level:80,outside:'Bon état',inside:'Bon état',notes:'Constat.'};
processStep('contracts',1,true);
assert.equal(formResult.step,'departure');
assert.equal(formResult.submit,'Valider');
assert.match(formResult.hint.textContent,/remise des clés/);
assert.match(formResult.onSubmit({...obs,inside:''}),/Sélectionnez/);
assert.match(formResult.onSubmit({...obs,outside:'Texte libre'}),/Sélectionnez/);
assert.equal(changes.length,0);
formResult.elements.outside.value='Rayure';
formResult.onchange();
assert.match(formResult.hint.textContent,/Dommage déjà présent/);
assert.doesNotMatch(formResult.hint.textContent,/immobilisé|facturation/);
formResult.onSubmit({...obs,outside:'Rayure'});
assert.equal(changes[0][0],'start');
assert.equal(changes[0][3].outside,'Rayure');
assert.equal(changes[0][4],'contracts');

x.status='En cours'; x.departure={time:x.start,km:1000};
processStep('contracts',1,false);
assert.equal(formResult.step,'arrival');
assert.equal(formResult.elements.time.min,x.departure.time);
assert.equal(formResult.submit,'Clôturer et facturer');
formResult.elements.inside.value='Tache';
formResult.onchange();
assert.match(formResult.hint.textContent,/immobilisé après facturation/);
assert.match(formResult.onSubmit({...obs,inside:'??'}),/Sélectionnez/);
assert.equal(changes.length,1);
formResult.onSubmit({...obs,inside:'Tache'});
assert.equal(changes[1][0],'finish');
assert.equal(changes[1][4],'invoices');
`,ctx);
console.log('PASS : choix obligatoires identiques, départ sans facturation, retour avec facturation.');
