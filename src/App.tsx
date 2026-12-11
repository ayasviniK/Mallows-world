import { useEffect, useRef, useState } from 'react'
import { MARKS, animFps, animMark, frameSprite, headPos } from './sprites'
import { drawSprite } from './render'
import {
  FLOOR_Y, ROOM_W, SPOTS, act, isAsleep, isBusy, load, message, mood, pet, reset, save, tick, view,
  type Action, type Game,
} from './game'

const ROOM_H = 135
const FW = 44
const FH = 32

/** Largest whole-number scale that fits the window, so pixels are never resized unevenly. */
const fitScale = () => Math.max(2, Math.min(5, Math.floor((window.innerWidth - 40) / ROOM_W)))

function catBox(g: Game) {
  const v = view(g)
  return { v, left: Math.round(v.x) - FW / 2, top: FLOOR_Y - FH - v.lift }
}

function drawRoom(ctx: CanvasRenderingContext2D, S: number) {
  const rect = (c: string, x: number, y: number, w: number, h: number) => {
    ctx.fillStyle = c
    ctx.fillRect(x * S, y * S, w * S, h * S)
  }
  rect('#eadbc9', 0, 0, ROOM_W, ROOM_H) // wall
  rect('#3b2f2f', 0, FLOOR_Y - 14, ROOM_W, 1) // baseboard line
  rect('#c9a98c', 0, FLOOR_Y - 13, ROOM_W, ROOM_H) // floor
  // placeholder props (replaced by pixel-art props in the next phase)
  rect('#3b2f2f', SPOTS.bed - 26, FLOOR_Y - 7, 52, 8)
  rect('#a99ac4', SPOTS.bed - 25, FLOOR_Y - 6, 50, 6)
  rect('#3b2f2f', SPOTS.bowl + 14, FLOOR_Y - 5, 12, 5)
  rect('#d9776f', SPOTS.bowl + 15, FLOOR_Y - 4, 10, 4)
  rect('#3b2f2f', SPOTS.yarn + 16, FLOOR_Y - 8, 8, 8)
  rect('#b77fb0', SPOTS.yarn + 17, FLOOR_Y - 7, 6, 6)
}

function drawCat(ctx: CanvasRenderingContext2D, g: Game, S: number) {
  const { v, left, top } = catBox(g)
  const i = Math.floor(v.t * animFps(v.anim))
  const sprite = frameSprite(v.anim, i, v.face)
  drawSprite(ctx, sprite, left * S, top * S, S, v.flip)
  const markName = v.mark ?? animMark(v.anim)
  if (markName) {
    const m = MARKS[markName]
    const h = headPos(v.anim, i)
    const mx = Math.min(h.x + 30, FW - 4)
    const bob = Math.floor(g.time * 2) % 2
    const x = v.flip ? FW - mx - m.w : mx
    drawSprite(ctx, m, (left + x) * S, (top + Math.max(h.y - 5, 0) - bob) * S, S)
  }
}

/** Pixel-accurate hit test against the cat's current frame (with a 1px grace border). */
function hitsCat(g: Game, lx: number, ly: number) {
  const { v, left, top } = catBox(g)
  const s = frameSprite(v.anim, Math.floor(v.t * animFps(v.anim)), v.face)
  for (let dy = -1; dy <= 1; dy++)
    for (let dx = -1; dx <= 1; dx++) {
      let x = Math.floor(lx - left) + dx
      const y = Math.floor(ly - top) + dy
      if (v.flip) x = s.w - 1 - x
      if (x >= 0 && y >= 0 && x < s.w && y < s.h && s.px[y * s.w + x] !== 0) return true
    }
  return false
}

function Bar({ label, value, color }: { label: string; value: number; color: string }) {
  const v = Math.round(value)
  return (
    <div className="stat">
      <span className="stat-label">{label}</span>
      <div className="bar" role="meter" aria-label={label} aria-valuenow={v} aria-valuemin={0} aria-valuemax={100}>
        <div className="fill" style={{ width: `${v}%`, background: color }} />
      </div>
      <span className="stat-num">{v}</span>
    </div>
  )
}

export default function App() {
  const canvas = useRef<HTMLCanvasElement>(null)
  const game = useRef<Game>(load())
  const [scale, setScale] = useState(fitScale)
  const [, rerender] = useState(0)
  // dev-only handle so automated checks can read stats and find the cat
  if (import.meta.env.DEV) (window as unknown as { mallow: typeof game }).mallow = game

  useEffect(() => {
    const onResize = () => setScale(fitScale())
    window.addEventListener('resize', onResize)
    return () => window.removeEventListener('resize', onResize)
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
      ctx.imageSmoothingEnabled = false
      drawRoom(ctx, scale)
      drawCat(ctx, game.current, scale)
      raf = requestAnimationFrame(frame)
    }
    raf = requestAnimationFrame(frame)
    return () => cancelAnimationFrame(raf)
  }, [scale])

  // UI refresh + autosave
  useEffect(() => {
    const ui = setInterval(() => rerender((n) => n + 1), 200)
    const autosave = setInterval(() => save(game.current), 5000)
    const flush = () => save(game.current)
    const onVis = () => document.visibilityState === 'hidden' && flush()
    window.addEventListener('beforeunload', flush)
    document.addEventListener('visibilitychange', onVis)
    return () => {
      clearInterval(ui)
      clearInterval(autosave)
      window.removeEventListener('beforeunload', flush)
      document.removeEventListener('visibilitychange', onVis)
    }
  }, [])

  const g = game.current
  const m = mood(g)
  const asleep = isAsleep(g)
  const busy = isBusy(g)
  const doAct = (a: Action) => {
    act(g, a)
    rerender((n) => n + 1)
  }

  const onCanvasClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const r = e.currentTarget.getBoundingClientRect()
    const lx = ((e.clientX - r.left) / r.width) * ROOM_W
    const ly = ((e.clientY - r.top) / r.height) * ROOM_H
    if (hitsCat(g, lx, ly)) {
      pet(g)
      rerender((n) => n + 1)
    }
  }

  return (
    <main className="app">
      <h1>Mallow</h1>
      <canvas
        ref={canvas}
        width={ROOM_W * scale}
        height={ROOM_H * scale}
        className="pixel scene"
        onClick={onCanvasClick}
        title="Click Mallow to pet"
      />
      <section className="panel">
        <div className="stats">
          <Bar label="Hunger" value={g.stats.hunger} color="#e59a6b" />
          <Bar label="Energy" value={g.stats.energy} color="#8fb8de" />
          <Bar label="Happiness" value={g.stats.happiness} color="#e88fa6" />
        </div>
        <p className="mood">
          Mallow feels <b>{m.face}</b> <span>({m.why})</span>
        </p>
        <div className="actions">
          <button onClick={() => doAct('feed')} disabled={busy}>Feed</button>
          <button onClick={() => doAct('play')} disabled={busy}>Play with yarn</button>
          <button onClick={() => doAct('sleep')} disabled={busy && !asleep}>{asleep ? 'Wake up' : 'Sleep'}</button>
        </div>
        <p className="msg" aria-live="polite">{message(g) || ' '}</p>
        <button
          className="reset"
          onClick={() => {
            if (confirm('Start over with a fresh Mallow? Saved progress will be cleared.')) game.current = reset()
          }}
        >
          reset save
        </button>
      </section>
    </main>
  )
}
