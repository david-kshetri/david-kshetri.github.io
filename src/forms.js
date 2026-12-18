const OWNER_EMAIL = 'helloitsdavid12@gmail.com'

const postJson = async (url, body) => {
  const response = await fetch(url, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body),
  })

  const data = await response.json().catch(() => ({}))
  return { ok: response.ok, data }
}

const prettyDate = (value) => {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return ''
  return date.toLocaleDateString('en-GB', { month: 'short', year: 'numeric' })
}

const reviewCard = (review) => {
  const item = document.createElement('li')
  item.className = 'review-item'

  const head = document.createElement('p')
  head.className = 'review-item__head'

  const name = document.createElement('span')
  name.className = 'review-item__name'
  name.textContent = String(review.name || 'Anonymous')

  const date = document.createElement('span')
  date.className = 'review-item__date'
  date.textContent = prettyDate(review.created_at)

  head.append(name, date)

  const body = document.createElement('p')
  body.className = 'review-item__body'
  body.textContent = String(review.body || '')

  item.append(head, body)
  return item
}

const initReviews = () => {
  const form = document.querySelector('[data-review-form]')
  const list = document.querySelector('[data-review-list]')
  const count = document.querySelector('[data-review-count]')
  const status = form ? form.querySelector('[data-review-status]') : null
  if (!form || !list) return

  const send = form.querySelector('button[type="submit"]')

  const say = (message) => {
    if (status) status.textContent = message
  }

  const show = (reviews) => {
    list.replaceChildren(...reviews.map(reviewCard))

    if (!count) return
    if (!reviews.length) {
      count.textContent = 'No notes yet. You could be the first.'
      return
    }
    count.textContent = `${reviews.length} ${reviews.length === 1 ? 'note' : 'notes'} so far`
  }

  const load = async () => {
    try {
      const response = await fetch('/api/reviews', {
        headers: { accept: 'application/json' },
      })
      if (!response.ok) throw new Error('unavailable')
      const data = await response.json()
      show(Array.isArray(data.reviews) ? data.reviews : [])
    } catch {
      if (count) count.textContent = 'The guestbook could not load.'
    }
  }

  form.addEventListener('submit', async (event) => {
    event.preventDefault()

    const data = new FormData(form)
    const payload = {
      name: String(data.get('name') || ''),
      message: String(data.get('message') || ''),
      rating: Number(data.get('rating') || 5),
      company: String(data.get('company') || ''),
    }

    if (payload.message.trim().length > 220) {
      say('Please keep your note under 220 characters.')
      return
    }

    send?.setAttribute('disabled', 'disabled')
    say('Posting…')

    try {
      const result = await postJson('/api/reviews', payload)

      if (!result.ok) {
        if (result.status === 401) {
          say('Sign in first — the link above will take you there.')
          return
        }
        say(result.data.error || 'Could not post that. Try again.')
        return
      }

      form.reset()
      say('Note added to the guestbook.')
      await load()
    } catch {
      say('No connection — try again in a moment.')
    } finally {
      send?.removeAttribute('disabled')
    }
  })

  load()
}

const initContact = () => {
  const form = document.querySelector('[data-contact-form]')
  if (!form) return

  const status = form.querySelector('[data-contact-status]')
  const send = form.querySelector('button[type="submit"]')

  const say = (message) => {
    if (status) status.textContent = message
  }

  form.addEventListener('submit', async (event) => {
    event.preventDefault()

    const data = new FormData(form)
    const payload = {
      email: String(data.get('email') || ''),
      name: String(data.get('name') || ''),
      message: String(data.get('message') || ''),
      company: String(data.get('company') || ''),
    }

    send?.setAttribute('disabled', 'disabled')
    say('Sending…')

    try {
      const result = await postJson('/api/contact', payload)

      if (result.ok) {
        form.reset()
        say('Sent — thank you. I will write back.')
        return
      }

      // No mail provider configured yet: hand the message to the visitor's
      // own mail app rather than dropping it.
      if (result.data && result.data.fallback) {
        const body = `${payload.message}\n\n— ${payload.name || payload.email}`
        window.location.href = `mailto:${OWNER_EMAIL}?subject=${encodeURIComponent(
          'Hello from your site',
        )}&body=${encodeURIComponent(body)}`
        say('Opening your mail app…')
        return
      }

      say(result.data.error || 'Could not send that. Try again.')
    } catch {
      say('No connection — try again in a moment.')
    } finally {
      send?.removeAttribute('disabled')
    }
  })
}

export const initForms = () => {
  initReviews()
  initContact()
}
