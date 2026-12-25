// Les formulaires gardent les clés de liaison (modèle, véhicule, client).
const labels = {
  brand: 'Marque',
  model: 'Modèle',
  category: 'Catégorie',
  fuel: 'Carburant',
  gear: 'Transmission',
  seats: 'Places',
  price: 'Tarif journalier (MAD)',
  mid: 'Modèle',
  plate: 'Immatriculation',
  color: 'Couleur',
  km: 'Kilométrage',
  oil: 'Prochaine vidange (km)',
  visit: 'Prochaine visite technique',
  since: 'Mise en circulation',
  admin: 'État administratif',
  first: 'Prénom',
  last: 'Nom',
  documentType: 'Pièce d’identité',
  documentNumber: 'Numéro de la pièce',
  license: 'N° de permis',
  obtained: 'Date d’obtention du permis',
  restored: 'Véhicule remis en bon état ?',
  expires: 'Expiration du permis',
  phone: 'Téléphone',
  email: 'E-mail',
  address: 'Adresse',
  start: 'Début prévu',
  finish: 'Fin prévue',
  car: 'Véhicule',
  client: 'Client',
  limit: 'Kilométrage autorisé',
  extra: 'MAD par km en plus',
  late: 'MAD par jour de retard',
  type: 'Intervention',
  description: 'Description',
  cost: 'Coût (MAD)',
  time: 'Date et heure',
  level: 'Carburant (%)',
  outside: 'État extérieur',
  inside: 'État intérieur',
  notes: 'Observations',
  actual: 'Fin réelle',
  actualStart: 'Début réel',
  created: 'Création'
}
const fields = {
  models: 'brand model category fuel gear seats price',
  cars: 'mid plate color km since admin oil visit',
  clients: 'documentType documentNumber first last phone email license obtained expires address',
  contracts: 'start finish car client price limit extra late',
  maintenance: 'start finish car type description',
  departure: 'time km level outside inside notes',
  arrival: 'time km level outside inside notes',
  done: 'actual km cost'
}
const enums = {
  fuel: ['Essence', 'Diesel', 'Électrique', 'Hybride'],
  gear: ['Manuelle', 'Automatique'],
  admin: ['Actif', 'Suspendu', 'Retiré'],
  type: ['Vidange', 'Visite technique', 'Réparation', 'Pneumatiques', 'Autre']
}
const numeric = 'mid seats price km oil car client limit extra late cost level'.split(' ')
const optional = ['email', 'address', 'description', 'notes', 'visit']
const choices = k => k === 'mid' ? db.models.map(m => [m.id, m.brand + ' ' + m.model]) : k === 'client' ? db
  .clients.map(p => [p.id, person(p) + ' · ' + identity(p) + (p.needsCorrection ? ' · À régulariser' : '')]) : k === 'car' ? db.cars.map(c => [c.id, vehicle(c) +
    ' · ' + c.plate
  ]) : enums[k]?.map(v => [v, v])

function phoneField(data) {
  const regions = db.phoneCountries || {}
  const names = new Intl.DisplayNames(['fr'], {type:'region'})
  const options = Object.entries(regions).map(([code, prefix]) => ({
    code, prefix, name: names.of(code) || code
  })).sort((a,b) => a.name.localeCompare(b.name,'fr'))
  const region = data.phoneRegion || 'MA'
  return '<label>Pays / indicatif<select name="phoneRegion" required>' +
    options.map(x => '<option value="' + esc(x.code) + '"' + (x.code === region ? ' selected' : '') +
      '>' + esc(x.name + ' (+' + x.prefix + ')') + '</option>').join('') +
    '</select></label><label>Numéro national (sans indicatif)<input name="nationalPhone" type="tel" inputmode="numeric" ' +
    'pattern="[0-9]+" maxlength="14" required value="' + esc(data.nationalPhone ?? data.phone ?? '') +
    '"><small>15 chiffres maximum avec l’indicatif. Ex. Maroc : 612345678 (sans 0 initial).</small></label>'
}

