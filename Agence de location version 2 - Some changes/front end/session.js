if (location.protocol === 'file:') location.replace('http://127.0.0.1:5050/')
const html = document.documentElement

function theme(value) {
  html.dataset.theme = value
  try {
    localStorage.setItem('motora.theme', value)
  } catch {}
  document.querySelectorAll('[data-theme-choice]').forEach(b => b.setAttribute('aria-pressed', String(b
    .dataset.themeChoice === value)))
}
let initial = matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
try {
  initial = localStorage.getItem('motora.theme') || initial
} catch {}
theme(initial)
const sun =
  '<svg viewBox="0 0 24 24"><path d="M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0M12 1v2m0 18v2M1 12h2m18 0h2M4 4l1.5 1.5M18.5 18.5 20 20M4 20l1.5-1.5m13-13L20 4"/></svg>'
const moon = '<svg viewBox="0 0 24 24"><path d="M21 14A10 10 0 0 1 10 3a9.5 9.5 0 1 0 11 11Z"/></svg>'

function switcher() {
  return '<div class="switcher" role="group" aria-label="Apparence">' + ['light', 'dark'].map((key, i) =>
    '<button type="button" data-theme-choice="' + key + '" aria-pressed="' + (html.dataset.theme ===
    key) + '" title="Mode ' + (i ? 'sombre' : 'clair') + '" aria-label="Mode ' + (i ? 'sombre' :
    'clair') + '">' + (i ? moon : sun) + '</button>').join('') + '</div>'
}
document.addEventListener('click', e => {
  const mode = e.target.closest('[data-theme-choice]')
  if (mode) theme(mode.dataset.themeChoice)
})
window.addEventListener('pageshow', e => {
  if (e.persisted) location.reload()
})
const logoutChannel = 'BroadcastChannel' in window ? new BroadcastChannel('motora.logout') : null
if (logoutChannel) logoutChannel.onmessage = () => location.replace('/')
let expiry
async function api(path, body) {
  let res
  try {
    res = await fetch('/api/' + path, body ? {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Motora': '1'
      },
      body: JSON.stringify(body)
    } : {
      cache: 'no-store'
    })
  } catch {
    throw Error('Serveur inaccessible. Lancez Motora puis réessayez.')
  }
  if (res.status === 401 && path !== 'login') {
    location.replace('/');
    throw Error('Session expirée.')
  }
  const result = await res.json().catch(() => ({
    error: 'Erreur du serveur. Actualisez la page.'
  }))
  if (!res.ok) throw Object.assign(Error(result.error), {
    result
  })
  if (path === 'logout') logoutChannel?.postMessage('logout')
  if (path === 'state' || path === 'change') {
    clearTimeout(expiry)
    expiry = setTimeout(() => location.replace('/'), 30 * 60 * 1000 + 1000)
  }
  return result
}
