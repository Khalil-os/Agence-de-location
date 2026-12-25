const $ = s => document.querySelector(s),
  modal = $('dialog')
const esc = v => String(v ?? '').replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')
  .replaceAll('"', '&quot;')
const fmt = (d, o = {
  day: 'numeric',
  month: 'short'
}) => new Date(d.length === 10 ? d + 'T12:00' : d).toLocaleDateString('fr-FR', o)
const stamp = d => fmt(d) + ' · ' + d.slice(11)
const num = n => Number(n).toLocaleString('fr-FR', {
  maximumFractionDigits: 2
})
const money = n => num(n) + ' MAD'
const paths = {
  exit: 'M10 3H4v18h6M9 12h13m-5-5 5 5-5 5',
  refresh: 'M3 12a9 9 0 0 1 16-6l2 3m0-6v6h-6M21 12a9 9 0 0 1-16 6l-2-3m0 6v-6h6',
  home: 'M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z',
  car: 'M3 10l2.5-6h13l2.5 6m-18 0h18l1 3v5H2v-5z M5 18v2m14-2v2M5 14h2m10 0h2',
  calendar: 'M3 5h18v16H3zM7 3v4m10-4v4M3 10h18M7 14h2m4 0h3m-9 3h2',
  file: 'M5 2h9l5 5v15H5zM14 2v6h5M9 12h6m-6 4h5',
  users: 'M15 21v-2a5 5 0 0 0-5-5H7a5 5 0 0 0-5 5v2M12 7a3.6 3.6 0 1 1-7.2 0 3.6 3.6 0 1 1 7.2 0M16 4a3.5 3.5 0 0 1 0 7m1 4q5 0 5 6',
  wallet: 'M21 8H5a2 2 0 0 1 0-4h13v4M3 6v13q0 2 2 2h16V8m0 4h-6v5h6',
  tool: 'M21 5a6 6 0 0 1-7 8L6 21a2.5 2.5 0 0 1-3-3l8-8a6 6 0 0 1 8-7l-4 4 2 2z',
  bell: 'M4 17q2-3 2-9a6 6 0 0 1 12 0q0 6 2 9zM10 21h4',
  search: 'M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0m-2 5 6 6',
  plus: 'M12 5v14M5 12h14',
  right: 'M9 6l6 6-6 6',
  left: 'M15 6l-6 6 6 6',
  arrow: 'M4 12h16m-6-6 6 6-6 6',
  close: 'M6 6l12 12M6 18 18 6',
  menu: 'M3 6h18M3 12h18M3 18h18',
  check: 'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M8 12l3 3 5-6',
  key: 'M21 8a6 6 0 1 1-12 0 6 6 0 1 1 12 0M11 12 3 20m2-2 3 3m0-6 2 2',
  pin: 'M20 10q0 5-8 12-8-7-8-12a8 8 0 1 1 16 0M15 10a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
  box: 'M3 7l9-5 9 5v10l-9 5-9-5zM3 7l9 5 9-5m-9 5v10',
  clock: 'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M12 6v6l4 2',
  gear: 'M5 5l3 1 2-4h4l2 4 3-1 2 4-2 3 2 3-2 4-3-1-2 4h-4l-2-4-3 1-2-4 2-3-2-3z M16 12a4 4 0 1 1-8 0 4 4 0 1 1 8 0'
}
const icon = k => '<svg aria-hidden="true" viewBox="0 0 24 24"><path d="' + paths[k] + '"/></svg>'
const btn = (a, t, cl = '', label = '') =>
  `<button type="button" class="${cl}" data-do="${a}" ${label?'aria-label="'+label+'" title="'+label+'"':''}>${t}</button>`