const inspectionOptions = {
  outside: ['Bon état', 'Rayure', 'Bosse', 'Vitre cassée', 'Accident', 'Autre dommage'],
  inside: ['Bon état', 'Tache', 'Siège déchiré', 'Équipement cassé', 'Autre dommage']
}

function field(k, v, step) {
  if (k === 'documentType') {
    return '<label>' + labels[k] + '<select required name="documentType">' +
      '<option value="">Choisir une pièce…</option>' +
      Object.entries(db.documentTypes).map(([code, name]) => '<option value="' + esc(code) + '"' +
        (code === v ? ' selected' : '') + '>' + esc(name) + '</option>').join('') + '</select></label>'
  }
  if (k === 'documentNumber') {
    return '<label><span id="document-label">' + labels[k] + '</span>' +
      '<input name="documentNumber" required maxlength="30" autocomplete="off" spellcheck="false" ' +
      'value="' + esc(v) + '"></label>'
  }
  const options = k === 'restored' ? ['Oui', 'Non'] :
    ['departure', 'arrival'].includes(step) && inspectionOptions[k]
  if (options) return '<label>' + labels[k] + '<select required name="' + k +
    '"><option value="">Choisir…</option>' + options.map(t => '<option>' + esc(t) + '</option>').join('') +
    '</select></label>'
  const opts = choices(k),
    decimal = ['price', 'cost', 'extra', 'late'].includes(k)
  const type = numeric.includes(k) ? 'number' : ['since', 'visit', 'obtained', 'expires'].includes(k) ? 'date' : [
    'time', 'actual', 'start', 'finish'
  ].includes(k) ? 'datetime-local' : k === 'email' ? 'email' : 'text'
  const attrs = 'name="' + k + '" ' + (optional.includes(k) ? '' : 'required')
  const validation = ['first','last'].includes(k) ? 'maxlength="20" pattern="\\p{L}{1,20}" title="1 à 20 lettres uniquement" ' :
    ['obtained','since'].includes(k) ? 'max="' + day() + '" ' : ''
  return '<label>' + labels[k] + (opts ? '<select ' + attrs + '>' + opts.map(([id, t]) =>
      '<option value="' + id + '" ' + (id === v ? 'selected' : '') + '>' + esc(t) + '</option>').join(
    '') + '</select>' :
    '<input ' + attrs + ' ' + validation + ' type="' + type + '" value="' + esc(v) + '" ' + (type === 'number' ? 'min="' + (
      k === 'price' ? 0.01 : k === 'seats' ? 1 : 0) + '" step="' + (decimal ? '0.01' : '1') + '" ' + (
      k === 'level' ? 'max="100"' : '') : '') + '>') + '</label>'
}

