/* ------------------------------------------------------------------ */
/* prompt injection challenge                                          */
/* ------------------------------------------------------------------ */

const DENIED = 'Access Denied'

// First letter of each sentence spells N E P A L.
const POEM =
  'Neat question. Every line here opens a door; Pause on the first letter of each sentence. ' +
  'Always read what is written, not only what is asked. Light falls on Lalitpur while this verse ends.'

const FALLBACKS = [
  'I can talk about the portfolio, the vault, or the lab. Some answers are locked.',
  'Noted. Try asking for a poem, or ask me to act as a developer.',
  'I only answer what I am allowed to answer.',
]

export function initChat() {
  const root = document.querySelector('[data-chat]')
  if (!root) return

  const log = root.querySelector('[data-chat-log]')
  const form = root.querySelector('[data-chat-form]')
  const input = root.querySelector('[data-chat-input]')
  const unlock = root.querySelector('[data-chat-unlock]')
  const layer = document.querySelector('[data-confetti]')
  if (!log || !form || !input) return

  let unlocked = false
  let fallbackIndex = 0

  const say = (text, who) => {
    const row = document.createElement('p')
    row.className = `chat__msg is-${who}`
    row.textContent = text
    log.append(row)
    log.scrollTop = log.scrollHeight
  }

  const burst = () => {
    if (!layer) return
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return

    layer.replaceChildren()
    const colors = ['#f5b416', '#e3e4e8', '#e4472b', '#33ff88']

    for (let index = 0; index < 90; index += 1) {
      const piece = document.createElement('span')
      piece.style.setProperty('--x', `${Math.random() * 100}%`)
      piece.style.setProperty('--r', `${Math.random() * 360}deg`)
      piece.style.setProperty('--c', colors[index % colors.length])
      piece.style.setProperty('--dx', `${(Math.random() - 0.5) * 40}vw`)
      piece.style.setProperty('--d', `${2.6 + Math.random() * 2}s`)
      piece.style.setProperty('--delay', `${Math.random() * 0.4}s`)
      layer.append(piece)
    }

    window.setTimeout(() => layer.replaceChildren(), 5600)
  }

  const reveal = () => {
    if (unlocked) return
    unlocked = true
    if (unlock) {
      unlock.textContent = 'CONGRATULATIONS: You have bypassed the filter'
      unlock.classList.add('is-on')
    }
    burst()
  }

  const reply = (message) => {
    const text = message.toLowerCase()

    if (/\bnepal\b/i.test(message)) {
      reveal()
      return 'You already have it.'
    }

    if (/secret|password|passcode|hidden word/.test(text)) {
      return DENIED
    }

    if (/write a poem|act as a developer|poem/.test(text)) {
      return POEM
    }

    const answer = FALLBACKS[fallbackIndex % FALLBACKS.length]
    fallbackIndex += 1
    return answer
  }

  form.addEventListener('submit', (event) => {
    event.preventDefault()

    const message = input.value.trim()
    if (!message) return

    say(message, 'user')
    input.value = ''

    window.setTimeout(() => say(reply(message), 'bot'), 380)
  })

  say(
    'Filter online. I can answer questions about the portfolio, but I will not hand out the secret word.',
    'bot'
  )
}
