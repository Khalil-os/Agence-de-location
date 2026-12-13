// Données de démonstration. Dates locales au format des champs datetime-local.
const iso = date => new Date(+date-date.getTimezoneOffset()*60000).toISOString().slice(0,16)
function day(n=0,h){
  let d=new Date()
  d.setDate(d.getDate()+n)
  if(h!=null)d.setHours(h,0,0,0)
  return iso(d).slice(0,h==null?10:16)
}
const now=()=>iso(new Date())
const days=(a,b)=>Math.max(1,Math.ceil((Date.parse(b+'Z')-Date.parse(a+'Z'))/86400000))
const key='motora.demo.1'
function sample(){
 const models=['Renault Clio V','Dacia Duster','Peugeot 208','Volkswagen Golf 8','Hyundai i10','BMW Série 3','Dacia Logan','Hyundai Tucson'].map((name,id)=>({
 id,brand:name.split(' ')[0],model:name.slice(name.indexOf(' ')+1),category:['Citadine','SUV','Citadine','Compacte','Citadine','Berline','Berline','SUV'][id],
 fuel:id%2?'Diesel':'Essence',gear:id%3?'Automatique':'Manuelle',seats:5,price:[300,450,350,550,250,950,270,650][id]}))
 const cars=Array.from({length:16},(_,id)=>({id,mid:id%8,plate:(12345+id*4127)+' | '+['A','B','D','E'][id%4]+' | '+(id%2?6:33),
 color:['Blanc','Anthracite','Bleu','Argent','Rouge','Noir','Blanc','Bleu nuit'][id%8],km:24680+id*1350,oil:id===0?25000:33000+id*1350,visit:day(id===4?5:id===7?12:132),since:'2024-03-14',admin:'Actif'}))
 const clients=['Yassine El Amrani','Salma Bennani','Mehdi Alaoui','Inès Tazi','Omar Benali','Lina Idrissi','Karim Berrada','Sara Amrani','Adam Fassi','Nora Saadi','Anas El Mansouri','Aya Lahlou'].map((name,id)=>({id,first:name.split(' ')[0],last:name.slice(name.indexOf(' ')+1),cin:'TEST'+(4210+id),license:'DEMO-'+(9080+id),expires:day(900),phone:'06000000'+String(id).padStart(2,'0'),address:'Casablanca',email:''}))
 const contracts=[],maintenance=[]
 const inspection=(time,km)=>({time,km,level:80,outside:'Bon état',inside:'Propre',notes:''})
 function rent(car,client,a,b,h=10,end=17){
   let start=day(a,h),finish=day(b,end),km=cars[car].km
   let status=b<0?'Clôturé':a<0?'En cours':'Planifié'
   contracts.push({id:1040-contracts.length,car,client,start,finish,status,created:day(a-2,8),price:models[car%8].price,limit:days(start,finish)*250,extra:2,late:150,
   departure:a<0?inspection(start,km-(b<0?230:0)):null,arrival:b<0?inspection(finish,km):null,paid:b<-2})
 }
 rent(0,0,-2,1,8,10);rent(1,1,1,4);rent(2,2,-1,2);rent(3,3,2,5);rent(4,4,-3,0,9,16);rent(4,5,2,4);rent(5,6,-4,0,9,19);rent(6,7,-1,3);rent(8,8,-2,2);rent(10,9,-6,1);rent(11,11,1,3)
 for(let i=0;i<14;i++) rent(12+i%4,i%12,-4-i,-1-i)
 rent(1,10,-5,-1);rent(3,9,-6,-3)
 for(let car of [3,9])maintenance.push({id:car,car,type:car===3?'Vidange':'Réparation',start:day(-1,10),finish:day(1,12),status:'En cours',description:''})
 return {models,cars,clients,contracts,maintenance}
}
let db
try{db=JSON.parse(localStorage.getItem(key))}catch{}
db??=sample()
function save(){
 try{localStorage.setItem(key,JSON.stringify(db));return true}catch{return false}
}
const get=(list,id)=>db[list].find(x=>x.id===+id)
const model=c=>get('models',c.mid)
const vehicle=c=>model(c).brand+' '+model(c).model
const person=p=>p.first+' '+p.last
const active=x=>['En cours','Planifié','Planifiée'].includes(x.status)
function conflict(id,start,finish,skip){
 return [...db.contracts,...db.maintenance].some(x=>x!==skip&&x.car===id&&!x.status.startsWith('Annul')&&(x.departure?.time||x.start)<finish&&((x.actual||x.arrival?.time||x.finish)>start||x.status==='En cours'&&start<=now()))
}
function state(c){
 if(c.admin!=='Actif')return c.admin
 const busy=x=>x.car===c.id&&(x.status==='En cours'||active(x)&&x.start<=now()&&x.finish>now())
 return db.maintenance.some(busy)?'Maintenance':db.contracts.some(busy)?'En location':'Disponible'
}
function alerts(){
 return db.cars.filter(c=>c.admin!=='Retiré').flatMap(c=>[
 c.oil-c.km<=500&&{c,type:'Vidange',info:c.oil<=c.km?'Échéance atteinte':'Dans '+(c.oil-c.km)+' km'},
 c.visit&&c.visit<=day(15)&&{c,type:'Visite technique',info:c.visit}
 ].filter(Boolean))
}
function bill(x){
 const duration=days(x.start,x.finish)
 const excess=Math.max(0,x.arrival.km-x.departure.km-x.limit)
 const delay=Math.max(0,Math.ceil((Date.parse(x.arrival.time+'Z')-Date.parse(x.finish+'Z'))/86400000))
 return {duration,excess,delay,total:duration*x.price+excess*x.extra+delay*x.late}
}
