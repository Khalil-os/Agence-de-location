const iso = date => new Date(+date - date.getTimezoneOffset() * 60000).toISOString().slice(0, 16)

function day(n = 0, h) {
  let d = new Date()
  d.setDate(d.getDate() + n)
  if (h != null) d.setHours(h, 0, 0, 0)
  return iso(d).slice(0, h == null ? 10 : 16)
}
const now = () => iso(new Date())
const days = (a, b) => Math.max(1, Math.ceil((Date.parse(b + 'Z') - Date.parse(a + 'Z')) / 86400000))
let db, account

function hydrate(result) {
  db = result.state
  account = result.user
}
async function refresh() {
  try {
    hydrate(await api('state'))
    render()
  } catch (err) {
    document.querySelector('#content').innerHTML =
      '<article class="card pad"><h2>Connexion interrompue</h2><p>' + esc(err.message) + '</p>' + btn(
        'refresh', 'Réessayer') + btn('logout', 'Déconnexion') + '</article>'
  }
}
const get = (list, id) => db[list].find(x => x.id === +id)
const model = c => get('models', c.mid)
const vehicle = c => model(c).brand + ' ' + model(c).model
const person = p => p.first + ' ' + p.last
const expiredPlan = x => x.status.startsWith('Planifi') && x.finish <= now()
const active = x => x.status === 'En cours' || (x.status.startsWith('Planifi') && !expiredPlan(x))
const runningFor = id => [...db.contracts, ...db.maintenance].some(
  x => x.car === id && x.status === 'En cours')

const windowOf = x => [x.departure?.time || x.actualStart || x.start,
  x.arrival?.time || x.actual || x.finish]
function licenceError(p, start, finish) {
  if (!p?.obtained) return 'Complétez la date d’obtention du permis dans la fiche client.'
  const year = Number(p.obtained.slice(0, 4)) + 2
  const suffix = p.obtained.slice(4)
  const eligible = String(year) + (suffix === '-02-29' ? '-02-28' : suffix)
  if (start.slice(0, 10) < eligible)
    return 'Deux ans de permis requis. Location possible dès le ' + eligible.split('-').reverse().join('/') + '.'
  return p.expires < finish.slice(0, 10) ? 'Permis expiré avant la fin du contrat.' : ''
}

function critical(c, finish = now()) {
  return c.repair || c.km >= c.oil || (c.visit && c.visit < (finish > now() ? finish : now()).slice(0, 10))
}
// Préfiltrage ergonomique. Le serveur revérifie toutes les écritures sous verrou.
function conflict(id, start, finish, skip, rental = true) {
  const c = get('cars', id)
  if (!c || c.admin !== 'Actif' || finish <= start || start.slice(0, 10) < c.since || (rental && critical(c, finish))) return true
  const current = now()
  return [...db.contracts, ...db.maintenance].some(x => {
    if (x === skip || x.car !== id || x.status.startsWith('Annul') || expiredPlan(x)) return false
    const [left, right] = windowOf(x)
    if (x.status === 'En cours' && ((right <= current && finish > left) || start <= current && current < finish)) return true
    return start < right && left < finish
  })
}

function state(c) {
  if (c.admin !== 'Actif') return c.admin
  const current = now()
  const running = x => x.car === c.id && x.status === 'En cours'
  const planned = x => x.car === c.id && x.status.startsWith('Planifi') &&
    x.start <= current && current < x.finish
  if (db.contracts.some(running)) return 'En location'
  if (db.maintenance.some(running)) return 'Maintenance'
  if (c.repair) return 'Réparation requise'
  if (db.contracts.some(planned)) return 'Réservé'
  if (db.maintenance.some(planned)) return 'Maintenance prévue'
  return critical(c) ? 'Entretien requis' : 'Disponible'
}

// Ne jamais remplacer silencieusement un véhicule choisi par l'agent.
function vehicleIndex(options, preferred) {
  return [...options].findIndex(opt => !opt.disabled &&
    (preferred == null || Number(opt.value) === preferred))
}

function alerts() {
  const repairs = db.cars.filter(c => c.repair).map(c => ({
    c, type: 'Réparation', info: 'Véhicule immobilisé'
  }))
  return repairs.concat(db.alerts.map(a => {
    const c = get('cars', a.car),
      oil = a.type === 'VIDANGE'
    return {
      c,
      type: oil ? 'Vidange' : 'Visite technique',
      info: oil ? (c.oil <= c.km ? 'Échéance atteinte' : 'Dans ' + (c.oil - c.km) + ' km') : c.visit ||
        'À vérifier'
    }
  }))
}
const bill = x => x.bill

const cents = n => Math.round(Number(n) * 100)
const totalMoney = xs => xs.reduce((sum, x) => sum + cents(x.bill.total), 0) / 100
