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
const active = x => ['En cours', 'Planifié', 'Planifiée'].includes(x.status)

const windowOf = x => [x.departure?.time || x.actualStart || x.start,
  x.arrival?.time || x.actual || x.finish]
function critical(c, finish = now()) {
  return c.km >= c.oil || (c.visit && c.visit < (finish > now() ? finish : now()).slice(0, 10))
}
// Préfiltrage ergonomique. Le serveur revérifie toutes les écritures sous verrou.
function conflict(id, start, finish, skip, rental = true) {
  const c = get('cars', id)
  if (!c || c.admin !== 'Actif' || finish <= start || (rental && critical(c, finish))) return true
  const current = now()
  return [...db.contracts, ...db.maintenance].some(x => {
    if (x === skip || x.car !== id || x.status.startsWith('Annul')) return false
    const [left, right] = windowOf(x)
    if (x.status === 'En cours' && ((right <= current && finish > left) || start <= current && current < finish)) return true
    return start < right && left < finish
  })
}

function state(c) {
  if (c.admin !== 'Actif') return c.admin
  const busy = x => x.car === c.id && (x.status === 'En cours' || active(x) && x.start <= now() && x
    .finish > now())
  return db.maintenance.some(busy) ? 'Maintenance' : db.contracts.some(busy) ? 'En location' : critical(c) ? 'Entretien requis' : 'Disponible'
}

function alerts() {
  return db.alerts.map(a => {
    const c = get('cars', a.car),
      oil = a.type === 'VIDANGE'
    return {
      c,
      type: oil ? 'Vidange' : 'Visite technique',
      info: oil ? (c.oil <= c.km ? 'Échéance atteinte' : 'Dans ' + (c.oil - c.km) + ' km') : c.visit ||
        'À vérifier'
    }
  })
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
function permitDatesError(p, today = day()) {
  if (!p.obtained) return 'Renseignez la date d’obtention du permis.'
  if (p.obtained > today) return 'La date d’obtention ne peut pas être future.'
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
