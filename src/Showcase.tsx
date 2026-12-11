import { useEffect, useRef, useState } from 'react'
import {
  ANIM_NAMES, EXPRESSIONS, MARKS, MOOD_MARK, animFps, animFrameCount, animMark, frameSprite, headPos,
  type AnimName, type Expression,
} from './sprites'
import { drawSprite } from './render'
import { PAD, WEARS, catFrame, type Outfit } from './outfits'

const S = 4 // integer scale
const FW = 44
const FH = 32
const BG = '#efe3d6'

function drawFrame(ctx: CanvasRenderingContext2D, anim: AnimName, i: number, mood: Expression, ox: number, oy: number) {
  drawSprite(ctx, frameSprite(anim, i, mood), ox * S, oy * S, S)
  const markName = animMark(anim) ?? (anim === 'idle' ? MOOD_MARK[mood] : undefined)
  if (markName) {
    const h = headPos(anim, i)
    const bob = Math.floor(i / 2) % 2 // marks drift a pixel
    drawSprite(ctx, MARKS[markName], (ox + Math.min(h.x + 30, FW - 4)) * S, (oy + Math.max(h.y - 5, 0) - bob) * S, S)
  }
}

function AnimTile({ anim, mood }: { anim: AnimName; mood: Expression }) {
  const live = useRef<HTMLCanvasElement>(null)
  const n = animFrameCount(anim)
  const PAD = 8

  useEffect(() => {
    const ctx = live.current!.getContext('2d')!
    let raf = 0
    const start = performance.now()
    const tick = (t: number) => {
      const i = Math.max(0, Math.floor(((t - start) / 1000) * animFps(anim)))
      ctx.fillStyle = BG
      ctx.fillRect(0, 0, (FW + PAD) * S, (FH + PAD) * S)
      drawFrame(ctx, anim, i % n, mood, PAD / 2, PAD - 1)
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [anim, mood, n])

  return (
    <figure className="tile">
      <canvas ref={live} width={(FW + PAD) * S} height={(FH + PAD) * S} className="pixel" />
      <figcaption>{anim} <small>{n} frames · {animFps(anim)} fps</small></figcaption>
    </figure>
  )
}

// Every frame of every animation, one row per animation, for reviewing the art.
function ContactSheet({ mood }: { mood: Expression }) {
  const ref = useRef<HTMLCanvasElement>(null)
  const C = 3
  const cols = Math.max(...ANIM_NAMES.map(animFrameCount))
  useEffect(() => {
    const ctx = ref.current!.getContext('2d')!
    ctx.fillStyle = '#3b2f2f'
    ctx.fillRect(0, 0, cols * (FW + 2) * C, ANIM_NAMES.length * (FH + 2) * C)
    ANIM_NAMES.forEach((a, row) => {
      for (let i = 0; i < animFrameCount(a); i++) {
        ctx.fillStyle = BG
        ctx.fillRect(i * (FW + 2) * C, row * (FH + 2) * C, FW * C, FH * C)
        drawSprite(ctx, frameSprite(a, i, mood), i * (FW + 2) * C, row * (FH + 2) * C, C)
      }
    })
  }, [mood, cols])
  return <canvas ref={ref} width={cols * (FW + 2) * C} height={ANIM_NAMES.length * (FH + 2) * C} className="pixel" />
}

// Every wardrobe item on a few poses, for checking the fit.
const POSES: [AnimName, number][] = [['idle', 0], ['play', 1], ['eat', 0], ['walk', 0], ['run', 0], ['jump', 1], ['sleep', 0]]
function OutfitSheet() {
  const ref = useRef<HTMLCanvasElement>(null)
  const C = 3
  const H = FH + PAD
  const rows: [string, Outfit][] = [['none', {}], ...WEARS.map((w) => [w.name, { [w.slot]: w.id }] as [string, Outfit]),
    ['combo', { hat: 'beanie', eyes: 'round', neck: 'scarf', body: 'sweater', collar: 'pink', coat: 'ginger' }]]
  useEffect(() => {
    const ctx = ref.current!.getContext('2d')!
    ctx.fillStyle = '#3b2f2f'
    ctx.fillRect(0, 0, POSES.length * (FW + 2) * C, rows.length * (H + 2) * C)
    rows.forEach(([, o], row) => {
      POSES.forEach(([a, i], col) => {
        ctx.fillStyle = BG
        ctx.fillRect(col * (FW + 2) * C, row * (H + 2) * C, FW * C, H * C)
        drawSprite(ctx, catFrame(a, i, 'neutral', o), col * (FW + 2) * C, row * (H + 2) * C, C)
      })
    })
  })
  return <canvas ref={ref} width={POSES.length * (FW + 2) * C} height={rows.length * (H + 2) * C} className="pixel outfit-sheet" />
}

export default function Showcase() {
  const [mood, setMood] = useState<Expression>('neutral')
  return (
    <main className="app showcase">
      <h1>Mallow · animations</h1>
      <label className="mood">
        mood{' '}
        <select value={mood} onChange={(e) => setMood(e.target.value as Expression)}>
          {EXPRESSIONS.map((e) => <option key={e}>{e}</option>)}
        </select>
      </label>
      <div className="grid">
        {ANIM_NAMES.map((a) => <AnimTile key={a} anim={a} mood={mood} />)}
      </div>
      <h2>all frames</h2>
      <ContactSheet mood={mood} />
      <h2>outfits</h2>
      <OutfitSheet />
    </main>
  )
}
