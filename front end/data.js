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

function conflict(id, start, finish, skip) {
  return [...db.contracts, ...db.maintenance].some(x => x !== skip && x.car === id && !x.status.startsWith(
    'Annul') && (x.departure?.time || x.start) < finish && ((x.actual || x.arrival?.time || x.finish) >
    start || x.status === 'En cours' && start <= now()))
}

function state(c) {
  if (c.admin !== 'Actif') return c.admin
  const busy = x => x.car === c.id && (x.status === 'En cours' || active(x) && x.start <= now() && x
    .finish > now())
  return db.maintenance.some(busy) ? 'Maintenance' : db.contracts.some(busy) ? 'En location' : 'Disponible'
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
