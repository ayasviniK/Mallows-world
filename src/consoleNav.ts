// Moves a highlight between the game's buttons with a d-pad, for play on the portfolio's
// game console. Only used through consoleBridge, so it does nothing outside an iframe.

type Dir = 'up' | 'down' | 'left' | 'right'

const FOCUS_CLASS = 'console-focus'

const usable = (el: HTMLElement) => {
  if ((el as HTMLButtonElement).disabled) return false
  const r = el.getBoundingClientRect()
  return r.width > 0 && r.height > 0 && getComputedStyle(el).visibility !== 'hidden'
}

/** The buttons a player can reach now: those in the open window, or else the page's. */
function candidates(): HTMLElement[] {
  const modal = document.querySelector<HTMLElement>('[aria-modal="true"]')
  const scope = modal ?? document.body
  return [...scope.querySelectorAll<HTMLElement>('button, a[href], [role="button"], input, select')].filter(usable)
}

const centre = (el: HTMLElement) => {
  const r = el.getBoundingClientRect()
  return { x: r.left + r.width / 2, y: r.top + r.height / 2 }
}

/** The highlighted button, if it is still on screen and reachable. */
export function current(): HTMLElement | null {
  const el = document.querySelector<HTMLElement>(`.${FOCUS_CLASS}`)
  return el && el.isConnected && candidates().includes(el) ? el : null
}

function highlight(el: HTMLElement) {
  document.querySelectorAll(`.${FOCUS_CLASS}`).forEach((e) => e.classList.remove(FOCUS_CLASS))
  el.classList.add(FOCUS_CLASS)
  el.focus({ preventScroll: true })
  el.scrollIntoView({ block: 'nearest', inline: 'nearest' })
}

export function clearHighlight() {
  document.querySelectorAll(`.${FOCUS_CLASS}`).forEach((e) => e.classList.remove(FOCUS_CLASS))
}

/**
 * Highlights the nearest button in `dir` from the highlighted one.
 * With nothing highlighted yet, highlights `start` (a selector) or the first button.
 */
export function move(dir: Dir, start?: string) {
  const all = candidates()
  const from = current()
  if (!from) {
    const first = (start && all.find((el) => el.matches(start))) || all[0]
    if (first) highlight(first)
    return
  }
  const a = centre(from)
  let best: HTMLElement | null = null
  let bestScore = Infinity
  for (const el of all) {
    if (el === from) continue
    const b = centre(el)
    const dx = b.x - a.x
    const dy = b.y - a.y
    const along = dir === 'left' ? -dx : dir === 'right' ? dx : dir === 'up' ? -dy : dy
    const across = dir === 'left' || dir === 'right' ? Math.abs(dy) : Math.abs(dx)
    if (along <= 1) continue
    const score = along + across * 2.5
    if (score < bestScore) {
      bestScore = score
      best = el
    }
  }
  if (best) highlight(best)
}

/** Presses the highlighted button. Returns false when nothing is highlighted. */
export function press(): boolean {
  const el = current()
  if (!el) return false
  el.click()
  return true
}
