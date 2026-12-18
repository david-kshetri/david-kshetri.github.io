/* Purple marker: shows which section of the page you are reading. */
export function initNavCurrent() {
  const nav = document.querySelector('.masthead__nav')
  if (!nav) return

  const links = Array.from(nav.querySelectorAll('a[href^="#"]'))
  if (!links.length) return

  const pairs = links
    .map((link) => {
      const id = decodeURIComponent(link.getAttribute('href').slice(1))
      const section = id ? document.getElementById(id) : null
      return section ? { link, section } : null
    })
    .filter(Boolean)

  if (!pairs.length) return

  const setCurrent = (active) => {
    links.forEach((link) => {
      const on = link === active
      link.classList.toggle('is-current', on)
      if (on) link.setAttribute('aria-current', 'true')
      else link.removeAttribute('aria-current')
    })
  }

  const pick = () => {
    const line = window.innerHeight * 0.35
    let best = null
    let bestTop = -Infinity

    pairs.forEach(({ link, section }) => {
      const top = section.getBoundingClientRect().top
      if (top <= line && top > bestTop) {
        bestTop = top
        best = link
      }
    })

    setCurrent(best)
  }

  let frame = 0
  const onScroll = () => {
    if (frame) return
    frame = window.requestAnimationFrame(() => {
      frame = 0
      pick()
    })
  }

  window.addEventListener('scroll', onScroll, { passive: true })
  window.addEventListener('resize', onScroll)

  links.forEach((link) => {
    link.addEventListener('click', () => setCurrent(link))
  })

  pick()
}