const pages = {
  home: 'Tableau de bord',
  calendar: 'Planning',
  contracts: 'Contrats',
  clients: 'Clients',
  cars: 'Véhicules',
  models: 'Modèles',
  maintenance: 'Maintenance',
  alerts: 'Alertes',
  invoices: 'Factures',
  settings: 'Paramètres'
}
const icons = ['home', 'calendar', 'file', 'users', 'car', 'box', 'tool', 'bell', 'wallet', 'gear']
const titles = {
  contracts: 'Nouveau contrat',
  cars: 'Ajouter un véhicule',
  models: 'Ajouter un modèle',
  clients: 'Nouveau client',
  maintenance: 'Planifier une intervention'
}
let page = 'home',
  offset = -2,
  query = '',
  filter = '',
  carSort = '',
  from = '',
  until = '',
  timer

function notify(t) {
  $('#toast').textContent = t;
  clearTimeout(timer);
  timer = setTimeout(() => $('#toast').textContent = '', 3600)
}

function show(title, body) {
  modal.innerHTML = '<div class="heading"><h2>' + title + '</h2>' + btn('close', icon('close'), 'flat',
    'Fermer') + '</div>' + body
  if (!modal.open) modal.showModal()
  modal.scrollTop = 0
}

function go(k) {
  page = k;
  query = filter = carSort = from = until = '';
  offset = -2;
  modal.close();
  document.body.classList.remove('open');
  render();
  window.scrollTo(0, 0)
}

function render() {
  const count = alerts().length + (db.conflicts || []).length
  $('aside').innerHTML = '<div class="brand"><i></i>Motora</div>' + Object.keys(pages).map((k, i) =>
      (['MENU PRINCIPAL', '', '', '', 'PARC AUTO', '', '', '', 'FINANCES', ''][i] ? '<small>' + [
        'MENU PRINCIPAL', '', '', '', 'PARC AUTO', '', '', '', 'FINANCES'
      ][i] + '</small>' : '') +
      btn('go ' + k, icon(icons[i]) + pages[k] + (k === 'alerts' && count ? '<b>' + count + '</b>' : ''),
        'nav ' + (page === k ? 'selected ' : '') + k)).join('') +
    '<div class="agency">' + icon('pin') + '<div>Agence Casablanca<small>Maroc</small></div></div>'
  $('header').innerHTML = btn('menu', icon('menu'), 'flat mobile', 'Menu') + btn('search', icon('search') +
      '<span>Rechercher...</span><kbd>Ctrl K</kbd>', 'search', 'Rechercher') +
    switcher() + btn('refresh', icon('refresh'), 'flat reload', 'Actualiser') + btn('go alerts', icon(
      'bell'), 'flat bell ' + (count ? 'dot' : ''), 'Alertes') + '<div class="profile"><strong>' + esc(
      account.slice(0, 2).toUpperCase()) + '</strong><div>' + esc(account) +
    '<small>Administrateur</small></div></div>' + btn('logout', icon('exit'), 'flat', 'Se déconnecter')
  let action = titles[page] ? page : ['home', 'calendar'].includes(page) ? 'contracts' : null
  $('#content').innerHTML = '<div class="heading"><div><h1>' + pages[page] + '</h1><div class="date">' +
    icon('calendar') + fmt(day(), {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
      year: 'numeric'
    }) + '</div></div>' + (action ? btn('edit ' + action, icon('plus') + titles[action], 'primary') : '') +
    '</div>' +
    (page === 'home' ? dashboard() : page === 'calendar' ? schedule() : page === 'settings' ? settings() :
      toolbar() + '<div id="results"></div>')
  if ($('#results')) list()
  alignSchedule()
}
const pictures = ['Renault Clio V', 'Dacia Duster', 'Peugeot 208', 'Volkswagen Golf 8', 'Hyundai i10',
  'BMW Série 3', 'Dacia Logan', 'Hyundai Tucson'
]
const photo = c => pictures.includes(vehicle(c)) ?
  `<span class="photo p${pictures.indexOf(vehicle(c))}"></span>` : icon('car')