function form(title, keys, data, submit, action, step) {
  show(title, '<form><div class="grid">' + keys.split(' ').map(k => k === 'phone' ? phoneField(data) : field(k, data[k], step)).join('') +
    '</div><p id="hint"></p><div role="alert"></div><footer>' + btn('close', 'Annuler') +
    '<button class="primary">' + submit + '</button></footer></form>')
  const f = modal.querySelector('form')
  f.onsubmit = async e => {
    e.preventDefault()
    const v = Object.fromEntries([...new FormData(f)].map(([k, s]) => [k, numeric.includes(k) ? Number(
      s) : s.trim()]))
    if ('phoneRegion' in v) {
      const code = db.phoneCountries[v.phoneRegion]
      if (!code || !/^[0-9]+$/.test(v.nationalPhone) || String(code).length + v.nationalPhone.length > 15) {
        $('[role=alert]').textContent = 'Numéro international invalide : 15 chiffres maximum avec l’indicatif.'
        return
      }
      v.phone = '+' + code + v.nationalPhone
      delete v.nationalPhone
    }
    const error = Object.keys(v).some(k => v[k] === '' && !optional.includes(k)) ?
      'Remplissez les champs obligatoires.' : await action(v)
    if (error) $('[role=alert]').textContent = error
  }
  return f
}
let sending = false
async function commit(action, kind, id, data, showKind) {
  if (sending) return
  sending = true
  const submit = modal.querySelector('button.primary')
  if (submit) submit.disabled = true
  try {
    const result = await api('change', {
      version: db.version,
      action,
      kind,
      id,
      data
    })
    hydrate(result)
    modal.close()
    render()
    if (showKind) view(showKind, result.id)
    notify('Opération enregistrée')
  } catch (err) {
    if (err.result?.state) {
      hydrate(err.result)
      modal.close()
      render()
      notify(err.message)
    } else if (modal.open) {
      let message = modal.querySelector('[role=alert]')
      if (!message) {
        message = document.createElement('p')
        message.setAttribute('role', 'alert')
        modal.append(message)
      }
      message.textContent = err.message
    } else notify(err.message)
  } finally {
    sending = false
    if (submit) submit.disabled = false
  }
}

