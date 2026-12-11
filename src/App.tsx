import { useEffect, useRef, useState } from 'react'
import { BOLT, HEART, MARKS, animFps, animMark, frameSprite, headPos, portrait, type Sprite } from './sprites'
import { drawSprite } from './render'
import { ROOM } from './palette'
import { BED, BED_FRONT, ROOM_H, RUG, YARN, bedPos, bowlPos, bowlSprite, roomCanvas, yarnPos } from './room'
import {
  FLOOR_Y, ROOM_W, act, isAsleep, isBusy, load, message, mood, pet, reset, save, tick, view,
  type Action, type Game,
} from './game'
import { hiss, isMuted, purr, setMuted } from './sound'

const FW = 44
const FH = 32
const SLEEP_LIFT = 2 // sleeping Mallow sinks into the cushion

const BORDER = 8 // frame border, both sides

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

function catBox(g: Game) {
  const v = view(g)
  const lift = v.anim === 'sleep' ? SLEEP_LIFT : v.lift
  return { v, left: Math.round(v.x) - FW / 2, top: FLOOR_Y - FH - lift }
}

const frameIndex = (v: ReturnType<typeof view>) => Math.floor(v.t * animFps(v.anim))

function drawScene(ctx: CanvasRenderingContext2D, g: Game, S: number) {
  ctx.imageSmoothingEnabled = false
  ctx.drawImage(roomCanvas(), 0, 0, ROOM_W * S, ROOM_H * S)

  const { v, left, top } = catBox(g)
  const i = frameIndex(v)
  const bed = bedPos()
  const bowl = bowlPos()
  const playing = v.anim === 'play'
  // yarn rolls a little when the paw swipes it
  const yarn = yarnPos(playing ? [0, 2, 1, 2][i % 4] : 0)
  const eating = v.anim === 'eat'
  const asleep = v.anim === 'sleep'

  // behind the cat
  drawSprite(ctx, BED, bed.x * S, bed.y * S, S)
  if (!eating) drawSprite(ctx, bowlSprite(g.bowlFull), bowl.x * S, bowl.y * S, S)
  if (!playing) drawSprite(ctx, YARN, yarn.x * S, yarn.y * S, S)

  // soft floor shadow (not when curled up in bed)
  if (!asleep) {
    const w = v.anim === 'walk' || v.anim === 'run' || v.anim === 'jump' ? 34 : 28
    const cx = Math.round(v.x) + (v.flip ? 1 : -1)
    ctx.fillStyle = Math.abs(cx - RUG.x) < RUG.rx - 6 ? ROOM.rugEdge : ROOM.shadow
    ctx.fillRect((cx - w / 2) * S, (FLOOR_Y - 1) * S, w * S, S)
    ctx.fillRect((cx - w / 2 + 3) * S, FLOOR_Y * S, (w - 6) * S, S)
  }

  drawSprite(ctx, frameSprite(v.anim, i, v.face), left * S, top * S, S, v.flip)

  // in front of the cat
  if (asleep) drawSprite(ctx, BED_FRONT, bed.x * S, bed.y * S, S)
  if (eating) drawSprite(ctx, bowlSprite(g.bowlFull), bowl.x * S, bowl.y * S, S)
  if (playing) drawSprite(ctx, YARN, yarn.x * S, yarn.y * S, S)

  const markName = v.mark ?? animMark(v.anim)
  if (markName) {
    const m = MARKS[markName]
    const h = headPos(v.anim, i)
    const mx = Math.min(h.x + 30, FW - 4)
    const bob = Math.floor(g.time * 2) % 2
    const x = v.flip ? FW - mx - m.w : mx
    drawSprite(ctx, m, (left + x) * S, (top + h.y - (v.anim === 'sleep' ? 9 : 4) - bob) * S, S)
  }
}

/** Pixel-accurate hit test against the cat's current frame (with a 1px grace border). */
function hitsCat(g: Game, lx: number, ly: number) {
  const { v, left, top } = catBox(g)
  const s = frameSprite(v.anim, frameIndex(v), v.face)
  for (let dy = -1; dy <= 1; dy++)
    for (let dx = -1; dx <= 1; dx++) {
      let x = Math.floor(lx - left) + dx
      const y = Math.floor(ly - top) + dy
      if (v.flip) x = s.w - 1 - x
      if (x >= 0 && y >= 0 && x < s.w && y < s.h && s.px[y * s.w + x] !== 0) return true
    }
  return false
}

/** A sprite as a small crisp icon for the UI. */
function PixelIcon({ sprite, scale = 3, label }: { sprite: Sprite; scale?: number; label?: string }) {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const ctx = ref.current!.getContext('2d')!
    ctx.clearRect(0, 0, sprite.w * scale, sprite.h * scale)
    drawSprite(ctx, sprite, 0, 0, scale)
  }, [sprite, scale])
  return (
    <canvas
      ref={ref}
      width={sprite.w * scale}
      height={sprite.h * scale}
      className="pixel icon"
      role={label ? 'img' : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
    />
  )
}

function Stat({ label, value, icon, color }: { label: string; value: number; icon: Sprite; color: string }) {
  const v = Math.round(value)
  return (
    <div className={`stat${v < 25 ? ' low' : ''}`}>
      <span className="stat-icon"><PixelIcon sprite={icon} scale={2} /></span>
      <span className="stat-label">{label}</span>
      <div className="bar" role="meter" aria-label={label} aria-valuenow={v} aria-valuemin={0} aria-valuemax={100}>
        <div className="fill" style={{ width: `${v}%`, background: color }} />
      </div>
      <span className="stat-num">{v}</span>
    </div>
  )
}