const nameplate = c => photo(c) + '<div>' + esc(vehicle(c)) + '<small>' + esc(c.plate) + '</small></div>'
const personOf = x => esc(person(get('clients', x.client)))
const carOf = x => get('cars', x.car)
const badge = t => '<span class="tag ' + tone(t) + '">' + esc(t) + '</span>'
const tone = t => ['Disponible', 'Disponible sur la période', 'Payée', 'Terminée'].includes(t) ? 'green' : ['En cours', 'En location']
  .includes(t) ? 'blue' : t.startsWith('Planifi') ? 'purple' : ['Maintenance', 'Non payée', 'Entretien requis', 'Réparation requise'].includes(t) ?
  'orange' : 'gray'
const empty = '<p class="empty">Aucun résultat</p>'
const invoices = () => db.contracts.filter(x => x.number)

function dashboard() {
  const available = db.cars.filter(c => state(c) === 'Disponible').length
  const rented = db.contracts.filter(x => x.status === 'En cours')
  const paidMonth = invoices().filter(x => x.paidAt?.startsWith(day().slice(0, 7)))
  const income = totalMoney(paidMonth)
  const returns = rented.sort((a, b) => a.finish.localeCompare(b.finish)).slice(0, 3)
  const due = rented.filter(x => x.finish < now()).length
  const percentage = db.cars.length ? Math.round(100 * rented.length / db.cars.length) : 0
  return '<div class="stats">' + [
      ['car', 'Parc total', db.cars.length, db.models.length + ' modèles', 'red', 'cars'],
      ['check', 'Disponibles', available, db.cars.filter(c => state(c) === 'Maintenance').length +
        ' en maintenance', 'green', 'cars Disponible'
      ],
      ['key', 'En location', rented.length, percentage + ' % du parc', 'blue', 'contracts En_cours'],
      ['wallet', 'Encaissements du mois', num(income) + ' <em>MAD</em>', paidMonth.length + ' factures réglées', 'purple', 'invoices']
    ].map(([i, label, n, sub, t, a]) => btn('go ' + a, '<span class="tile ' + t + '">' + icon(i) +
      '</span><div>' + label + '<strong>' + n + '</strong><small>' + sub + '</small></div>', 'card stat'))
    .join('') + '</div>' + schedule() +
    '<div class="lower">' + panel(due ? 'Retours · ' + due + ' en retard' : 'Retours à venir',
      'contracts En_cours', returns.map(x => btn('view contracts ' + x.id, nameplate(carOf(x)) + '<span>' +
        personOf(x) + '</span><b class="' + (x.finish < now() ? 'overdue' : '') + '">' + (x.finish
          .startsWith(day()) ? 'Aujourd’hui' : fmt(x.finish)) + ' · ' + x.finish.slice(11) + '</b>', 'row'
        )).join('')) +
    panel('Alertes', 'alerts', planningRows(2) + alertRows(3)) + '</div>' + finances()
}

function panel(title, k, rows) {
  return '<article class="card"><div class="heading"><h2>' + title + '</h2>' + btn('go ' + k, 'Voir tout ' +
    icon('arrow'), 'link') + '</div>' + (rows || empty) + '</article>'
}

function planningRows(n) {
  return (db.conflicts || []).slice(0, n).map(x =>
    btn('view ' + x.kind + ' ' + x.id, '<span class="tile orange">' + icon('clock') +
      '</span><div>' + esc(vehicle(get('cars', x.car))) + '<small>' +
      esc(x.reason) + '</small></div>' + icon('right'), 'row')).join('')
}

function alertRows(n) {
  return alerts().slice(0, n).map(({
    c,
    type,
    info
  }) => {
    const planned = db.maintenance.find(x => x.car === c.id && x.type.toLowerCase() === type
      .toLowerCase() && active(x))
    return btn(planned ? 'view maintenance ' + planned.id : 'service ' + c.id + ' ' + type.split(' ')[
      0], '<span class="tile orange">' + icon('tool') + '</span><div>' + type + '<small>' + esc(
        vehicle(c) + ' · ' + c.plate) + '</small></div><b>' + (planned ? planned.status : info
        .includes('-') ? fmt(info) : esc(info)) + '</b>' + icon('right'), 'row')
  }).join('')
}

