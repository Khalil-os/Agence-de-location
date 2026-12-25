/* Exécute edit() et son rafraîchissement de formulaire, avec des éléments simulés. */
'use strict';
const vm = require('node:vm');
const fs = require('node:fs');
const assert = require('node:assert/strict');
const path = require('node:path');
const front = path.join(__dirname, '..', 'front end');
const ctx = vm.createContext({Date, Math, console, assert, document:{addEventListener(){}}});
vm.runInContext(fs.readFileSync(path.join(front,'data.js'),'utf8'),ctx);
vm.runInContext('refresh = () => {};',ctx);
vm.runInContext(fs.readFileSync(path.join(front,'forms.js'),'utf8'),ctx);
vm.runInContext(`
const from='', until='', titles={contracts:'Nouveau contrat'};
const hint={textContent:''}, button={disabled:false};
const $ = () => hint, money=n=>n+' MAD';
db={models:[{id:1,brand:'Dacia',model:'Duster',price:450}],
  cars:[{id:1,mid:1,admin:'Actif',since:'2020-01-01',repair:false,km:1000,oil:10000,visit:day(90)},
        {id:2,mid:1,admin:'Actif',since:'2020-01-01',repair:false,km:1000,oil:10000,visit:day(90)}],
  clients:[{id:1,obtained:day(-1800),expires:day(90),needsCorrection:false}],
  contracts:[],maintenance:[]};
let formResult;
form = (_title,_keys,data,_submit,onSubmit) => {
  const elt = k => ({value:data[k] == null ? '' : String(data[k])});
  const car={value:String(data.car || 1),
    options:db.cars.map(c=>({value:String(c.id),textContent:'Voiture '+c.id,dataset:{}}))};
  formResult={elements:{start:elt('start'),finish:elt('finish'),price:elt('price'),car,client:{value:'1'}},
    querySelector:()=>button,onSubmit};
  return formResult;
};
commit = async (action,kind,id,data) => ({action,kind,id,data});
const selected=day(2);
edit('contracts',undefined,{car:1,...planningPreset(1,selected)});
const f=formResult;
assert.equal(f.elements.start.value,selected+'T09:00');
assert.equal(f.elements.finish.value,selected+'T18:00');
assert.equal(button.disabled,false);
assert.match(hint.textContent,/1 jour/);
assert.equal(f.elements.start.min,day()+'T00:00');
f.elements.start.value=day(-1,9);
f.oninput({target:f.elements.start});
assert.equal(button.disabled,true);
assert.match(hint.textContent,/antérieur à aujourd/);
f.elements.start.value=selected+'T09:00';
f.oninput({target:f.elements.start});
assert.equal(button.disabled,false);

f.elements.finish.value=day(-1,18);
f.oninput({target:f.elements.finish});
assert.equal(button.disabled,true);
assert.match(hint.textContent,/fin prévue/);
f.elements.finish.value=selected+'T18:00';
f.oninput({target:f.elements.finish});
assert.equal(button.disabled,false);
db.contracts=[{car:1,status:'Planifié',start:selected+'T09:00',finish:selected+'T12:00'}];
f.oninput({target:f.elements.start});
assert.equal(f.elements.car.value,'1');
assert.equal(button.disabled,true);
assert.match(hint.textContent,/déjà réservé/);
edit('contracts',undefined,{car:1,...planningPreset(1,selected)});
assert.equal(formResult.elements.start.value,selected+'T12:00');
assert.equal(button.disabled,false);
db.clients[0].needsCorrection=true;
formResult.oninput({target:formResult.elements.client});
assert.equal(button.disabled,true);
assert.match(hint.textContent,/Régularisez/);
db.clients[0].needsCorrection=false;
db.cars[0].repair=true;
formResult.oninput({target:formResult.elements.client});
assert.equal(button.disabled,true);
assert.match(hint.textContent,/Réparation requise/);
assert.equal(formResult.elements.car.value,'1');
db.cars[0].repair=false;
formResult.oninput({target:formResult.elements.client});
assert.equal(button.disabled,false);
db.contracts=[];
edit('maintenance',undefined,{car:1,start:day(-1,9),finish:day(1,12)});
assert.equal(button.disabled,true);
assert.match(hint.textContent,/antérieur à aujourd/);
const service=formResult;
service.elements.start.value=day(1,12);
service.oninput();
assert.equal(service.elements.finish.min,day(1)+'T12:01');
assert.equal(button.disabled,true);
service.elements.finish.value=day(1)+'T12:01';
service.oninput();
assert.equal(button.disabled,false);
`,ctx);
console.log('PASS : formulaire planning, réservation même jour, blocage explicite, véhicule inchangé.');