const KEYS: Record<string, Action> = { f: 'feed', p: 'play', s: 'sleep' }

export default function App() {
  const canvas = useRef<HTMLCanvasElement>(null)
  const game = useRef<Game>(load())
  const stage = useRef<HTMLDivElement>(null)
  const [{ scale, cssW }, setFit] = useState({ scale: 2, cssW: ROOM_W * 2 })
  const [muted, setMutedState] = useState(isMuted)
  const [, rerender] = useState(0)
  // dev-only handle so automated checks can read stats and find the cat
  if (import.meta.env.DEV) (window as unknown as { mallow: typeof game }).mallow = game

  useEffect(() => {
    const el = stage.current!
    const ro = new ResizeObserver(() => {
      const next = fit(el.clientWidth, el.clientHeight)
      setFit((cur) => (cur.scale === next.scale && cur.cssW === next.cssW ? cur : next))
    })
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

  // game loop
  useEffect(() => {
    const ctx = canvas.current!.getContext('2d')!
    let raf = 0
    let last = performance.now()
    const frame = (t: number) => {
      const dt = Math.max(0, (t - last) / 1000)
      last = t
      tick(game.current, dt)
      drawScene(ctx, game.current, scale)
      raf = requestAnimationFrame(frame)
    }
    raf = requestAnimationFrame(frame)
    return () => cancelAnimationFrame(raf)
  }, [scale])

  // UI refresh, autosave, keyboard shortcuts
  useEffect(() => {
    const ui = setInterval(() => rerender((n) => n + 1), 200)
    const autosave = setInterval(() => save(game.current), 5000)
    const flush = () => save(game.current)
    const onVis = () => document.visibilityState === 'hidden' && flush()
    const onKey = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey || (e.target as HTMLElement).tagName === 'INPUT') return
      const a = KEYS[e.key.toLowerCase()]
      if (a) {
        act(game.current, a)
        rerender((n) => n + 1)
      }
    }
    window.addEventListener('beforeunload', flush)
    document.addEventListener('visibilitychange', onVis)
    window.addEventListener('keydown', onKey)
    return () => {
      clearInterval(ui)
      clearInterval(autosave)
      window.removeEventListener('beforeunload', flush)
      document.removeEventListener('visibilitychange', onVis)
      window.removeEventListener('keydown', onKey)
    }
  }, [])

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

  const onCanvasClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const r = e.currentTarget.getBoundingClientRect()
    const lx = ((e.clientX - r.left) / r.width) * ROOM_W
    const ly = ((e.clientY - r.top) / r.height) * ROOM_H
    if (hitsCat(g, lx, ly)) {
      const r = pet(g)
      if (r === 'purr') purr()
      else if (r === 'hiss') hiss()
      rerender((n) => n + 1)
    }
  }

  const cssH = Math.round((cssW * ROOM_H) / ROOM_W)

  return (
    <main className="app">
      <header className="title">
        <h1>Mallow</h1>
        <p>a little silly · a little lazy · a lot of love</p>
        <div className="corner">
          <button
            onClick={() => {
              setMuted(!muted)
              setMutedState(!muted)
            }}
            aria-pressed={!muted}
          >
            sound {muted ? 'off' : 'on'}
          </button>
          <button
            onClick={() => {
              if (confirm('Start over with a fresh Mallow? Saved progress will be cleared.')) game.current = reset()
            }}
          >
            reset
          </button>
        </div>
      </header>

      <div className="stage" ref={stage}>
        <div className="frame">
          <canvas
            ref={canvas}
            width={ROOM_W * scale}
            height={ROOM_H * scale}
            style={{ width: cssW, height: cssH }}
            className="pixel scene"
            onClick={onCanvasClick}
            aria-label="Mallow's room. Tap Mallow to pet; don't overdo it."
          />
        </div>
      </div>

      <section className="card" style={{ width: Math.min(cssW + BORDER, 900) }}>
        <div className="mood-row">
          <div className="portrait"><PixelIcon sprite={portrait(v.face)} scale={2} label={`Mallow looks ${v.face}`} /></div>
          <div className="mood-col">
            <p className="mood-text">
              Mallow feels <b>{m.face}</b>
            </p>
            <p className={`bubble${msg ? '' : ' quiet'}`} aria-live="polite">
              {msg || `${m.why[0].toUpperCase()}${m.why.slice(1)}. Tap Mallow to pet!`}
            </p>
          </div>
        </div>

        <div className="stats">
          <Stat label="Hunger" value={g.stats.hunger} icon={bowlSprite(true)} color="#e59a6b" />
          <Stat label="Energy" value={g.stats.energy} icon={BOLT} color="#8fb8de" />
          <Stat label="Happiness" value={g.stats.happiness} icon={HEART} color="#e88fa6" />
        </div>

        <div className="actions">
          <button onClick={() => doAct('feed')} disabled={busy}>
            <PixelIcon sprite={bowlSprite(true)} scale={2} /> Feed <kbd>F</kbd>
          </button>
          <button onClick={() => doAct('play')} disabled={busy}>
            <PixelIcon sprite={YARN} scale={2} /> Play <kbd>P</kbd>
          </button>
          <button onClick={() => doAct('sleep')} disabled={busy && !asleep}>
            <PixelIcon sprite={MARKS.zzz} scale={2} /> {asleep ? 'Wake up' : 'Sleep'} <kbd>S</kbd>
          </button>
        </div>
      </section>
    </main>
  )
}
