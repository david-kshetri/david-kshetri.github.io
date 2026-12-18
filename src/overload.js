/* ------------------------------------------------------------------ */
/* PROTOCOL: NYAN OVERLOAD                                             */
/* An easter egg. It runs only when every basket holds a ball.         */
/* Vanilla canvas physics. No libraries.                               */
/* ------------------------------------------------------------------ */

import './overload.css'

const RAINBOW = ['#ff3b3b', '#ff9a1f', '#ffe14a', '#4bdc7a', '#3b82f6', '#a855f7']
const MAX_CATS = 64
const INVASION_CATS = 6
const CAT_W = 60
const CAT_H = 40
const TRAIL_POINTS = 14
const PARTICLES_PER_CAT = 36

const INVASION_MS = 2000
const CHAOS_MS = 4000
const FREEZE_PAUSE_MS = 500
const REVEAL_MS = 5400

const SPRITE = new Image()
SPRITE.decoding = 'async'
SPRITE.addEventListener(
  'error',
  () => {
    SPRITE.src = '/images/nyan.svg'
  },
  { once: true },
)
SPRITE.src = '/images/nyancat.png'

const rgba = (hex, alpha) => {
  const value = Number.parseInt(hex.slice(1), 16)
  return `rgba(${(value >> 16) & 255}, ${(value >> 8) & 255}, ${value & 255}, ${alpha})`
}

const random = (min, max) => min + Math.random() * (max - min)

/* ------------------------------------------------------------------ */
/* state manager: balls in baskets                                     */
/* ------------------------------------------------------------------ */

const filled = new Set()
let started = false

export function initOverload() {
  const total = document.querySelectorAll('[data-sling-basket]').length
  if (!total) return

  window.addEventListener('sling:landed', (event) => {
    const section = event.detail && event.detail.section
    if (!section || started || filled.has(section)) return

    filled.add(section)
    if (filled.size >= total) start()
  })
}

/* ------------------------------------------------------------------ */
/* the animation                                                       */
/* ------------------------------------------------------------------ */

