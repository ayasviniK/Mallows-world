import { useEffect, useRef } from 'react'
import { BODY_SIT, EXPRESSIONS, MARKS, withFace, type Expression } from './sprites'
import { drawSprite } from './render'

const SCALE = 5

function Portrait({ expr }: { expr: Expression }) {
  const ref = useRef<HTMLCanvasElement>(null)
  const W = 48
  const H = 36

  useEffect(() => {
    const ctx = ref.current!.getContext('2d')!
    ctx.fillStyle = '#efe3d6'
    ctx.fillRect(0, 0, W * SCALE, H * SCALE)
    drawSprite(ctx, withFace(BODY_SIT, expr), 2 * SCALE, 3 * SCALE, SCALE)
    const mark = MARKS[expr]
    if (mark) drawSprite(ctx, mark, 39 * SCALE, 2 * SCALE, SCALE)
  }, [expr])

  return (
    <figure className="portrait">
      <canvas ref={ref} width={W * SCALE} height={H * SCALE} className="pixel" />
      <figcaption>{expr}</figcaption>
    </figure>
  )
}

export default function App() {
  return (
    <main className="app">
      <h1>Mallow · expressions</h1>
      <div className="grid">
        {EXPRESSIONS.map((e) => (
          <Portrait key={e} expr={e} />
        ))}
      </div>
    </main>
  )
}
