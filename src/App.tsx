import { useEffect, useRef } from 'react'
import { IDLE } from './sprites'
import { drawSprite } from './render'

const W = 320
const H = 200
const SCALE = 4 // integer upscale for the whole scene

export default function App() {
  const ref = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const ctx = ref.current!.getContext('2d')!
    ctx.imageSmoothingEnabled = false
    ctx.fillStyle = '#efe3d6'
    ctx.fillRect(0, 0, W * SCALE, H * SCALE)
    ctx.fillStyle = '#d9c4b0'
    ctx.fillRect(0, 150 * SCALE, W * SCALE, 50 * SCALE)
    drawSprite(ctx, IDLE, (W / 2 - IDLE.w / 2) * SCALE, (150 - IDLE.h + 1) * SCALE, SCALE)
  }, [])

  return (
    <main className="app">
      <h1>Mallow</h1>
      <canvas ref={ref} width={W * SCALE} height={H * SCALE} className="scene" />
    </main>
  )
}