function start() {
  started = true

  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  const panel = buildPanel()

  if (reduceMotion) {
    reveal(panel)
    return
  }

  const canvas = document.createElement('canvas')
  canvas.className = 'nyan-overload__canvas'
  canvas.setAttribute('aria-hidden', 'true')
  document.body.append(canvas)
  document.documentElement.style.overflow = 'hidden'
  document.body.style.overflow = 'hidden'

  const ctx = canvas.getContext('2d')
  if (!ctx) {
    reveal(panel)
    return
  }

  let width = 0
  let height = 0
  let dpr = 1

  const resize = () => {
    dpr = Math.min(window.devicePixelRatio || 1, 2)
    width = window.innerWidth
    height = window.innerHeight
    canvas.width = Math.round(width * dpr)
    canvas.height = Math.round(height * dpr)
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    // Keep the pixel art sharp when the cat grows.
    ctx.imageSmoothingEnabled = false
  }

  resize()
  window.addEventListener('resize', resize)

  const cats = []
  const particles = []

  const spawn = (x, y, angle, speed) => {
    if (cats.length >= MAX_CATS) return
    cats.push({
      x,
      y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      trail: [],
    })
  }

  // Phase 1: one cat leaves the top-left corner at 45 degrees.
  spawn(38, 38, Math.PI / 4 + random(-0.2, 0.2), random(900, 1200))

  const explode = () => {
    for (const cat of cats) {
      for (let i = 0; i < PARTICLES_PER_CAT; i += 1) {
        const angle = Math.random() * Math.PI * 2
        const speed = random(40, 560)
        const life = random(700, 1500)
        particles.push({
          x: cat.x,
          y: cat.y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          life,
          max: life,
          size: random(1.6, 4.4),
          color: RAINBOW[i % RAINBOW.length],
        })
      }
    }
    cats.length = 0
  }

  let frozen = false
  let detonated = false

  const step = (dt, elapsed) => {
    if (!frozen) {
      const nowFreeze = elapsed >= CHAOS_MS
      for (const cat of cats) {
        if (nowFreeze) break
        cat.x += cat.vx * dt
        cat.y += cat.vy * dt

        cat.trail.push({ x: cat.x, y: cat.y })
        if (cat.trail.length > TRAIL_POINTS) cat.trail.shift()

        let hit = false
        let side = false
        if (cat.x < 18) {
          cat.x = 18
          cat.vx = Math.abs(cat.vx)
          hit = true
          side = true
        } else if (cat.x > width - 18) {
          cat.x = width - 18
          cat.vx = -Math.abs(cat.vx)
          hit = true
          side = true
        }
        if (cat.y < 16) {
          cat.y = 16
          cat.vy = Math.abs(cat.vy)
          hit = true
        } else if (cat.y > height - 16) {
          cat.y = height - 16
          cat.vy = -Math.abs(cat.vy)
          hit = true
        }

        // Phase 1 duplicates slowly. Phase 2 fills the cap on every wall.
        const room = elapsed < INVASION_MS ? cats.length < INVASION_CATS : true
        if (hit && room && (side || elapsed >= INVASION_MS)) {
          const speed = Math.hypot(cat.vx, cat.vy)
          spawn(
            cat.x,
            cat.y,
            Math.atan2(cat.vy, cat.vx) + random(-1.1, 1.1),
            Math.min(speed * random(0.85, 1.15), 1500),
          )
        }
      }
      if (nowFreeze) frozen = true
    } else if (!detonated && elapsed >= CHAOS_MS + FREEZE_PAUSE_MS) {
      detonated = true
      explode()
    }

    for (let i = particles.length - 1; i >= 0; i -= 1) {
      const p = particles[i]
      p.life -= dt * 1000
      if (p.life <= 0) {
        particles.splice(i, 1)
        continue
      }
      p.x += p.vx * dt
      p.y += p.vy * dt
      p.vx *= 0.988
      p.vy *= 0.988
    }
  }

  const drawTrail = (cat) => {
    const points = cat.trail
    if (points.length < 2) return
    const head = points[points.length - 1]
    const tail = points[0]
    const speed = Math.hypot(cat.vx, cat.vy) || 1
    const nx = -cat.vy / speed
    const ny = cat.vx / speed

    for (let i = 0; i < RAINBOW.length; i += 1) {
      const offset = (i - (RAINBOW.length - 1) / 2) * 3.1
      const gradient = ctx.createLinearGradient(tail.x, tail.y, head.x, head.y)
      gradient.addColorStop(0, rgba(RAINBOW[i], 0))
      gradient.addColorStop(0.45, rgba(RAINBOW[i], 0.45))
      gradient.addColorStop(1, rgba(RAINBOW[i], 0.95))

      ctx.strokeStyle = gradient
      ctx.lineWidth = 3.2
      ctx.lineCap = 'butt'
      ctx.beginPath()
      for (let j = 0; j < points.length; j += 1) {
        const x = points[j].x + nx * offset
        const y = points[j].y + ny * offset
        if (j === 0) ctx.moveTo(x, y)
        else ctx.lineTo(x, y)
      }
      ctx.stroke()
    }
  }

  const draw = (elapsed) => {
    ctx.clearRect(0, 0, width, height)

    const wash = Math.min(elapsed / 600, 1) * 0.72
    ctx.fillStyle = `rgba(30, 11, 32, ${wash})`
    ctx.fillRect(0, 0, width, height)

    for (const cat of cats) {
      drawTrail(cat)
      if (SPRITE.complete && SPRITE.naturalWidth) {
        ctx.drawImage(SPRITE, cat.x - CAT_W / 2, cat.y - CAT_H / 2, CAT_W, CAT_H)
      } else {
        ctx.fillStyle = '#ffe14a'
        ctx.beginPath()
        ctx.arc(cat.x, cat.y, CAT_W / 3, 0, Math.PI * 2)
        ctx.fill()
      }
    }

    for (const p of particles) {
      const alpha = Math.max(p.life / p.max, 0)
      ctx.fillStyle = rgba(p.color, alpha)
      ctx.beginPath()
      ctx.arc(p.x, p.y, p.size * (0.4 + alpha * 0.6), 0, Math.PI * 2)
      ctx.fill()
    }
  }

  const begin = performance.now()
  let last = begin
  let revealed = false
  let frameId = 0

  const frame = (now) => {
    const elapsed = now - begin
    const dt = Math.min((now - last) / 1000, 0.035)
    last = now

    step(dt, elapsed)
    draw(elapsed)

    if (!revealed && elapsed >= REVEAL_MS) {
      revealed = true
      reveal(panel)
    }

    if (detonated && !particles.length && revealed) return
    frameId = window.requestAnimationFrame(frame)
  }

  window.addEventListener('pagehide', () => window.cancelAnimationFrame(frameId), {
    once: true,
  })

  frameId = window.requestAnimationFrame(frame)
}

/* ------------------------------------------------------------------ */
/* the reveal                                                          */
/* ------------------------------------------------------------------ */

function buildPanel() {
  const panel = document.createElement('div')
  panel.className = 'nyan-overload'
  panel.setAttribute('role', 'dialog')
  panel.setAttribute('aria-modal', 'true')
  panel.setAttribute('aria-labelledby', 'nyan-overload-title')
  panel.innerHTML = `
    <div class="nyan-overload__inner">
      <p class="nyan-overload__kicker">Protocol: Nyan Overload</p>
      <h2 class="nyan-overload__title" id="nyan-overload-title">MISSION ACCOMPLISHED</h2>
      <p class="nyan-overload__sub">Thank you for visiting, David Kshetri.</p>
      <button class="nyan-overload__button" type="button">Return to Reality</button>
    </div>
  `
  document.body.append(panel)

  const button = panel.querySelector('button')
  if (button) {
    button.addEventListener('click', () => window.location.reload())
  }
  return panel
}

function reveal(panel) {
  panel.classList.add('is-open')
  const button = panel.querySelector('button')
  if (button) button.focus({ preventScroll: true })
}