function planningDayButton(carId, selectedDay, current = now()) {
  if (isPastRentalDay(selectedDay, current)) {
    const reason = esc('Date passée, non réservable : ' + fmt(selectedDay))
    return '<button type="button" class="past-day" data-past-day="' + selectedDay +
      '" disabled aria-label="' + reason + '" title="' + reason + '"></button>'
  }
  return btn('book ' + carId + ' ' + selectedDay, '',
    selectedDay === current.slice(0,10) ? 'today' : '', 'Créer un contrat le ' + fmt(selectedDay))
}

function schedule() {
  const full = page === 'calendar',
    dates = Array.from({
      length: 7
    }, (_, i) => day(i + offset)),
    first = dates[0],
    last = day(offset + 7),
    current = now()
  const events = [...db.contracts, ...db.maintenance].map(x => ({
    ...x,
    start: x.departure?.time || x.actualStart || x.start,
    finish: x.status === 'En cours' && x.finish < now() ? now() : x.actual || x.arrival?.time || x.finish
  })).filter(x => !x.status.startsWith('Annul') && !expiredPlan(x) && x.start < last && x.finish > first + 'T00:00')

  function pos(d) {
    return Math.max(0, Math.min(7, (Date.parse(d + 'Z') - Date.parse(first + 'T00:00Z')) / 86400000)) *
      100 / 7
  }

  function bar(x) {
    const t = x.type ? 'orange' : tone(x.status),
      label = x.type ? esc(x.type) : personOf(x)
    return `<button class="event ${t}" data-do="view ${x.type?'maintenance':'contracts'} ${x.id}" title="${label} · ${stamp(x.start)} → ${stamp(x.finish)}" style="left:${pos(x.start)}%;width:${pos(x.finish)-pos(x.start)}%">${x.type?icon('tool'):''}${label}</button>`
  }
  return '<article class="card planning"><div class="heading"><h2>Planning des locations</h2><div class="controls">' +
    btn('week -7', icon('left'), '', 'Semaine précédente') + '<b>' + fmt(first) + ' – ' + fmt(dates[6], {
      day: 'numeric',
      month: 'short',
      year: 'numeric'
    }) + '</b>' + btn('week 7', icon('right'), '', 'Semaine suivante') + btn('week 0', 'Aujourd’hui') +
    '</div></div>' +
    '<div class="scroll"><div class="schedule"><div class="line days"><div>Véhicule</div><div class="track">' +
    dates.map(d => '<span class="' + (isPastRentalDay(d, current) ? 'past-day' : d === current.slice(0,10) ? 'today' : '') + '">' + fmt(d, {
      weekday: 'short'
    }).replace('.', '') + ' <b>' + Number(d.slice(-2)) + '</b></span>').join('') + '</div></div>' +
    db.cars.slice(0, full ? undefined : 5).map(c => '<div class="line">' + btn('view cars ' + c.id,
      nameplate(c), 'nameplate') + '<div class="track">' + dates.map(d => planningDayButton(c.id, d, current)).join('') + events.filter(x => x
      .car === c.id).map(bar).join('') + '</div></div>').join('') + '</div></div>' +
    '<footer><div class="legend"><span class="blue">En cours</span><span class="purple">Planifié</span><span class="orange">Maintenance</span><span class="gray">Clôturé</span><span class="past-day-label">Jours passés non réservables</span></div>' +
    (full ? '' : btn('go calendar', 'Voir le planning ' + icon('arrow'), 'link')) + '</footer></article>'
}

function settings() {
  return '<article class="card pad preferences"><h2>Apparence</h2><p>Le thème choisi est conservé sur cet appareil.</p>' +
    switcher() + '<h2>Session</h2><p>' + esc(account) + ' · Administrateur · Casablanca</p>' + btn('logout',
      icon('exit') + 'Se déconnecter', 'danger') + '</article>'
}