function edit(k, id, preset = {}) {
  const old = get(k, id)
  if (k === 'cars' && !db.models.length) return show('Modèle requis', btn('edit models',
    'Ajouter un modèle'))
  if (['contracts', 'maintenance'].includes(k) && !db.cars.length) return show('Véhicule requis', btn(
    'edit cars', 'Ajouter un véhicule'))
  if (k === 'contracts' && !db.clients.length) return show('Client requis', btn('edit clients',
    'Ajouter un client'))
  const data = old || {
    start: from || now(),
    finish: until || day(2, 12),
    price: k === 'contracts' ? model(db.cars[0]).price : '',
    limit: 500,
    extra: 2,
    late: 150,
    seats: 5,
    ...preset
  }
  if (!old && k === 'contracts' && preset.car != null) data.price = model(get('cars', preset.car)).price
  const f = form(old ? 'Modifier la fiche' : titles[k], fields[k], data, 'Enregistrer', v => {
    for (let prop of ['license', 'plate'])
      if (v[prop] && db[k].some(x => x !== old && x[prop].toUpperCase() === v[prop].toUpperCase()))
        return labels[prop] + ' déjà utilisé.'
    if (k === 'clients') {
      if (db.clients.some(x => x !== old && x.documentType === v.documentType &&
          x.documentNumber.trim().toUpperCase() === v.documentNumber.toUpperCase()))
        return 'Cette pièce d’identité est déjà associée à un autre client.'
      if (!validClientName(v.first) || !validClientName(v.last)) return 'Nom et prénom : 1 à 20 lettres uniquement.'
      const reason = permitDatesError(v)
      if (reason) return reason
      if (old) for (const x of db.contracts.filter(x => x.client === old.id && active(x))) {
        const error = permitError(v, x.start, x.finish)
        if (error) return 'Contrat engagé : ' + error
      }
    }
    if (k === 'cars' && old) {
      if (v.km < old.km) return 'Le kilométrage ne peut pas diminuer.'
      if ((v.admin !== 'Actif' || v.mid !== old.mid) && [...db.contracts, ...db.maintenance].some(x =>
          active(x) && x.car === old.id)) return 'Ce véhicule a des opérations en cours ou planifiées.'
    }
    if (v.start) {
      const reason = periodError(v.start, v.finish) ||
        vehicleIssue(v.car, v.start, v.finish, old, k === 'contracts')
      if (reason) return reason
      if (k === 'contracts') {
        const reason = permitError(get('clients', v.client), v.start, v.finish)
        if (reason) return reason
      }
    }
    return commit('edit', k, old?.id, v, k)
  })
  if (k === 'clients') {
    const {phoneRegion,nationalPhone,obtained,expires,documentType,documentNumber} = f.elements
    const numberLabels = {
      CIN_CNIE: 'Numéro de CIN / CNIE',
      PASSEPORT: 'Numéro de passeport',
      CARTE_INTERNATIONALE: 'Numéro de carte d’identité'
    }
    function updateClient() {
      documentNumber.disabled = !documentType.value
      documentNumber.placeholder = documentType.value ? 'Numéro tel qu’il figure sur la pièce' : 'Choisissez d’abord le type'
      $('#document-label').textContent = numberLabels[documentType.value] || labels.documentNumber
      documentNumber.setCustomValidity(documentNumber.value && !documentNumber.value.trim()
        ? 'Renseignez le numéro de la pièce.' : '')
      expires.min = obtained.value ? shiftAvailabilityMinute(obtained.value + 'T00:00', 1440).slice(0,10) : ''
      const prefix = db.phoneCountries[phoneRegion.value]
      nationalPhone.maxLength = 15 - String(prefix).length
      nationalPhone.setCustomValidity(nationalPhone.value.length > nationalPhone.maxLength ? '15 chiffres maximum avec indicatif.' : '')
      const issue = obtained.value ? permitAgeError(obtained.value) : ''
      const dateIssue = expires.value && obtained.value && permitDatesError({
        obtained: obtained.value, expires: expires.value
      })
      obtained.setCustomValidity(issue)
      expires.setCustomValidity(dateIssue && !issue ? dateIssue : '')
      f.querySelector('button.primary').disabled = !!(issue || dateIssue)
      $('#hint').textContent = issue || dateIssue || (old?.needsCorrection ?
        'Vérifiez vos coordonnées et les dates du permis.' : '2 ans de permis requis dès l’inscription.')
    }
    f.oninput = updateClient
    updateClient()
  }
  if (k === 'cars' && !old) f.elements.visit.min = day()
  if (k === 'cars' && old) {
    const locked = runningFor(old.id)
    f.elements.km.readOnly = locked
    f.elements.oil.readOnly = true
    f.elements.visit.readOnly = true
    f.querySelector('#hint').textContent =
      (locked ? 'Compteur verrouillé pendant l’opération. ' : '') +
      'Les échéances sont mises à jour à la clôture de la vidange ou de la visite technique.'
  }
  if (!['contracts', 'maintenance'].includes(k)) return
  const {
    start,
    finish,
    car,
    price
  } = f.elements
  const preferred = old?.car ?? preset.car
  if (preferred != null) car.value = String(preferred)
  let previousCar = car.value
  let firstUpdate = true

  function update(e) {
    const current = now()
    const rental = k === 'contracts'
    boundPeriod(start, finish, current, true)
    const dateIssue = periodError(start.value, finish.value, current)
    for (let opt of car.options) {
      // Ne pas remplacer silencieusement le véhicule choisi dans le planning.
      // Les véhicules restent sélectionnables pour permettre d'ajuster les dates.
      opt.dataset.baseLabel ??= opt.textContent
      const issue = dateIssue ? '' : vehicleIssue(opt.value, start.value, finish.value, old, rental, current)
      opt.textContent = opt.dataset.baseLabel + (issue ? ' · Indisponible' : '')
    }
    if (firstUpdate && preferred == null && !dateIssue) {
      const free = [...car.options].find(opt => !vehicleIssue(opt.value, start.value, finish.value, old, rental, current))
      if (free) car.value = free.value
    }
    firstUpdate = false
    if (price && car.value && previousCar !== car.value) price.value = model(get('cars', car.value)).price
    previousCar = car.value
    const carIssue = dateIssue ? '' : vehicleIssue(car.value, start.value, finish.value, old, rental, current)
    const permitIssue = rental && !dateIssue ? permitError(get('clients', f.elements.client.value), start.value, finish.value) : ''
    const issue = dateIssue || carIssue || permitIssue
    $('#hint').textContent = issue || (price ? days(start.value, finish.value) + ' jour(s) · ' +
      money(days(start.value, finish.value) * price.value) + ' hors pénalités' : '')
    f.querySelector('button.primary').disabled = Boolean(issue)
  }
  f.oninput = update;
  f.onchange = update;
  update()
}

