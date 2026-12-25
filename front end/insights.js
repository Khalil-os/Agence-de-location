// Encaissements selon la date de paiement réelle; facturation selon l'émission.
let period = 7
function finances() {
  const dates = Array.from({length: period}, (_, i) => day(i - period + 1))
  const items = invoices().filter(x => x.issued >= dates[0] && x.issued < day(1))
  const total = totalMoney(items)
  const settled = totalMoney(items.filter(x => x.paid))
  const series = dates.map(d => totalMoney(invoices().filter(x => x.paidAt?.startsWith(d))))
  const high = Math.max(1, ...series)
  const paid = series.reduce((a, b) => a + cents(b), 0) / 100
  const percent = total ? Math.round(100 * settled / total) : 0
  const bars = series.map((v, i) => {
    const text = fmt(dates[i]) + ' · ' + money(v)
    return '<div tabindex="0" aria-label="' + text + '" data-tip="' + text + '"><i style="height:' +
      Math.max(2, v / high * 100) + '%"></i><small>' + (period === 7 || i % 5 === 0 ? dates[i].slice(-
        2) : '') + '</small></div>'
  }).join('')
  const choices = [7, 14, 30].map(n => btn('period ' + n, n + ' j', n === period ? 'chosen' : '')).join('')
  return '<div class="lower insights"><article class="card"><div class="heading"><h2>Encaissements</h2><div class="period">' +
    choices + '</div></div>' +
    '<div class="amount">' + money(paid) + '<small>Du ' + fmt(dates[0]) + ' au ' + fmt(dates.at(-1)) +
    ' · par date de règlement</small></div><div class="chart">' + bars + '</div></article>' +
    '<article class="card"><div class="heading"><h2>Factures de la période</h2>' + btn('go invoices',
      'Factures ' + icon('arrow'), 'link') + '</div>' +
    '<div class="payments"><div class="donut" style="--paid:' + percent + '%"><strong>' + percent +
    ' %</strong></div><div><small>Montant facturé</small><b>' + money(total) +
    '</b><small>Reste à encaisser</small><b>' + money((cents(total) - cents(settled)) / 100) + '</b>' + btn('go invoices Non_payée',
      'Voir les impayés', 'link') + '</div></div></article></div>'
}

function rentalCounts(contracts) {
  const counts = new Map()
  for (const x of contracts) {
    if (x.status !== 'En cours' && x.status !== 'Clôturé') continue
    counts.set(x.car, (counts.get(x.car) || 0) + 1)
  }
  return counts
}

function orderCars(cars, order, counts) {
  if (!order) return
  const compare = new Intl.Collator('fr', {numeric: true, sensitivity: 'base'}).compare
  const byBrand = (a, b) => compare(model(a).brand, model(b).brand) ||
    compare(model(a).model, model(b).model)
  cars.sort((a, b) => {
    let difference = 0
    if (order === 'popular') difference = (counts.get(b.id) || 0) - (counts.get(a.id) || 0)
    if (order === 'price' || order === 'priceDesc')
      difference = (model(a).price - model(b).price) * (order === 'price' ? 1 : -1)
    return difference || byBrand(a, b) * (order === 'brandDesc' ? -1 : 1) || compare(a.plate, b.plate)
  })
}

function inventory(allowed = null) {
  const cars = db.cars.filter(c => {
    if (allowed && !allowed.has(c.id)) return false
    if (filter && filter !== state(c) && !(allowed && filter === 'Disponible')) return false
    const text = [vehicle(c), c.plate, c.color, model(c).category, model(c).fuel, model(c).gear].join(
      ' ')
    return text.toLowerCase().includes(query.trim().toLowerCase())
  })
  const counts = carSort === 'popular' ? rentalCounts(db.contracts) : null
  orderCars(cars, carSort, counts)
  $('#fleet-count').textContent = cars.length + (cars.length > 1 ? ' véhicules' : ' véhicule')
  return '<div class="inventory">' + (cars.map(c => {
    const m = model(c)
    const rentals = counts?.get(c.id) || 0
    return btn('view cars ' + c.id, '<div class="vehicle-head">' + badge(allowed ? 'Disponible sur la période' : state(c)) + '<small>' + esc(c
        .plate) + '</small></div>' +
      '<div class="studio">' + photo(c) + (counts ? '<span class="rental-count">' +
        rentals + (rentals > 1 ? ' locations' : ' location') + '</span>' : '') +
      '</div><h2>' + esc(vehicle(c)) + '</h2>' +
      '<small>' + esc([m.category, m.gear, m.fuel].join(' · ')) + '</small>' +
      '<div class="vehicle-foot"><span>' + num(c.km) + ' km</span><strong>' + money(m.price) +
      ' <em>/ j</em></strong></div>', 'card vehicle')
  }).join('') || empty) + '</div>'
}

// Déplace le libellé dans la partie visible d’une réservation au défilement.
function alignSchedule() {
  const scroll = $('.scroll')
  if (!scroll) return

  function align() {
    const first = scroll.querySelector('.days>div').getBoundingClientRect().right
    const bars = [...scroll.querySelectorAll('.event')]
    const sizes = bars.map(b => Math.max(0, first - b.getBoundingClientRect().left))
    bars.forEach((b, i) => b.style.textIndent = sizes[i] + 'px')
  }
  if (innerWidth < 761 && offset === -2) scroll.scrollLeft = 185
  scroll.addEventListener('scroll', align, {
    passive: true
  })
  align()
}
document.addEventListener('click', e => {
  const item = e.target.closest('[data-do^="period "]')
  if (item) {
    period = Number(item.dataset.do.split(' ')[1])
    $('.insights').outerHTML = finances()
  }
})