function sortToolbar() {
  const orders = [
    ['', 'Ordre initial'], ['brand', 'Marque (A → Z)'], ['brandDesc', 'Marque (Z → A)'],
    ['price', 'Prix / jour croissant'], ['priceDesc', 'Prix / jour décroissant'],
    ['popular', 'Les plus loués']
  ]
  return '<div class="fleet-order"><span id="fleet-count" aria-live="polite"></span>' +
    '<label>Trier par <select id="car-sort">' + orders.map(([key, label]) =>
      '<option value="' + key + '"' + (carSort === key ? ' selected' : '') + '>' + label + '</option>'
    ).join('') + '</select></label></div>'
}

function toolbar() {
  if (page === 'alerts') return ''
  let options = {
    cars: ['Disponible', 'Réservé', 'En location', 'Maintenance prévue', 'Maintenance', 'Entretien requis', 'Réparation requise', 'Suspendu', 'Retiré'],
    contracts: ['Planifié', 'En cours', 'Clôturé', 'Annulé'],
    maintenance: ['Planifiée', 'En cours', 'Terminée', 'Annulée'],
    invoices: ['Payée', 'Non payée']
  } [page]
  return '<div class="toolbar"><input aria-label="Rechercher" placeholder="Rechercher..." id="q" value="' +
    esc(query) + '">' + (options ?
      '<select id="filter" aria-label="Statut"><option value="">Tous les statuts</option>' + options.map(
        o => '<option ' + (o === filter ? 'selected' : '') + '>' + o + '</option>').join('') + '</select>' :
      '') + (page === 'cars' ? '<label>Disponible du<input id="from" type="datetime-local" step="60" value="' + esc(from) +
      '"></label><label>au<input type="datetime-local" id="until" step="60" value="' + esc(until) + '"></label>' + btn(
        'go cars', 'Effacer') : '') + '</div>' + (page === 'cars' ? sortToolbar() : '')
}
const payment = x => x.paid ? 'Payée' : 'Non payée'

function row(k, x) {
  switch (k) {
    case 'cars':
      return [nameplate(x), [model(x).category, num(x.km) + ' km', money(model(x).price) + '/j'], state(x)]
    case 'clients':
      return [esc(person(x)), [identity(x), x.phone, x.email], x.needsCorrection ? 'À régulariser' : '']
    case 'models':
      return [esc(x.brand + ' ' + x.model), [x.category, x.fuel, x.gear, money(x.price) + '/j'], '']
    case 'contracts':
      return [nameplate(carOf(x)), ['CT-' + x.id, person(get('clients', x.client)), stamp(x.start) + ' → ' +
        stamp(x.finish)
      ], x.status]
    case 'maintenance':
      return [nameplate(carOf(x)), [x.type, stamp(x.start) + ' → ' + stamp(x.finish)], x.status]
    case 'invoices':
      return [esc(x.number), [x.billedClient, x.billedCar, fmt(x.issued), money(
        bill(x).total)], payment(x)]
  }
}

// Le titre est parfois du HTML. Chercher uniquement dans les données affichées.
function searchTitle(k, x) {
  switch (k) {
    case 'clients': return person(x)
    case 'models': return x.brand + ' ' + x.model
    case 'invoices': return x.number
    default: {
      const c = k === 'cars' ? x : carOf(x)
      return vehicle(c) + ' ' + c.plate
    }
  }
}

function rows(k, q = '', status = '') {
  const needle = q.trim().toLowerCase()
  return (k === 'invoices' ? invoices() : db[k]).map(x => {
    if (k === 'cars' && from && until && (x.admin !== 'Actif' || conflict(x.id, from, until))) return ''
    const [title, cells, s] = row(k, x)
    if (status && s !== status) return ''
    if (needle && ![searchTitle(k, x), ...cells, s].join(' ').toLowerCase().includes(needle)) return ''
    return btn('view ' + k + ' ' + x.id, '<div class="lead">' + title + '</div>' + cells.map(v =>
      '<span>' + esc(v) + '</span>').join('') + (s ? badge(s) : '') + icon('right'), 'row')
  }).join('')
}

