/* ------------------------------------------------------------------ */
/* accounts — client side                                              */
/* ------------------------------------------------------------------ */

const postJson = async (url, body) => {
  const response = await fetch(url, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body),
  })
  const data = await response.json().catch(() => ({}))
  return { ok: response.ok, status: response.status, data }
}

export const fetchUser = async () => {
  try {
    const response = await fetch('/api/auth/me', {
      headers: { accept: 'application/json' },
    })
    if (!response.ok) return null
    const data = await response.json()
    return data.user || null
  } catch {
    return null
  }
}

const signOut = async () => {
  try {
    await postJson('/api/auth/logout', {})
  } catch {
    /* the cookie is cleared server-side when it can be */
  }
  window.location.href = 'index.html#signal-wall'
}

/* keeps the guestbook and the sign-in controls in step */
export async function initAccountState() {
  const bar = document.querySelector('[data-review-account]')
  const form = document.querySelector('[data-review-form]')
  const links = [...document.querySelectorAll('[data-auth-link]')]
  const outs = [...document.querySelectorAll('[data-sign-out]')]
  const text = document.querySelector('[data-review-account-text]')

  if (!bar && !form) return null

  const user = await fetchUser()

  if (user) {
    if (text) text.textContent = `Signed in as ${user.email}`
    for (const link of links) link.hidden = true
    for (const out of outs) out.hidden = false
    if (form) form.hidden = false

    const name = form && form.querySelector('input[name="name"]')
    if (name && !name.value) name.value = String(user.email).split('@')[0].slice(0, 40)
  } else {
    if (text) text.textContent = 'Sign in with your email to leave a note.'
    for (const link of links) link.hidden = false
    for (const out of outs) out.hidden = true
    if (form) form.hidden = true
  }

  for (const out of outs) out.addEventListener('click', signOut)

  return user
}

/* the standalone /login page */
export async function initAuthPage() {
  const root = document.querySelector('[data-auth]')
  if (!root) return

  const form = root.querySelector('[data-auth-form]')
  const status = root.querySelector('[data-auth-status]')
  const submit = root.querySelector('[data-auth-submit]')
  const hint = root.querySelector('[data-auth-hint]')
  const tabs = [...root.querySelectorAll('[data-auth-tab]')]
  const signed = root.querySelector('[data-auth-signed]')

  let mode =
    new URLSearchParams(window.location.search).get('mode') === 'signup' ? 'signup' : 'login'

  const paint = () => {
    for (const tab of tabs) {
      const on = tab.dataset.authTab === mode
      tab.classList.toggle('is-on', on)
      tab.setAttribute('aria-selected', String(on))
    }

    if (submit) submit.textContent = mode === 'signup' ? 'Create account' : 'Sign in'
    if (hint) {
      hint.textContent =
        mode === 'signup'
          ? 'At least 8 characters. Only a hash of it is stored.'
          : 'Welcome back.'
    }

    const password = form && form.querySelector('input[name="password"]')
    password?.setAttribute(
      'autocomplete',
      mode === 'signup' ? 'new-password' : 'current-password',
    )
    if (status) status.textContent = ''
  }

  for (const tab of tabs) {
    tab.addEventListener('click', () => {
      mode = tab.dataset.authTab
      paint()
    })
  }

  form?.addEventListener('submit', async (event) => {
    event.preventDefault()

    const data = new FormData(form)
    const email = String(data.get('email') || '').trim()
    const password = String(data.get('password') || '')

    submit?.setAttribute('disabled', 'disabled')
    if (status) status.textContent = mode === 'signup' ? 'Creating your account…' : 'Signing in…'

    try {
      const result = await postJson(`/api/auth/${mode}`, { email, password })

      if (!result.ok) {
        if (status) status.textContent = result.data.error || 'That did not work. Try again.'
        submit?.removeAttribute('disabled')
        return
      }

      if (status) status.textContent = 'Signed in. Taking you back…'
      window.setTimeout(() => {
        window.location.href = 'index.html#signal-wall'
      }, 600)
    } catch {
      if (status) status.textContent = 'No connection — try again in a moment.'
      submit?.removeAttribute('disabled')
    }
  })

  paint()

  const user = await fetchUser()
  if (user && signed) {
    signed.hidden = false
    signed.textContent = `Already signed in as ${user.email}.`
  }
}
