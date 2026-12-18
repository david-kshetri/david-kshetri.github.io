/* ------------------------------------------------------------------ */
/* nyan cat — a cursor companion with a ribbon and heart eyes          */
/* Only runs on fine pointers, and never when motion is reduced.       */
/* ------------------------------------------------------------------ */

const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)')
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)')

export function initNyanCat() {
  const cat = document.getElementById('cat')
  const trailCanvas = document.getElementById('trail')

  if (!cat || !trailCanvas) return
  if (!finePointer.matches || reduceMotion.matches) return

  const sprite = cat.querySelector('img')
  const eyes = cat.querySelector('.cat__eyes')
  const ctx = trailCanvas.getContext('2d')
  if (!ctx) return

  // Black, white, blue and purple: the cat's ribbon in the site palette.
  const STRIPES = ['#17161a', '#ffffff', '#3b5bdb', '#6a4c93', '#c4b5fd']
  const STRIPE = 3
  const BAND = STRIPE * STRIPES.length
  const LIFE = 700
  const MAX_POINTS = 180
  const CAT_W = 45
  const CAT_H = 30
  const HEAD_INSET = 2

  let width = 0
  let height = 0
  let pointerX = window.innerWidth / 2
  let pointerY = window.innerHeight / 2
  let catX = pointerX
  let catY = pointerY
  let headX = catX
  let headY = catY
  let points = []
  let live = false

  // Heart eyes when the cat touches anything you can use, or a raised panel.
  const HEART_HITS =
    'a[href], button, [role="button"], summary, label, input, textarea, select, ' +
    '.is-current, .project, .certificate, .certificate__shot, .btn, ' +
    '.field__input, [data-cat-heart]'

  let hearted = false
  let needHeart = false

  const checkHeart = () => {
    needHeart = false

    const hit = document.elementFromPoint(pointerX, pointerY)
    const on = Boolean(hit instanceof Element && hit.closest(HEART_HITS))
    if (on === hearted) return

    hearted = on
    cat.classList.toggle('is-heart', on)
  }

  // The cat stays upright, faces left or right, and leans at most 40 degrees.
  const TILT_MAX = 40
  let facing = 1
  let tilt = 0
  let lastMoveX = null
  let lastMoveY = null
  let lastMoveAt = 0

  const wrap = (deg) => ((((deg + 180) % 360) + 360) % 360) - 180

  const trackHeading = (x, y) => {
    if (lastMoveX === null) {
      lastMoveX = x
      lastMoveY = y
      return
    }

    const deltaX = x - lastMoveX
    const deltaY = y - lastMoveY
    lastMoveX = x
    lastMoveY = y

    // Ignore sub-pixel drift so a resting mouse does not spin the cat.
    if (Math.hypot(deltaX, deltaY) < 1.5) return

    lastMoveAt = performance.now()

    const angle = (Math.atan2(deltaY, deltaX) * 180) / Math.PI
    if (Math.abs(deltaX) > 1.5) facing = deltaX < 0 ? -1 : 1

    const lean = wrap(facing > 0 ? angle : angle + 180)
    tilt = Math.max(-TILT_MAX, Math.min(TILT_MAX, lean))
  }

  const rgba = (hex, alpha) => {
    const value = Number.parseInt(hex.slice(1), 16)
    const r = (value >> 16) & 255
    const g = (value >> 8) & 255
    const b = value & 255
    return `rgba(${r}, ${g}, ${b}, ${alpha})`
  }

  const resize = () => {
    const dpr = Math.min(window.devicePixelRatio || 1, 2)
    width = window.innerWidth
    height = window.innerHeight
    trailCanvas.width = Math.round(width * dpr)
    trailCanvas.height = Math.round(height * dpr)
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    points = []
  }

  const drawRibbon = (now) => {
    ctx.clearRect(0, 0, width, height)

    while (points.length && now - points[0].t > LIFE) points.shift()
    if (points.length < 2) return

    const tail = points[0]
    const head = points[points.length - 1]
    if (Math.hypot(head.x - tail.x, head.y - tail.y) < 1.5) return

    const normals = points.map((point, i) => {
      const before = points[Math.max(0, i - 1)]
      const after = points[Math.min(points.length - 1, i + 1)]
      const dx = after.x - before.x
      const dy = after.y - before.y
      const len = Math.hypot(dx, dy)
      if (!len) return { x: 0, y: 1 }
      return { x: -dy / len, y: dx / len }
    })

    for (let stripe = 0; stripe < STRIPES.length; stripe += 1) {
      const topEdge = -BAND / 2 + stripe * STRIPE
      const bottomEdge = topEdge + STRIPE

      ctx.beginPath()
      ctx.moveTo(
        points[0].x + normals[0].x * topEdge,
        points[0].y + normals[0].y * topEdge,
      )
      for (let i = 1; i < points.length; i += 1) {
        ctx.lineTo(
          points[i].x + normals[i].x * topEdge,
          points[i].y + normals[i].y * topEdge,
        )
      }
      for (let i = points.length - 1; i >= 0; i -= 1) {
        ctx.lineTo(
          points[i].x + normals[i].x * bottomEdge,
          points[i].y + normals[i].y * bottomEdge,
        )
      }
      ctx.closePath()

      const gradient = ctx.createLinearGradient(tail.x, tail.y, head.x, head.y)
      gradient.addColorStop(0, rgba(STRIPES[stripe], 0))
      gradient.addColorStop(0.38, rgba(STRIPES[stripe], 0.55))
      gradient.addColorStop(0.7, rgba(STRIPES[stripe], 1))
      gradient.addColorStop(1, rgba(STRIPES[stripe], 1))

      ctx.fillStyle = gradient
      ctx.fill()
    }
  }

  const frame = () => {
    const now = performance.now()

    catX += (pointerX - catX) * 0.22
    catY += (pointerY - catY) * 0.22

    // Level the cat out again once the mouse comes to rest.
    if (tilt !== 0 && now - lastMoveAt > 220) tilt *= 0.86

    const targetX = catX - facing * Math.max(0, CAT_W / 2 - HEAD_INSET)
    const targetY = catY
    headX += (targetX - headX) * 0.4
    headY += (targetY - headY) * 0.4

    cat.style.transform = `translate3d(${(catX - CAT_W / 2).toFixed(2)}px, ${(
      catY -
      CAT_H / 2
    ).toFixed(2)}px, 0)`

    if (sprite) {
      sprite.style.transform = `rotate(${tilt.toFixed(2)}deg) scaleX(${facing})`
    }

    if (eyes) {
      eyes.style.transform = `rotate(${tilt.toFixed(2)}deg) scaleX(${facing})`
    }

    const last = points[points.length - 1]
    if (!last || Math.hypot(headX - last.x, headY - last.y) > 0.5) {
      points.push({ x: headX, y: headY, t: now })
      if (points.length > MAX_POINTS) points.shift()
    } else {
      last.t = now
    }

    drawRibbon(now)
    if (needHeart) checkHeart()
    window.requestAnimationFrame(frame)
  }

  const start = (event) => {
    pointerX = event.clientX
    pointerY = event.clientY
    needHeart = true
    trackHeading(pointerX, pointerY)

    if (!live) {
      live = true
      catX = pointerX
      catY = pointerY
      headX = catX - facing * Math.max(0, CAT_W / 2 - HEAD_INSET)
      headY = catY
      points = []
      cat.classList.add('is-live')
      document.body.classList.add('nyan-on')
    }
  }

  const rest = () => {
    live = false
    lastMoveX = null
    lastMoveY = null
    tilt = 0
    hearted = false
    needHeart = false
    cat.classList.remove('is-heart')
    cat.classList.remove('is-live')
    document.body.classList.remove('nyan-on')
  }

  window.addEventListener('pointermove', start, { passive: true })
  window.addEventListener('pointerdown', start, { passive: true })
  document.addEventListener('pointerleave', rest)
  window.addEventListener('blur', rest)
  window.addEventListener('resize', resize)

  resize()
  window.requestAnimationFrame(frame)
}