function syncAvailabilityFields() {
  const start = $('#from'), finish = $('#until')
  from = start.value
  until = finish.value
  // Conserver les saisies pour que l'agent puisse corriger l'une des deux dates.
  // Les bornes natives excluent aussi l'égalité (précision à la minute).
  const current = now()
  boundPeriod(start, finish, current)
  start.required = Boolean(until)
  finish.required = Boolean(from)
  const reversed = Boolean(from && until && from >= until)
  const orderError = 'La date et l’heure « Disponible du » doivent être strictement antérieures à « au ».'
  const past = isPastRentalDay(from, current)
  const pastError = 'Le début de la recherche ne peut pas être antérieur à aujourd’hui.'
  start.setCustomValidity(past ? pastError : reversed ? orderError : '')
  finish.setCustomValidity(reversed ? orderError : '')
  const invalidStart = !start.validity.valid, invalidFinish = !finish.validity.valid
  let message = past ? pastError : reversed ? orderError : ''
  if (!message && (start.validity.badInput || finish.validity.badInput))
    message = 'Renseignez des dates et heures complètes et valides.'
  if (!message && Boolean(from) !== Boolean(until))
    message = 'Renseignez les deux dates et heures de disponibilité.'
  if (!message && (invalidStart || invalidFinish))
    message = 'Vérifiez les dates et heures de disponibilité.'
  for (const [input, invalid] of [[start, invalidStart], [finish, invalidFinish]]) {
    if (invalid) {
      input.setAttribute('aria-invalid', 'true')
      input.setAttribute('aria-describedby', 'availability-error')
    } else {
      input.removeAttribute('aria-invalid')
      input.removeAttribute('aria-describedby')
    }
  }
  return message
}

let availabilityRequest = 0
async function list() {
  const request = ++availabilityRequest
  const invalid = page === 'cars' ? syncAvailabilityFields() : ''
  if (page === 'cars' && $('#fleet-count')) $('#fleet-count').textContent = ''
  if (page === 'cars' && !invalid) {
    if (!(from && until)) {
      $('#results').innerHTML = inventory()
      return
    }
    $('#results').innerHTML = '<p class="empty">Vérification des disponibilités…</p>'
    try {
      const result = await api('availability?' + new URLSearchParams({start: from, finish: until}))
      if (request === availabilityRequest && page === 'cars' && $('#results'))
        $('#results').innerHTML = inventory(new Set(result.ids))
    } catch (error) {
      if (request === availabilityRequest && page === 'cars' && $('#results'))
        $('#results').innerHTML = '<p role="alert" class="empty">' + esc(error.message) + '</p>'
    }
    return
  }
  $('#results').innerHTML = '<article class="card results">' + (invalid ?
    '<p id="availability-error" role="alert" class="empty">' + esc(invalid) + '</p>' : (page === 'alerts' ?
      planningRows() + alertRows() : rows(page, query, filter)) || empty) + '</article>'
}

function search() {
  let q = $('#global').value
  $('#hits').innerHTML = ['cars', 'clients', 'contracts', 'maintenance', 'invoices', 'models'].map(k => {
    let items = rows(k, q)
    return items ? '<h3>' + pages[k] + '</h3>' + items : ''
  }).join('') || empty
}
document.addEventListener('keydown', e => {
  if (db && e.ctrlKey && e.key.toLowerCase() === 'k' && !modal.open) {
    e.preventDefault();
    $('.search').click()
  }
})
document.addEventListener('input', e => {
  const v = e.target.value
  switch (e.target.id) {
    case 'global':
      search();
      return
    case 'q':
      query = v;
      break
    case 'filter':
      filter = v;
      break
    case 'car-sort':
      carSort = v;
      break
    case 'from':
      from = v;
      break
    case 'until':
      until = v;
      break
    default:
      return
  }
  list()
})
