import { useEffect, useRef, useState } from 'react'
import {
  ANIM_NAMES, EXPRESSIONS, MARKS, MOOD_MARK, animFps, animFrameCount, animMark, frameSprite, headPos,
  type AnimName, type Expression,
} from './sprites'
import { drawSprite } from './render'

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
    </main>
  )
}
