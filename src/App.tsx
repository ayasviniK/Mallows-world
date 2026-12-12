import { useCallback, useEffect, useRef, useState } from 'react'
import { BAG, BOLT, CAMERA, COIN, HANGER, HEART, MARKS, SCOOP, SPEAKER, portrait, type Sprite } from './sprites'
import { BOWL_FULL, YARN } from './room'
import { Kitchen } from './Kitchen'
import { ToyBox } from './ToyBox'
import { Closet } from './Closet'
import { Shop } from './Shop'
import { dressedPortrait } from './outfits'
import { toyById } from './toys'
import { ROOM_H, ROOM_W, bubbleAnchor, drawScene, hitsCat, messAt, spawnFx } from './scene'
import { Care } from './Care'
import {
  act, aim, brush, buyToy, drainEvents, drainFx, endChase, isAsleep, isBusy, load, message, mood, pet, play, reset, save, serve, tick, tidy, view, xpNeeded,
  type Action, type Game, type GameEvent,
} from './game'
import { hiss, isMuted, purr, setMuted, sfx } from './sound'
import { Modal, PixelIcon, StatChip, Toasts, type Toast } from './ui'
import { connectConsole, type ConsoleButton } from './consoleBridge'
import * as consoleNav from './consoleNav'

const BORDER = 8 // room frame border, both sides

/**
 * Fit the room into the space it has. Normally the largest whole-number scale, so every pixel is
 * the same size. On screens too small for 2x, draw at 2x and let CSS shrink it evenly (still pixelated).
 */
function fit(w: number, h: number) {
  const s = Math.floor(Math.min((w - BORDER) / ROOM_W, (h - BORDER) / ROOM_H))
  if (s >= 2) return { scale: Math.min(s, 8), cssW: ROOM_W * Math.min(s, 8) }
  const cssW = Math.max(120, Math.floor(Math.min(w - BORDER, ((h - BORDER) * ROOM_W) / ROOM_H)))
  return { scale: 2, cssW }
}

type Key = Action | 'kitchen' | 'toys' | 'closet' | 'shop' | 'care' | 'brush'
const KEYS: Record<string, Key> = { f: 'kitchen', p: 'toys', s: 'sleep', c: 'care', b: 'brush', w: 'closet', d: 'shop' }

// What the buttons do when Mallow is played on the portfolio's game console
const CONSOLE_CONTROLS: [string, string][] = [
  ['◀▶▲▼', 'Choose (or steer a toy)'],
  ['A', 'Press / pet Mallow'],
  ['B', 'Back'],
]
const AIM_SPEED = ROOM_W / 1.4 // room pixels a second while a direction is held

function toastsFor(e: GameEvent): Omit<Toast, 'id'>[] {
  if (e.kind === 'note') return [{ text: e.text ?? '', coins: e.coins || undefined, big: !e.coins }]
  if (e.kind === 'gift') return [{ text: `Daily gift! +${e.coins} coins`, coins: e.coins, big: true }]
  if (e.kind === 'level') return [{ text: `Bond level ${e.level}! +${e.coins} coins`, coins: e.coins, big: true }]
  const parts = []
  if (e.coins) parts.push(`+${e.coins}`)
  if (e.xp) parts.push(`${e.coins ? ' · ' : ''}+${e.xp} bond`)
  return parts.length ? [{ text: parts.join(''), coins: e.coins }] : []
}

