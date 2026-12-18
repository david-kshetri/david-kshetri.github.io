/* ------------------------------------------------------------------ */
/* slingshot navigation                                                */
/* Pick a ball, pull the band back, let go. The ball lands in that      */
/* section's basket and the page follows it.                           */
/* ------------------------------------------------------------------ */

import './sling.css'

const REST = { x: 150, y: 64 }
const PULL_MAX = 84
const FLY_MS = 240

export function initSlingshot() {
  const root = document.querySelector('[data-sling]')
  if (!root) return

  const art = root.querySelector('[data-sling-art]')
  const band = root.querySelector('[data-sling-band]')
  const ball = root.querySelector('[data-sling-ball]')
  const status = root.querySelector('[data-sling-status]')
  const buttons = Array.from(root.querySelectorAll('[data-sling-target]'))
  if (!art || !band || !ball || !buttons.length) return

  const reduceMotion = () =>
    window.matchMedia('(prefers-reduced-motion: reduce)').matches

  let selected = 0
  let pull = { ...REST }
  let dragging = false
  let flying = false

  const label = (button) => button.textContent.trim()
  const color = (button) => button.dataset.color || '#6a4c93'
  const sectionId = (button) => button.dataset.slingTarget.replace('#', '')

  const setPouch = (point) => {
    pull = point
    ball.setAttribute('cx', point.x.toFixed(1))
    ball.setAttribute('cy', point.y.toFixed(1))
    band.setAttribute(
      'd',
      `M96 64 L${point.x.toFixed(1)} ${point.y.toFixed(1)} L204 64`,
    )
  }

  const say = (text) => {
    if (status) status.textContent = text
  }

  const travel = (button) => {
    const target = document.querySelector(button.dataset.slingTarget)
    if (!target) return
    target.scrollIntoView({
      behavior: reduceMotion() ? 'auto' : 'smooth',
      block: 'start',
    })
  }

  const land = (button) => {
    const basket = document.querySelector(
      `[data-sling-basket="${sectionId(button)}"]`,
    )
    if (!basket) return
    const basketBall = basket.querySelector('.sling-basket__ball')
    if (basketBall) basketBall.setAttribute('fill', color(button))
    basket.classList.remove('is-landed')
    void basket.offsetWidth
    basket.classList.add('is-landed')

    const back = basket.closest('.section__head')?.querySelector('[data-sling-back]')
    if (back) back.hidden = false

    window.dispatchEvent(
      new CustomEvent('sling:landed', { detail: { section: sectionId(button) } }),
    )
  }

  const select = (index) => {
    selected = index
    buttons.forEach((button, i) => {
      button.classList.toggle('is-chosen', i === index)
      button.setAttribute('aria-pressed', i === index ? 'true' : 'false')
    })
    ball.setAttribute('fill', color(buttons[index]))
    setPouch({ ...REST })
    ball.setAttribute('opacity', '1')
    say(`${label(buttons[index])} selected. Pull the band back, then let go.`)
  }

  const fly = () => {
    const button = buttons[selected]
    flying = true
    say(`Flying to ${label(button)}…`)

    const start = { x: pull.x, y: pull.y }
    const end = { x: 330, y: 22 }
    const duration = reduceMotion() ? 1 : FLY_MS
    const begin = performance.now()

    setPouch({ ...REST })

    const frame = (now) => {
      const t = Math.min((now - begin) / duration, 1)
      const x = start.x + (end.x - start.x) * t
      const y =
        start.y + (end.y - start.y) * t - Math.sin(Math.PI * t) * 40
      ball.setAttribute('cx', x.toFixed(1))
      ball.setAttribute('cy', y.toFixed(1))

      if (t < 1) {
        requestAnimationFrame(frame)
        return
      }

      ball.setAttribute('opacity', '0')
      travel(button)
      window.setTimeout(
        () => {
          land(button)
          flying = false
          select(selected)
          say(`${label(button)} basket.`)
        },
        reduceMotion() ? 0 : 320,
      )
    }

    requestAnimationFrame(frame)
  }

  const toLocal = (event) => {
    const rect = art.getBoundingClientRect()
    const scale = 300 / rect.width
    return {
      x: (event.clientX - rect.left) * scale,
      y: (event.clientY - rect.top) * scale,
    }
  }

  const movePull = (point) => {
    let dx = point.x - REST.x
    let dy = point.y - REST.y
    const distance = Math.hypot(dx, dy)
    if (distance > PULL_MAX) {
      dx = (dx / distance) * PULL_MAX
      dy = (dy / distance) * PULL_MAX
    }
    if (dy < -6) dy = -6
    setPouch({ x: REST.x + dx, y: REST.y + dy })
  }

  art.addEventListener('pointerdown', (event) => {
    if (flying) return
    const point = toLocal(event)
    if (Math.hypot(point.x - REST.x, point.y - REST.y) > 120) return
    dragging = true
    art.setPointerCapture(event.pointerId)
    movePull(point)
    event.preventDefault()
  })

  art.addEventListener('pointermove', (event) => {
    if (!dragging) return
    movePull(toLocal(event))
    event.preventDefault()
  })

  art.addEventListener('pointerup', () => {
    if (!dragging) return
    dragging = false
    const dx = REST.x - pull.x
    const dy = REST.y - pull.y
    if (Math.hypot(dx, dy) < 16) {
      setPouch({ ...REST })
      return
    }
    fly()
  })

  art.addEventListener('pointercancel', () => {
    dragging = false
    setPouch({ ...REST })
  })

  buttons.forEach((button, index) => {
    button.addEventListener('click', () => {
      if (flying) return
      select(index)
    })
  })

  document.querySelectorAll('[data-sling-back]').forEach((back) => {
    back.addEventListener('click', () => {
      const sling = document.getElementById('sling')
      if (!sling) return
      sling.scrollIntoView({
        behavior: reduceMotion() ? 'auto' : 'smooth',
        block: 'start',
      })
      say(`${label(buttons[selected])} is ready again. Pull the band back.`)
    })
  })

  select(0)
}
