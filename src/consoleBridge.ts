// Lets the game be played with the buttons of the console it is shown in,
// when it runs inside an <iframe> on the portfolio site.
// Outside an iframe none of this does anything.

export type ConsoleButton = 'up' | 'down' | 'left' | 'right' | 'a' | 'b' | 'start' | 'select'

const PROTOCOL = 'portfolio-console'

// Only these pages may send button presses
const ALLOWED_ORIGINS = [
  /^https:\/\/ayasvinikarunarathna(-[a-z0-9-]+)?\.vercel\.app$/,
  /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/,
]

// Keys the console understands. When the game has keyboard focus they are passed up,
// so the console's controls keep working after a click inside the game.
const FORWARDED_KEYS = new Set(['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'z', 'Z', 'x', 'X', 'Enter', 'Shift', 'Escape'])

const embedded = () => window.parent !== window

let consoleOrigin: string | null = null

/**
 * Calls `handler` for each console button press and release.
 * `controls` describes what the buttons do, so the console can show it to the player.
 * `keepKey` may return true for a key the game needs itself right now (say Escape to close
 * one of its own windows), so it is not passed up to the console.
 * Returns a function that stops listening.
 */
export function connectConsole(
  handler: (button: ConsoleButton, pressed: boolean) => void,
  controls: [string, string][],
  keepKey?: (key: string) => boolean,
): () => void {
  if (!embedded()) return () => {}

  const onMessage = (e: MessageEvent) => {
    if (e.source !== window.parent || !ALLOWED_ORIGINS.some((re) => re.test(e.origin))) return
    const data = e.data
    if (!data || data.source !== PROTOCOL) return
    consoleOrigin = e.origin
    if (data.type === 'button' && typeof data.button === 'string') handler(data.button as ConsoleButton, !!data.pressed)
    else if (data.type === 'hello') announce()
  }

  const announce = () => {
    window.parent.postMessage({ source: PROTOCOL, type: 'ready', controls }, consoleOrigin ?? '*')
  }

  const forwardKey = (e: KeyboardEvent) => {
    if (!consoleOrigin || e.ctrlKey || e.metaKey || e.altKey || !FORWARDED_KEYS.has(e.key)) return
    if (e.type === 'keydown' && e.repeat) return
    if (keepKey?.(e.key)) return
    e.preventDefault()
    window.parent.postMessage({ source: PROTOCOL, type: 'key', key: e.key, down: e.type === 'keydown' }, consoleOrigin)
  }

  window.addEventListener('message', onMessage)
  window.addEventListener('keydown', forwardKey)
  window.addEventListener('keyup', forwardKey)
  announce()
  return () => {
    window.removeEventListener('message', onMessage)
    window.removeEventListener('keydown', forwardKey)
    window.removeEventListener('keyup', forwardKey)
  }
}