export default function App() {
  const canvas = useRef<HTMLCanvasElement>(null)
  const stage = useRef<HTMLDivElement>(null)
  const chips = useRef<HTMLDivElement>(null)
  const bubble = useRef<HTMLDivElement>(null)
  const game = useRef<Game>(load())
  const [{ scale, cssW }, setFit] = useState({ scale: 2, cssW: ROOM_W * 2 })
  const [muted, setMutedState] = useState(isMuted)
  const [modal, setModal] = useState<null | 'help' | 'kitchen' | 'toys' | 'closet' | 'shop' | 'care'>(null)
  const [toasts, setToasts] = useState<Toast[]>([])
  const [, rerender] = useState(0)
  const nextToast = useRef(1)
  // dev-only handle so automated checks can read stats and find the cat
  if (import.meta.env.DEV) (window as unknown as { mallow: typeof game }).mallow = game

  // size the room to the stage (minus the chips row, when chips sit under the room on small screens)
  useEffect(() => {
    const el = stage.current!
    const measure = () => {
      const c = chips.current
      const under = c && getComputedStyle(c).position === 'static' ? c.offsetHeight + 8 : 0
      const next = fit(el.clientWidth, el.clientHeight - under)
      setFit((cur) => (cur.scale === next.scale && cur.cssW === next.cssW ? cur : next))
    }
    const ro = new ResizeObserver(measure)
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

  // game loop: simulate, draw, and keep the speech bubble over Mallow's head
  useEffect(() => {
    const ctx = canvas.current!.getContext('2d')!
    let raf = 0
    let last = performance.now()
    const frame = (t: number) => {
      const dt = Math.max(0, (t - last) / 1000)
      last = t
      tick(game.current, dt)
      for (const f of drainFx(game.current)) {
        spawnFx(f)
        sfx(f.kind)
      }
      drawScene(ctx, game.current, scale)
      const b = bubble.current
      if (b) {
        const a = bubbleAnchor(game.current)
        b.style.left = `${(a.x / ROOM_W) * 100}%`
        b.style.top = `${(a.y / ROOM_H) * 100}%`
      }
      raf = requestAnimationFrame(frame)
    }
    raf = requestAnimationFrame(frame)
    return () => cancelAnimationFrame(raf)
  }, [scale])

  // Console buttons: the d-pad moves a highlight between buttons (or steers the laser or
  // feather in a chase), A presses the highlighted button or pets Mallow, B goes back.
  useEffect(() => {
    const held = new Set<ConsoleButton>()
    let raf = 0
    let last = 0
    const steer = (t: number) => {
      const g = game.current
      const ch = g.chase
      if (!ch) return
      const dt = last ? Math.min(0.05, (t - last) / 1000) : 0
      last = t
      const dx = (held.has('right') ? 1 : 0) - (held.has('left') ? 1 : 0)
      const dy = (held.has('down') ? 1 : 0) - (held.has('up') ? 1 : 0)
      if (dx || dy) {
        const x = Math.min(ROOM_W - 4, Math.max(4, ch.x + dx * AIM_SPEED * dt))
        const y = Math.min(ROOM_H - 4, Math.max(4, ch.y + dy * AIM_SPEED * dt))
        aim(g, x, y)
        raf = requestAnimationFrame(steer)
      } else {
        raf = 0
      }
    }
    const disconnect = connectConsole(
      (button, pressed) => {
        if (pressed) held.add(button)
        else held.delete(button)
        if (!pressed) return
        const g = game.current
        const dir = button === 'up' || button === 'down' || button === 'left' || button === 'right'
        if (g.chase) {
          if (dir && !raf) {
            last = 0
            raf = requestAnimationFrame(steer)
          } else if (button === 'b') endChase(g)
          return
        }
        if (dir) consoleNav.move(button, '.dock-main button')
        else if (button === 'a') {
          if (!consoleNav.press()) {
            const res = pet(g)
            if (res === 'purr') purr()
            else if (res === 'hiss') hiss()
          }
        } else if (button === 'b') {
          const close = document.querySelector<HTMLButtonElement>('[aria-modal="true"] .modal-close')
          if (close) close.click()
          else consoleNav.clearHighlight()
        }
        rerender((n) => n + 1)
      },
      CONSOLE_CONTROLS,
      // Escape closes Mallow's own windows and ends a chase; only pass it up otherwise
      (key) => key === 'Escape' && (!!game.current.chase || !!document.querySelector('.backdrop')),
    )
    return () => {
      disconnect()
      cancelAnimationFrame(raf)
    }
  }, [])

  const pushToasts = useCallback((events: GameEvent[]) => {
    const fresh = events.flatMap(toastsFor).map((t) => ({ ...t, id: nextToast.current++ }))
    if (!fresh.length) return
    setToasts((cur) => [...cur, ...fresh].slice(-4))
    for (const t of fresh) setTimeout(() => setToasts((cur) => cur.filter((x) => x.id !== t.id)), t.big ? 3600 : 2200)
  }, [])

  // UI refresh, rewards, autosave, keyboard shortcuts
  useEffect(() => {
    const ui = setInterval(() => {
      pushToasts(drainEvents(game.current))
      rerender((n) => n + 1)
    }, 200)
    const autosave = setInterval(() => save(game.current), 5000)
    const flush = () => save(game.current)
    const onVis = () => document.visibilityState === 'hidden' && flush()
    const onKey = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey || document.querySelector('.backdrop')) return
      if (game.current.chase) {
        if (e.key === 'Escape') endChase(game.current)
        return
      }
      const a = KEYS[e.key.toLowerCase()]
      if (a === 'kitchen' || a === 'toys' || a === 'closet' || a === 'shop' || a === 'care') setModal(a)
      else if (a === 'brush') {
        brush(game.current)
        rerender((n) => n + 1)
      } else if (a) {
        act(game.current, a)
        rerender((n) => n + 1)
      }
    }
    // a soft click for every button
    const onClick = (e: MouseEvent) => {
      const b = (e.target as Element | null)?.closest('button')
      if (b && !b.disabled) sfx('tap')
    }
    window.addEventListener('beforeunload', flush)
    document.addEventListener('visibilitychange', onVis)
    window.addEventListener('keydown', onKey)
    document.addEventListener('click', onClick, true)
    return () => {
      clearInterval(ui)
      clearInterval(autosave)
      window.removeEventListener('beforeunload', flush)
      document.removeEventListener('visibilitychange', onVis)
      window.removeEventListener('keydown', onKey)
      document.removeEventListener('click', onClick, true)
    }
  }, [pushToasts])

  const g = game.current
  const v = view(g)
  const m = mood(g)
  const asleep = isAsleep(g)
  const busy = isBusy(g)
  const msg = message(g)
  const doAct = (a: Action) => {
    act(g, a)
    rerender((n) => n + 1)
  }
  const cssH = Math.round((cssW * ROOM_H) / ROOM_W)
  const need = xpNeeded(g.level)

  const toRoom = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const r = e.currentTarget.getBoundingClientRect()
    return [((e.clientX - r.left) / r.width) * ROOM_W, ((e.clientY - r.top) / r.height) * ROOM_H] as const
  }
  const onAim = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!g.chase) return
    const [x, y] = toRoom(e)
    aim(g, x, y)
  }
  const onAimEnd = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (g.chase && (e.type === 'pointerleave' || e.pointerType !== 'mouse')) aim(g, null)
  }

  const onCanvasClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (g.chase) return
    const r = e.currentTarget.getBoundingClientRect()
    const lx = ((e.clientX - r.left) / r.width) * ROOM_W
    const ly = ((e.clientY - r.top) / r.height) * ROOM_H
    const mess = messAt(g, lx, ly)
    if (mess >= 0) {
      tidy(g, mess)
      rerender((n) => n + 1)
    } else if (hitsCat(g, lx, ly)) {
      const res = pet(g)
      if (res === 'purr') purr()
      else if (res === 'hiss') hiss()
      rerender((n) => n + 1)
    }
  }

  const takePhoto = () => {
    canvas.current!.toBlob((blob) => {
      if (!blob) return
      const a = document.createElement('a')
      a.href = URL.createObjectURL(blob)
      a.download = `mallow-${new Date().toISOString().slice(0, 19).replace(/[T:]/g, '-')}.png`
      a.click()
      setTimeout(() => URL.revokeObjectURL(a.href), 1000)
      const id = nextToast.current++
      setToasts((cur) => [...cur, { id, text: 'Photo saved!' }])
      setTimeout(() => setToasts((cur) => cur.filter((x) => x.id !== id)), 2200)
    })
  }

  return (
    <main className="app">
      <header className="topbar">
        <div className="brand">
          <span className="brand-face"><PixelIcon sprite={dressedPortrait(v.face, g.outfit)} scale={1} label={`Mallow looks ${v.face}`} /></span>
          <div>
            <h1>Mallow<span className="sub">'s Little Room</span></h1>
            <p className="mood-line">
              feels <b>{m.face}</b> · {m.why}
            </p>
          </div>
        </div>
        <div className="hud">
          <div className="pill level" title={`${g.xp} / ${need} bond XP to level ${g.level + 1}`}>
            <PixelIcon sprite={HEART} scale={2} />
            <span className="pill-text">
              <span className="pill-label">LV</span>
              <b key={g.level} className="bump">{g.level}</b>
            </span>
            <span className="xp" aria-label={`Bond XP ${g.xp} of ${need}`}>
              <span style={{ width: `${(g.xp / need) * 100}%` }} />
            </span>
          </div>
          <div className="pill coins" title="Coins: earned by caring for Mallow">
            <PixelIcon sprite={COIN} scale={2} />
            <b key={g.coins} className="bump">{g.coins}</b>
          </div>
          <button
            className="round"
            onClick={() => {
              setMuted(!muted)
              setMutedState(!muted)
            }}
            aria-pressed={!muted}
            aria-label={muted ? 'Sound is off' : 'Sound is on'}
            title={muted ? 'Sound off' : 'Sound on'}
          >
            <PixelIcon sprite={SPEAKER_OR_MUTE(muted)} scale={2} />
          </button>
          <button className="round" onClick={() => setModal('help')} aria-label="Help" title="Help">
            <PixelIcon sprite={MARKS.question} scale={2} />
          </button>
        </div>
      </header>

      <div className="stage" ref={stage}>
        <div className="roomwrap" style={{ width: cssW + BORDER }}>
          <div className="frame">
            <canvas
              ref={canvas}
              width={ROOM_W * scale}
              height={ROOM_H * scale}
              style={{ width: cssW, height: cssH }}
              className={`pixel scene${g.chase ? ` aiming ${g.chase.kind}` : ''}`}
              onClick={onCanvasClick}
              onPointerMove={onAim}
              onPointerDown={onAim}
              onPointerUp={onAimEnd}
              onPointerLeave={onAimEnd}
              aria-label="Mallow's room. Tap Mallow to pet; don't overdo it."
            />
            <div ref={bubble} className={`speech${msg ? ' show' : ''}`} aria-live="polite">
              {msg}
            </div>
          </div>
          <div className="chips" ref={chips}>
            <StatChip label="Hunger" value={g.stats.hunger} icon={BOWL_FULL} color="#e59a6b" />
            <StatChip label="Energy" value={g.stats.energy} icon={BOLT} color="#8fb8de" />
            <StatChip label="Happy" value={g.stats.happiness} icon={HEART} color="#e88fa6" />
            <StatChip label="Clean" value={g.stats.clean} icon={SCOOP} color="#8fc7b4" />
          </div>
          {g.chase && (
            <div className="chase-hud" role="status">
              <PixelIcon sprite={toyById(g.chase.kind === 'laser' ? 'laser' : 'wand')!.icon} scale={2} />
              <b>{g.chase.kind === 'laser' ? 'Laser chase' : 'Feather leap'}</b>
              <span className="chase-time">{Math.max(0, Math.ceil(g.chase.left))}s</span>
              <span className="chase-score">
                {g.chase.catches} {g.chase.kind === 'laser' ? 'pounce' : 'leap'}
                {g.chase.catches === 1 ? '' : 's'}
              </span>
              <button onClick={() => endChase(g)}>Done</button>
              {!g.chase.has && (
                <span className="chase-hint">
                  {g.chase.kind === 'laser'
                    ? 'Move your pointer over the floor (or drag a finger). Keep the dot moving!'
                    : 'Dangle the feather above Mallow, then pull it away after each leap!'}
                </span>
              )}
            </div>
          )}
        </div>
      </div>

      <nav className="dock" aria-label="Actions">
        <div className="dock-main">
          <button onClick={() => setModal('kitchen')}>
            <PixelIcon sprite={BOWL_FULL} scale={2} />
            <span><b>Feed</b><small>open the kitchen</small></span>
            <kbd>F</kbd>
          </button>
          <button onClick={() => setModal('toys')} disabled={!!g.chase}>
            <PixelIcon sprite={YARN} scale={2} />
            <span><b>Play</b><small>open the toy box</small></span>
            <kbd>P</kbd>
          </button>
          <button onClick={() => doAct('sleep')} disabled={busy && !asleep}>
            <PixelIcon sprite={MARKS.zzz} scale={2} />
            <span><b>{asleep ? 'Wake' : 'Sleep'}</b><small>{asleep ? 'rise & shine' : 'cozy nap'}</small></span>
            <kbd>S</kbd>
          </button>
          <button onClick={() => setModal('care')} disabled={!!g.chase}>
            <PixelIcon sprite={SCOOP} scale={2} />
            <span><b>Care</b><small>{g.litter ? 'scoop litter' : 'brush & tidy'}</small></span>
            <kbd>C</kbd>
          </button>
        </div>
        <div className="dock-side">
          <button className="square" onClick={() => setModal('closet')} disabled={!!g.chase} title="Dress Mallow up (W)">
            <PixelIcon sprite={HANGER} scale={2} />
            <small>Closet</small>
          </button>
          <button className="square" onClick={() => setModal('shop')} disabled={!!g.chase} title="Decorate the room (D)">
            <PixelIcon sprite={BAG} scale={2} />
            <small>Shop</small>
          </button>
          <button className="square" onClick={takePhoto} title="Save a photo of the room">
            <PixelIcon sprite={CAMERA} scale={2} />
            <small>Photo</small>
          </button>
        </div>
      </nav>

      <Toasts toasts={toasts} />

      {modal === 'kitchen' && (
        <Modal title="Kitchen" subtitle="What's on the menu for Mallow?" icon={BOWL_FULL} wide onClose={() => setModal(null)}>
          <Kitchen
            game={g}
            onServe={(id) => {
              if (serve(g, id)) setModal(null)
              rerender((n) => n + 1)
            }}
          />
        </Modal>
      )}

      {modal === 'toys' && (
        <Modal title="Toy box" subtitle="What shall we play?" icon={YARN} wide onClose={() => setModal(null)}>
          <ToyBox
            game={g}
            onPlay={(id) => {
              if (play(g, id)) setModal(null)
              rerender((n) => n + 1)
            }}
            onBuy={(id) => {
              buyToy(g, id)
              rerender((n) => n + 1)
            }}
          />
        </Modal>
      )}

      {modal === 'closet' && (
        <Modal title="Closet" subtitle="Dress-up time! Mallow is (mostly) okay with this." icon={HANGER} wide onClose={() => setModal(null)}>
          <Closet game={g} onChange={() => rerender((n) => n + 1)} />
        </Modal>
      )}

      {modal === 'shop' && (
        <Modal title="Decor shop" subtitle="Make the room yours (and Mallow's)." icon={BAG} wide onClose={() => setModal(null)}>
          <Shop game={g} onChange={() => rerender((n) => n + 1)} />
        </Modal>
      )}

      {modal === 'care' && (
        <Modal title="Care" subtitle="Keeping Mallow (and the room) fresh." icon={SCOOP} onClose={() => setModal(null)}>
          <Care
            game={g}
            onPick={(id) => {
              if (id === 'clean') act(g, 'clean')
              else brush(g)
              setModal(null)
            }}
          />
        </Modal>
      )}
      {modal === 'help' && (
        <Modal title="Caring for Mallow" subtitle="a little silly · a little lazy · a lot of love" icon={portrait('happy')} onClose={() => setModal(null)}>
          <ul className="help">
            <li><b>Tap Mallow</b> to pet them. Gentle pets make Mallow purr. Jab too fast and you'll get a hiss.</li>
            <li><b>Feed</b> opens the kitchen. Each food does something different, and Mallow has secret favourites (and one thing they really don't like). Serve meals at breakfast (7–10 am) or dinner (5–8 pm) for bonus coins, and don't serve the same thing every time.</li>
            <li><b>Play</b> opens the toy box. The laser pointer and feather wand are mini-games that pay coins: point at the room and keep the toy moving. Buy a toy mouse, a cardboard box (Mallow will use it on their own) or catnip for zoomies.</li>
            <li><b>Closet</b>: hats, glasses, bandanas, scarves, a harness, a sweater, a cape and collar colors. New coat colors unlock as your bond level goes up.</li>
            <li><b>Shop</b> sells room decor: wallpapers, floors, rugs, curtains, lights, beds, plants and wall art. Try anything in the preview before you buy.</li>
            <li><b>Sleep</b> restores energy. All stats slowly drop over time.</li>
            <li><b>Care</b>: scoop the litter box (Mallow uses it on their own, and a dirty box makes everyone grumpy) or brush Mallow, which keeps hairballs away. Mallow only puts up with so much brushing.</li>
            <li>Mallow has a life of their own: grooming, kneading, birdwatching, and knocking books off the shelf. <b>Tap a mess</b> to tidy it for a coin. A meow means something is wrong.</li>
            <li>Caring earns <b>coins</b> and <b>bond XP</b>. Every bond level gives bonus coins. Come back each day for a gift.</li>
            <li>Shortcuts: <kbd>F</kbd> kitchen, <kbd>P</kbd> toy box, <kbd>W</kbd> closet, <kbd>D</kbd> decor shop, <kbd>S</kbd> sleep, <kbd>C</kbd> care, <kbd>B</kbd> brush.</li>
          </ul>
          <div className="danger">
            <span>Start over with a brand-new Mallow?</span>
            <button
              onClick={() => {
                if (confirm('Start over? Coins, level and stats will be cleared.')) {
                  game.current = reset()
                  setModal(null)
                }
              }}
            >
              Reset save
            </button>
          </div>
        </Modal>
      )}
    </main>
  )
}

// speaker icon, crossed out when muted
const MUTED: Sprite = (() => {
  const s = { w: SPEAKER.w, h: SPEAKER.h, px: SPEAKER.px.slice() }
  for (let y = 0; y < s.h; y++) for (let x = 5; x < s.w; x++) s.px[y * s.w + x] = 0
  for (let i = 0; i < 4; i++) {
    s.px[(2 + i) * s.w + 5 + i] = 1
    s.px[(5 - i) * s.w + 5 + i] = 1
  }
  return s
})()
function SPEAKER_OR_MUTE(muted: boolean) {
  return muted ? MUTED : SPEAKER
}