function details(keys, x) {
  return '<dl>' + keys.split(' ').map(k => {
    let v = x[k]
    if (k === 'documentType') v = db.documentTypes[v]
    if (k === 'mid') v = vehicle(x)
    if (k === 'car') v = vehicle(carOf(x)) + ' · ' + carOf(x).plate
    if (k === 'client') v = person(get('clients', x.client))
    return '<div><dt>' + labels[k] + '</dt><dd>' + esc(String(v ?? '—').replace(
      /^(\d{4})-(\d\d)-(\d\d)T/, '$3/$2/$1 · ')) + '</dd></div>'
  }).join('') + '</dl>'
}

function view(k, id) {
  const x = get(k === 'invoices' ? 'contracts' : k, id)
  if (k === 'invoices') {
    let b = bill(x)
    const line = (title, sum) => '<div class="charge">' + title + '<b>' + money(sum) + '</b></div>'
    show('Facture ' + esc(x.number), '<h3>Motora · Casablanca</h3>' + badge(payment(x)) + '<p>' + esc(x.billedClient) + '<br>' + esc(x.billedCar) +
      '<br>Contrat CT-' + id + ' · Émise le ' + stamp(x.issued) +
      (x.paidAt ? '<br>Réglée le ' + stamp(x.paidAt) : '') + '</p>' +
      line('Location · ' + b.duration + ' j × ' + money(x.price), b.baseCost) + line(
        'Retard · ' + b.delay + ' j × ' + money(x.late), b.delayCost) + line('Dépassement · ' + b.excess +
        ' km × ' + money(x.extra), b.extraCost) + line('<strong>Total</strong>', b.total) +
      '<footer>' + btn('view contracts ' + id, 'Contrat') + btn('print', 'Imprimer') + (!x.paid ? btn(
        'paid ' + id, 'Marquer payée', 'primary') : '') + '</footer>')
    return
  }
  let title = {
    cars: 'Fiche véhicule',
    models: 'Fiche modèle',
    clients: 'Fiche client',
    contracts: 'Contrat CT-' + id,
    maintenance: 'Intervention n° ' + id
  } [k]
  let body = (k === 'cars' ? '<div class="large">' + photo(x) + '</div>' + badge(state(x)) : x.status ?
    badge(x.status) : '') + details((x.created ? 'created ' : '') + fields[k], x)
  const conflictInfo = (db.conflicts || []).find(y => y.kind === k && y.id === id)
  if (k === 'clients' && x.needsCorrection) body += '<p role="alert">Fiche à régulariser : vérifiez nom, prénom, téléphone international et permis.</p>'
  if (conflictInfo) body += '<p role="alert">' + esc(conflictInfo.reason) + '</p>'
  let actions = ''
  if (k === 'clients' || k === 'cars') {
    const history = db.contracts.filter(t => id === t[k === 'cars' ? 'car' : 'client'])
    if (history.length) body += '<h3>Historique des contrats</h3>' + history.map(t => btn(
      'view contracts ' + t.id, 'CT-' + t.id + ' · ' + fmt(t.start) + ' → ' + fmt(t.finish) + ' ' +
      badge(t.status) + icon('right'), 'row')).join('')
  }
  if (!x.status || x.status.startsWith('Planif')) actions += btn('edit ' + k + ' ' + id, 'Modifier')
  if (!x.status) actions += btn('delete ' + k + ' ' + id, 'Supprimer', 'danger')
  if (k === 'cars' && x.repair) {
    body += '<p role="alert">Location bloquée jusqu’à la remise en bon état.</p>'
    const repair = db.maintenance.find(m => m.car === id && m.type === 'Réparation' && active(m))
    if (repair) actions += btn('view maintenance ' + repair.id, 'Voir la réparation', 'primary')
    else if (x.admin === 'Actif') actions += btn('service ' + id + ' Réparation', 'Planifier la réparation', 'primary')
  } else if (k === 'cars' && x.admin === 'Actif') actions += btn('book ' + id, 'Créer un contrat', 'primary')
  if (k === 'clients') actions += btn('rent ' + id, 'Créer un contrat', 'primary')
  if (k === 'contracts') {
    actions += btn('print', 'Imprimer')
    for (let key of ['departure', 'arrival'])
      if (x[key]) body += '<h3>État des lieux · ' + (key === 'departure' ? 'Départ' : 'Retour') + '</h3>' +
        details(fields[key], x[key])
    if (x.number) actions += btn('view invoices ' + id, 'Voir la facture', 'primary')
  }
  if (x.actualStart) body += details('actualStart', x)
  if (x.actual) body += details(fields.done, x)
  if (x.status?.startsWith('Planif')) {
    actions += btn('cancel ' + k + ' ' + id, 'Annuler')
    if (!expiredPlan(x)) actions += btn('start ' + k + ' ' + id,
      k === 'contracts' ? 'État de départ' : 'Démarrer', 'primary')
    else if (!conflictInfo) body += '<p role="alert">Période expirée. Replanifiez ou annulez.</p>'
  }
  if (x.status === 'En cours') actions += btn('finish ' + k + ' ' + id, k === 'contracts' ?
    'État de retour' : 'Terminer', 'primary')
  show(title, body + '<footer>' + actions + '</footer>')
}

