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
const identity = p => db.documentTypes[p.documentType] + ' · ' + p.documentNumber
const expiredPlan = (x, current = now()) => x.status.startsWith('Planifi') && x.finish <= current
const active = x => x.status === 'En cours' || (x.status.startsWith('Planifi') && !expiredPlan(x))
const runningFor = id => [...db.contracts, ...db.maintenance].some(
  x => x.car === id && x.status === 'En cours')

const windowOf = x => [x.departure?.time || x.actualStart || x.start,
  x.arrival?.time || x.actual || x.finish]
function critical(c, finish = now(), current = now()) {
  return c.repair || c.km >= c.oil || (c.visit && c.visit < (finish > current ? finish : current).slice(0, 10))
}
// Préfiltrage ergonomique. Le serveur revérifie toutes les écritures sous verrou.
function vehicleIssue(id, start, finish, skip, rental = true, current = now()) {
  const c = get('cars', id)
  if (!c) return 'Sélectionnez un véhicule.'
  if (c.admin !== 'Actif') return 'Le véhicule est suspendu ou retiré.'
  if (finish <= start) return 'La fin prévue doit suivre le début prévu.'
  if (c.since && start.slice(0,10) < c.since) return 'Période antérieure à la mise en circulation du véhicule.'
  if (rental && c.repair) return 'Réparation requise après le retour. Terminez la réparation avant de louer.'
  if (rental && c.km >= c.oil) return 'Vidange échue : effectuez la maintenance avant la location.'
  if (rental && critical(c, finish, current)) return 'Visite technique échue avant la fin prévue.'
  for (const x of [...db.contracts, ...db.maintenance]) {
    if (x === skip || x.car !== c.id || x.status.startsWith('Annul') || expiredPlan(x, current)) continue
    const [left, right] = windowOf(x)
    if (x.status === 'En cours' && right <= current && finish > left)
      return 'Retour ou fin de maintenance non enregistré : véhicule indisponible.'
    if (x.status === 'En cours' && start <= current && current < finish)
      return 'Véhicule encore engagé : attendez son retour.'
    if (start < right && left < finish)
      return 'Ce véhicule est déjà réservé ou en maintenance sur cette période.'
  }
  return ''
}
function conflict(id, start, finish, skip, rental = true, current = now()) {
  return Boolean(vehicleIssue(id, start, finish, skip, rental, current))
}

// Interdit uniquement les jours antérieurs à aujourd'hui, pas les heures du jour même.
const isPastRentalDay = (value, current = now()) => Boolean(value) && value.slice(0,10) < current.slice(0,10)

// Les heures civiles du formulaire ne dépendent pas du passage à l'heure d'été.
function shiftAvailabilityMinute(value, delta) {
  if (!value) return ''
  const time = Date.parse(value + 'Z')
  if (!Number.isFinite(time)) return ''
  const shifted = new Date(time + delta * 60000).toISOString().slice(0, 16)
  return /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(shifted) ? shifted : ''
}

function boundPeriod(start, finish, current, planning = false) {
  start.min = current.slice(0, 10) + 'T00:00'
  const floor = planning ? current : start.min
  finish.min = shiftAvailabilityMinute(start.value > floor ? start.value : floor, 1)
  // En planification, la fin préremplie ne doit pas limiter le choix du début.
  if (!planning) start.max = finish.value > start.min ? shiftAvailabilityMinute(finish.value, -1) : ''
}

function periodError(start, finish, current = now()) {
  if (!start || !finish) return 'Renseignez les deux dates et heures prévues.'
  if (finish <= start) return 'La fin prévue doit être strictement après le début prévu.'
  if (finish <= current) return 'La fin prévue est déjà passée. Choisissez une date et une heure futures.'
  if (isPastRentalDay(start, current)) return 'Le début prévu ne peut pas être antérieur à aujourd’hui.'
  return ''
}

// Le clic dans le planning propose un créneau du jour choisi, jamais un autre jour.
// Si 9 h–18 h chevauche une réservation, chercher le plus grand créneau libre de cette plage.
function planningPreset(id, selectedDay, current = now()) {
  if (isPastRentalDay(selectedDay, current)) return null
  const opening = selectedDay + 'T09:00', closing = selectedDay + 'T18:00'
  const start = selectedDay === current.slice(0,10) && current > opening ? current : opening
  const finish = start >= closing ? selectedDay + 'T23:59' : closing
  const requested = {start, finish}
  if (periodError(start, finish, current) || !conflict(id, start, finish, undefined, true, current)) return requested
  const boundaries = new Set([start, finish])
  for (const x of [...db.contracts, ...db.maintenance]) {
    if (x.car !== id || x.status.startsWith('Annul') || expiredPlan(x, current)) continue
    for (const t of windowOf(x)) if (start < t && t < finish) boundaries.add(t)
  }
  const times = [...boundaries].sort()
  let best = requested, length = 0
  for (let i = 0; i < times.length - 1; i++) {
    for (let j = times.length - 1; j > i; j--) {
      const duration = Date.parse(times[j] + 'Z') - Date.parse(times[i] + 'Z')
      if (duration <= length) break
      if (!conflict(id, times[i], times[j], undefined, true, current)) {
        best = {start:times[i], finish:times[j]}
        length = duration
        break
      }
    }
  }
  return best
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

// Deux années calendaires : 29/02 devient 28/02 dans une année non bissextile.
function permitAnniversary(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value || '')) return null
  const [y,m,d] = value.split('-').map(Number)
  if (y > 9997) return null
  const last = new Date(Date.UTC(y + 2, m, 0)).getUTCDate()
  return String(y + 2).padStart(4,'0') + '-' + String(m).padStart(2,'0') + '-' + String(Math.min(d,last)).padStart(2,'0')
}
function permitAgeError(obtained, today = day()) {
  if (!obtained) return 'Renseignez la date d’obtention du permis.'
  if (obtained > today) return 'La date d’obtention ne peut pas être future.'
  const eligible = permitAnniversary(obtained)
  if (!eligible || eligible > today)
    return 'Inscription refusée. 2 ans de permis requis. Première date possible le ' +
      (eligible ? eligible.split('-').reverse().join('/') : '—') + '.'
  return ''
}
function permitDatesError(p, today = day()) {
  const ageError = permitAgeError(p.obtained, today)
  if (ageError) return ageError
  if (!p.expires || p.expires <= p.obtained) return 'La date d’expiration doit suivre strictement la date d’obtention.'
  return ''
}
function permitError(p, start, finish) {
  if (!p) return 'Sélectionnez un client.'
  const dates = permitDatesError(p)
  if (dates) return dates
  if (p.needsCorrection) return 'Régularisez les coordonnées de ce client avant de louer.'
  const earliest = permitAnniversary(p.obtained)
  if (!earliest || start.slice(0,10) < earliest) return 'Permis de moins de 2 ans à la date de début. Location possible à partir du ' + (earliest || '—') + '.'
  if (finish.slice(0,10) > p.expires) return 'Le permis doit couvrir le dernier jour prévu.'
  return ''
}
const validClientName = value => /^\p{L}{1,20}$/u.test(value)
