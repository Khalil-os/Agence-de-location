const form = document.querySelector('#login'),
  remember = form.querySelector('#remember')
const user = form.elements.login,
  password = form.elements.password,
  reveal = form.querySelector('#reveal')
document.querySelector('#modes').innerHTML = switcher()
try {
  user.value = localStorage.getItem('motora.user') || '';
  remember.checked = !!user.value
} catch {}
reveal.onclick = () => {
  const visible = password.type === 'password'
  password.type = visible ? 'text' : 'password'
  reveal.setAttribute('aria-pressed', visible)
  reveal.setAttribute('aria-label', (visible ? 'Masquer' : 'Afficher') + ' le mot de passe')
}
form.onsubmit = async e => {
  e.preventDefault()
  const button = form.querySelector('.primary'),
    alert = form.querySelector('[role=alert]')
  alert.textContent = ''
  button.disabled = true
  try {
    await api('login', {
      login: user.value.trim(),
      password: password.value
    })
    try {
      if (remember.checked) localStorage.setItem('motora.user', user.value.trim())
      else localStorage.removeItem('motora.user')
    } catch {}
    location.replace('/agence')
  } catch (err) {
    alert.textContent = err.message;
    button.disabled = false
  }
}