function processStep(k, id, start) {
  const x = get(k, id),
    c = carOf(x)
  if (start && expiredPlan(x)) return show('Période expirée', 'Replanifiez ou annulez cette opération.')
  if (start && runningFor(x.car))
    return show('Véhicule occupé', 'Terminez d’abord l’opération en cours.')
  if (start && k === 'contracts' && (db.conflicts || []).some(y => y.kind === k && y.id === id))
    return show('Contrat à régulariser', esc((db.conflicts || []).find(y => y.kind === k && y.id === id).reason));
  if (start && k === 'maintenance') {
    if (x.start > now() || x.finish <= now()) return show('Hors période',
      'Modifiez les dates de l’intervention avant de démarrer.')
    return commit('start', k, id, {}, k)
  }
  const step = k === 'maintenance' ? 'done' : start ? 'departure' : 'arrival'
  const more = step === 'done' ? (x.type.toLowerCase() === 'vidange' ? ' oil' : x.type.toLowerCase() ===
    'visite technique' ? ' visit' : x.type === 'Réparation' && c.repair ? ' restored' : '') : ''
  const inspectionForm = form({
    departure: 'État des lieux de départ',
    arrival: 'État des lieux de retour',
    done: 'Fin de maintenance'
  } [step], fields[step] + more, {
    time: now(),
    actual: now(),
    km: c.km,
    level: 100,
    oil: c.km + 10000,
    visit: day(365)
  }, step === 'arrival' ? 'Clôturer et facturer' : 'Valider', v => {
    if (step !== 'done' && Object.keys(inspectionOptions).some(key => !inspectionOptions[key].includes(v[key])))
      return 'Sélectionnez les deux états du véhicule.'
    if (v.km < c.km) return 'Minimum requis · ' + num(c.km) + ' km'
    if ((v.time || v.actual) > now()) return 'La date réelle ne peut pas être dans le futur.'
    if (step === 'done') {
      if (v.actual < (x.actualStart || x.start)) return 'Fin antérieure au début.'
      if (v.oil != null && v.oil <= v.km) return 'Vérifiez le seuil de vidange.'
      if (more && !v.visit && more === ' visit') return 'Indiquez la prochaine visite.'
    } else if (start && (v.time < x.start || v.time >= x.finish)) return 'Le départ doit se situer dans la période prévue.'
    else if (!start && v.time < x.departure.time) return 'Retour antérieur au départ.'
    return commit(start ? 'start' : 'finish', k, id, v, step === 'arrival' ? 'invoices' : k)
  }, step)
  const actual = inspectionForm.elements.time || inspectionForm.elements.actual
  function syncActual() {
    const current = now()
    actual.max = current
    if (step === 'departure') {
      const today = current.slice(0,10) + 'T00:00'
      actual.min = x.start > today ? x.start : today
      if (x.finish <= current) actual.max = shiftAvailabilityMinute(x.finish, -1)
    } else {
      actual.min = step === 'arrival' ? x.departure.time : (x.actualStart || x.start)
    }
    if (inspectionForm.elements.visit) inspectionForm.elements.visit.min = day(1)
  }
  syncActual()
  actual.onfocus = syncActual
  if (step === 'departure' || step === 'arrival') {
    const hint = inspectionForm.querySelector('#hint')
    inspectionForm.onchange = () => {
      const values = ['inside', 'outside'].map(key => inspectionForm.elements[key].value)
      const damage = values.some(t => t && t !== 'Bon état')
      if (step === 'departure') {
        hint.textContent = damage
          ? 'Dommage déjà présent : précisez-le dans les observations et vérifiez le véhicule avant la remise des clés.'
          : 'Vérifiez l’intérieur et l’extérieur avant la remise des clés.'
      } else {
        hint.textContent = damage
          ? 'Véhicule immobilisé après facturation. Planifiez une réparation depuis les alertes.'
          : 'Vérifiez l’intérieur et l’extérieur avant de clôturer.'
      }
    }
    inspectionForm.onchange()
  }
}
document.addEventListener('click', async e => {
  const a = e.target.closest('[data-do]')?.dataset.do
  if (!a || sending) return
  const [cmd, k, id] = a.split(' ')

  switch (cmd) {
    case 'refresh':
      await refresh();
      break
    case 'logout':
      try {
        await api('logout', {});
        location.replace('/')
      } catch (err) {
        notify(err.message)
      }
      break
    case 'close':
      modal.close();
      break
    case 'menu':
      document.body.classList.toggle('open');
      break
    case 'go':
      go(k);
      if (id) {
        filter = id.replace('_', ' ');
        render()
      }
      break
    case 'week':
      offset = +k ? offset + Number(k) : -2;
      render();
      break
    case 'search':
      from = until = '';
      show('Recherche globale',
        '<input id="global" placeholder="Véhicule, client, contrat..." autofocus><div id="hits"></div>'
        );
      search();
      break
    case 'view':
      view(k, +id);
      break
    case 'edit':
      edit(k, id);
      break
    case 'rent':
      edit('contracts', undefined, {
        client: +k
      });
      break
    case 'book': {
      // Sécurité supplémentaire si la page est restée ouverte après minuit.
      const preset = id ? planningPreset(+k, id) : {}
      if (preset === null) {
        notify('Impossible de réserver une date antérieure à aujourd’hui.')
        render()
        break
      }
      edit('contracts', undefined, {
        car: +k,
        ...preset
      });
      break
    }
    case 'service':
      edit('maintenance', undefined, {
        car: +k,
        type: id === 'Visite' ? 'Visite technique' : id
      });
      break
    case 'start':
    case 'finish':
      processStep(k, +id, cmd === 'start');
      break
    case 'cancel':
      if (confirm('Annuler cette opération ?')) await commit('cancel', k, +id);
      break
    case 'delete':
      if (confirm('Supprimer cette fiche ?')) await commit('delete', k, +id);
      break
    case 'paid':
      await commit('paid', 'contracts', +k, {}, 'invoices');
      break
    case 'print':
      window.print();
      break
  }
})
refresh()
