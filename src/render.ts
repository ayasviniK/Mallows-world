import { PALETTE } from './palette'
import type { Sprite } from './sprites'

// Each sprite is drawn once at 1x into an offscreen canvas, then blitted scaled with smoothing off.
const cache = new WeakMap<Sprite, HTMLCanvasElement>()

function toCanvas(s: Sprite): HTMLCanvasElement {
  let c = cache.get(s)
  if (c) return c
  c = document.createElement('canvas')
  c.width = s.w
  c.height = s.h
  const ctx = c.getContext('2d')!
  const img = ctx.createImageData(s.w, s.h)
  for (let i = 0; i < s.px.length; i++) {
    const hex = PALETTE[s.px[i]]
    if (!hex) continue
    img.data[i * 4] = parseInt(hex.slice(1, 3), 16)
    img.data[i * 4 + 1] = parseInt(hex.slice(3, 5), 16)
    img.data[i * 4 + 2] = parseInt(hex.slice(5, 7), 16)
    img.data[i * 4 + 3] = 255
  }
  ctx.putImageData(img, 0, 0)
  cache.set(s, c)
  return c
}

export function drawSprite(ctx: CanvasRenderingContext2D, s: Sprite, x: number, y: number, scale: number, flip = false) {
  ctx.imageSmoothingEnabled = false
  const src = toCanvas(s)
  const w = s.w * scale
  const h = s.h * scale
  x = Math.round(x)
  y = Math.round(y)
  if (flip) {
    ctx.save()
    ctx.translate(x + w, y)
    ctx.scale(-1, 1)
    ctx.drawImage(src, 0, 0, w, h)
    ctx.restore()
  } else {
    ctx.drawImage(src, x, y, w, h)
  }
}
