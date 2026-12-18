/* ------------------------------------------------------------------ */
/* developer typing test                                               */
/* ------------------------------------------------------------------ */

const SNIPPETS = [
  'print("hello, Nepal")',
  'for (int i = 0; i < 3; i++) cout << i;',
  'const sum = (a, b) => a + b;',
  'git commit -m "ship it"',
  'SELECT name FROM users WHERE active = 1;',
]

const RANKS = [
  [62, 'Hacker'],
  [46, 'Operator'],
  [32, 'Engineer'],
  [20, 'Apprentice'],
  [0, 'Novice'],
]

export function initTyping() {
  const root = document.querySelector('[data-typing]')
  if (!root) return

  const code = root.querySelector('[data-typing-code]')
  const input = root.querySelector('[data-typing-input]')
  const startButton = root.querySelector('[data-typing-start]')
  const wpmOut = root.querySelector('[data-typing-wpm]')
  const accOut = root.querySelector('[data-typing-acc]')
  const timeOut = root.querySelector('[data-typing-time]')
  const rankOut = root.querySelector('[data-typing-rank]')
  const status = root.querySelector('[data-typing-status]')
  if (!code || !input || !startButton) return

  let target = ''
  let startedAt = 0
  let ticker = 0
  let finished = true
  let lastPick = -1

  const elapsed = () => (startedAt ? (performance.now() - startedAt) / 1000 : 0)

  const paint = (value) => {
    const fragment = document.createDocumentFragment()

    for (let index = 0; index < target.length; index += 1) {
      const cell = document.createElement('span')
      cell.textContent = target[index]
      if (index < value.length) {
        cell.className = value[index] === target[index] ? 'is-ok' : 'is-bad'
      } else if (index === value.length) {
        cell.className = 'is-cursor'
      }
      fragment.append(cell)
    }

    code.replaceChildren(fragment)
  }

  const score = () => {
    const value = input.value
    let correct = 0
    for (let index = 0; index < target.length; index += 1) {
      if (value[index] === target[index]) correct += 1
    }
    const seconds = Math.max(0.15, elapsed())
    return {
      wpm: Math.round(correct / 5 / (seconds / 60)),
      accuracy: target ? Math.round((correct / target.length) * 100) : 100,
      seconds,
    }
  }

  const tick = () => {
    if (!startedAt || finished) return
    const { wpm, accuracy, seconds } = score()
    timeOut.textContent = `${seconds.toFixed(1)}s`
    wpmOut.textContent = String(wpm)
    accOut.textContent = `${accuracy}%`
  }

  const finish = () => {
    finished = true
    window.clearInterval(ticker)
    ticker = 0

    const { wpm, accuracy, seconds } = score()
    timeOut.textContent = `${seconds.toFixed(1)}s`
    wpmOut.textContent = String(wpm)
    accOut.textContent = `${accuracy}%`

    let tier = RANKS.findIndex(([minimum]) => wpm >= minimum)
    if (tier < 0) tier = RANKS.length - 1
    if (accuracy < 88) tier = Math.min(RANKS.length - 1, tier + 1)

    const rank = RANKS[tier][1]
    rankOut.textContent = rank
    status.textContent = `Run complete · ${wpm} wpm · ${accuracy}% accurate · ${rank}`
    status.classList.add('is-good')
    startButton.textContent = 'Again'
  }

  const reset = () => {
    window.clearInterval(ticker)
    ticker = 0
    finished = true
    startedAt = 0
    input.value = ''
    input.disabled = false
    wpmOut.textContent = '0'
    accOut.textContent = '100%'
    timeOut.textContent = '0.0s'
    rankOut.textContent = '—'
    status.textContent = ''
    status.classList.remove('is-good')
    code.textContent = ''
    target = ''
  }

  const start = () => {
    reset()

    let pick = Math.floor(Math.random() * SNIPPETS.length)
    if (SNIPPETS.length > 1 && pick === lastPick) pick = (pick + 1) % SNIPPETS.length
    lastPick = pick

    target = SNIPPETS[pick]
    input.maxLength = target.length
    finished = false
    paint('')
    startButton.textContent = 'Restart'
    status.textContent = 'Timer starts on your first keystroke.'
    input.focus()
  }

  input.addEventListener('input', () => {
    if (finished || !target) return

    if (!startedAt) {
      startedAt = performance.now()
      ticker = window.setInterval(tick, 90)
      status.textContent = ''
    }

    paint(input.value)
    tick()

    if (input.value === target) finish()
  })

  startButton.addEventListener('click', start)
  reset()
}
