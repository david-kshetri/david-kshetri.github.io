/* ------------------------------------------------------------------ */
/* cyber security sweep                                                */
/* ------------------------------------------------------------------ */

const GRID_SIZE = 10
const ROUND_SECONDS = 10

const randomIp = () =>
  [0, 0, 0, 0].map(() => 1 + Math.floor(Math.random() * 254)).join('.')

export function initSweep() {
  const root = document.querySelector('[data-sweep]')
  if (!root) return

  const grid = root.querySelector('[data-sweep-grid]')
  const timeOut = root.querySelector('[data-sweep-time]')
  const status = root.querySelector('[data-sweep-status]')
  const restart = root.querySelector('[data-sweep-restart]')
  if (!grid || !timeOut || !status) return

  let malicious = ''
  let finished = true
  let ticker = 0
  let endsAt = 0

  const stopClock = () => {
    window.clearInterval(ticker)
    ticker = 0
  }

  const settle = (won) => {
    finished = true
    stopClock()

    for (const button of grid.querySelectorAll('.sweep__ip')) {
      button.disabled = true
      button.classList.remove('is-malicious')
      if (button.dataset.ip === malicious) button.classList.add('is-threat')
      else button.classList.add('is-dead')
    }

    status.textContent = won
      ? 'ACCESS GRANTED: THREAT NEUTRALIZED'
      : 'SYSTEM COMPROMISED'
    status.classList.toggle('is-win', won)
    status.classList.toggle('is-lose', !won)

    if (!won) timeOut.textContent = '0.0'
  }

  const tick = () => {
    const left = Math.max(0, (endsAt - performance.now()) / 1000)
    timeOut.textContent = left.toFixed(1)
    if (left <= 0) settle(false)
  }

  const begin = () => {
    stopClock()
    finished = false
    grid.replaceChildren()

    const addresses = new Set()
    while (addresses.size < GRID_SIZE) addresses.add(randomIp())
    const list = [...addresses]
    malicious = list[Math.floor(Math.random() * list.length)]

    const fragment = document.createDocumentFragment()

    for (const ip of list) {
      const item = document.createElement('li')
      const button = document.createElement('button')

      button.type = 'button'
      button.className = 'sweep__ip'
      button.dataset.ip = ip
      button.textContent = ip
      button.setAttribute('aria-label', `Scan ${ip}`)
      if (ip === malicious) button.classList.add('is-malicious')

      button.addEventListener('click', () => {
        if (finished) return
        settle(ip === malicious)
      })

      item.append(button)
      fragment.append(item)
    }

    grid.append(fragment)
    status.textContent = 'Locate the malicious IP.'
    status.classList.remove('is-win', 'is-lose')
    timeOut.textContent = ROUND_SECONDS.toFixed(1)
    endsAt = performance.now() + ROUND_SECONDS * 1000
    ticker = window.setInterval(tick, 90)
  }

  restart?.addEventListener('click', begin)

  if ('IntersectionObserver' in window) {
    const scout = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting && finished && !grid.children.length) begin()
      },
      { threshold: 0.3 }
    )
    scout.observe(root)
  } else {
    begin()
  }
}
