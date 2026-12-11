// The cozy room behind Mallow: painted once at 1x into an offscreen canvas, then scaled like a sprite.
import { ROOM } from './palette'
import { BED, BOWL_EMPTY, BOWL_FULL, BOX, BOX_FRONT, LITTER, TOY_MOUSE, YARN, portrait, type Sprite } from './sprites'
import { decorKey, themeOf, type Decor, type Theme } from './decor'
import { foodById, type FoodId } from './foods'
import { drawSprite } from './render'

export const ROOM_W = 240
export const ROOM_H = 135
export const FLOOR_Y = 122 // where Mallow's feet touch
export const WALL_BOTTOM = 96

// Prop positions (centre x). The game walks Mallow to these.
export const SPOTS = { bowl: 40, box: 74, bed: 120, yarn: 178, litter: 212 }
export const PLAY_X = SPOTS.yarn - 18 // Mallow sits left of the yarn and swipes right
export const RUG = { x: SPOTS.yarn - 10, rx: 34, ry: 8 }
export const WINDOW = { x: 70, y: 14, w: 44, h: 40 }
export const WINDOW_X = WINDOW.x + WINDOW.w / 2 // where Mallow sits to birdwatch
const SHELF = { x: 158, y: 42 }
const BOOK_OUT = 3 // the (gold) book Mallow likes to knock down
export const SHELF_X = SHELF.x + 3 + BOOK_OUT * 6 + 3 // under that book
export const SHELF_Y = SHELF.y

const cached = new Map<string, HTMLCanvasElement>()

export function isNight(d = new Date()) {
  const h = d.getHours()
  return h < 7 || h >= 19
}

function paint(night: boolean, t: Theme, bookOut: boolean): HTMLCanvasElement {
  const c = document.createElement('canvas')
  c.width = ROOM_W
  c.height = ROOM_H
  const ctx = c.getContext('2d')!
  const rect = (col: string, x: number, y: number, w: number, h: number) => {
    ctx.fillStyle = col
    ctx.fillRect(x, y, w, h)
  }
  const px = (col: string, x: number, y: number) => rect(col, x, y, 1, 1)

  // wall + wallpaper + wainscot
  const w = t.wall
  rect(w.wall, 0, 0, ROOM_W, WALL_BOTTOM)
  paper(w, rect, px)
  rect(w.trim, 0, 71, ROOM_W, 2)
  rect(w.wainscot, 0, 73, ROOM_W, WALL_BOTTOM - 73)
  for (let x = 14; x < ROOM_W; x += 28) {
    rect(w.trim, x, 77, 18, 1)
    rect(w.trim, x, 77, 1, 15)
    rect(w.panel, x + 1, 91, 18, 1)
    rect(w.panel, x + 18, 78, 1, 14)
  }
  // baseboard
  rect(ROOM.outline, 0, WALL_BOTTOM - 1, ROOM_W, 1)
  rect(ROOM.wood, 0, WALL_BOTTOM, ROOM_W, 4)
  rect(ROOM.woodLight, 0, WALL_BOTTOM, ROOM_W, 1)
  rect(ROOM.outline, 0, WALL_BOTTOM + 4, ROOM_W, 1)
  // floor: planks, or checker tiles
  const f = t.floor
  rect(f.floor, 0, WALL_BOTTOM + 5, ROOM_W, ROOM_H)
  if (f.tile) {
    for (let y = WALL_BOTTOM + 5, row = 0; y < ROOM_H; y += 8, row++)
      for (let x = (row % 2) * 10, col = 0; x < ROOM_W; x += 20, col++) rect(f.tile, x, y, 10, 8)
    for (let y = WALL_BOTTOM + 13; y < ROOM_H; y += 8) rect(f.seam, 0, y, ROOM_W, 1)
  } else
    for (let y = WALL_BOTTOM + 11, row = 0; y < ROOM_H; y += 7, row++) {
      rect(f.seam, 0, y, ROOM_W, 1)
      for (let x = (row % 2) * 22 + 10; x < ROOM_W; x += 44) rect(f.seam, x, y - 6, 1, 6)
    }

  // window with curtains
  const { x: wx, y: wy, w: ww, h: wh } = WINDOW
  const sky = night ? ROOM.skyNight : ROOM.skyDay
  rect(ROOM.outline, wx - 4, wy - 4, ww + 8, wh + 8)
  rect(ROOM.wood, wx - 3, wy - 3, ww + 6, wh + 6)
  rect(ROOM.woodLight, wx - 3, wy - 3, ww + 6, 1)
  rect(ROOM.outline, wx - 1, wy - 1, ww + 2, wh + 2)
  for (let i = 0; i < 3; i++) rect(sky[i], wx, wy + (i * wh) / 3, ww, wh / 3 + 1)
  if (night) {
    for (const [sx, sy] of [[5, 5], [14, 12], [30, 4], [38, 15], [8, 28], [25, 33], [40, 30], [19, 22]]) px(ROOM.star, wx + sx, wy + sy)
    // crescent moon
    for (let y = -5; y <= 5; y++)
      for (let x = -5; x <= 5; x++)
        if (x * x + y * y <= 25 && (x - 3) * (x - 3) + (y + 2) * (y + 2) > 16) px(ROOM.star, wx + 32 + x, wy + 10 + y)
  } else {
    for (const [cx, cy, w] of [[6, 8, 12], [26, 26, 14]]) {
      rect(ROOM.cloud, wx + cx, wy + cy, w, 3)
      rect(ROOM.cloud, wx + cx + 3, wy + cy - 2, w - 6, 2)
    }
  }
  rect(ROOM.wood, wx + ww / 2 - 1, wy, 2, wh) // mullions
  rect(ROOM.wood, wx, wy + wh / 2 - 1, ww, 2)
  rect(ROOM.outline, wx - 7, wy + wh + 3, ww + 14, 1) // sill
  rect(ROOM.woodLight, wx - 7, wy + wh + 4, ww + 14, 3)
  rect(ROOM.outline, wx - 7, wy + wh + 7, ww + 14, 1)
  for (const side of [-1, 1]) {
    const cx = side < 0 ? wx - 10 : wx + ww + 3
    rect(ROOM.outline, cx - 1, wy - 6, 9, wh + 10)
    rect(t.curtain[0], cx, wy - 5, 7, wh + 8)
    rect(t.curtain[1], cx + (side < 0 ? 4 : 2), wy - 5, 1, wh + 8)
    rect(t.curtain[1], cx, wy + 18, 7, 2) // tie-back
  }
  rect(ROOM.wood, wx - 14, wy - 8, ww + 28, 2) // curtain rod

  // fairy lights along the top
  const bulbs = t.lights
  for (let x = 2; x < ROOM_W && bulbs; x++) {
    const y = 5 + Math.round(Math.abs(Math.sin((x / ROOM_W) * Math.PI * 4)) * 4)
    px(ROOM.lightWire, x, y)
    if (x % 10 === 5) {
      const b = bulbs[(x / 10) % 3 | 0]
      rect(ROOM.outline, x - 1, y + 1, 3, 3)
      px(b, x, y + 2)
    }
  }

  // shelf with books
  const { x: sx, y: sy } = SHELF
  let bx = sx + 3
  ;[12, 14, 10, 13, 11].forEach((h, i) => {
    if (!bookOut || i !== BOOK_OUT) {
      rect(ROOM.outline, bx, sy - h, 6, h)
      rect(ROOM.books[i], bx + 1, sy - h + 1, 4, h - 1)
      rect(ROOM.cloud, bx + 2, sy - h + 3, 2, 1)
    }
    bx += 6
  })
  // tiny framed heart leaning on the shelf
  rect(ROOM.outline, sx + 36, sy - 12, 12, 12)
  rect(ROOM.woodLight, sx + 37, sy - 11, 10, 10)
  rect(ROOM.wall, sx + 38, sy - 10, 8, 8)
  for (const [hx, hy] of [[40, 34], [41, 34], [43, 34], [44, 34], [40, 35], [41, 35], [42, 35], [43, 35], [44, 35], [41, 36], [42, 36], [43, 36], [42, 37]])
    px(ROOM.curtainFold, sx + hx - 2, hy - 1)
  rect(ROOM.outline, sx, sy, 56, 1)
  rect(ROOM.wood, sx, sy + 1, 56, 3)
  rect(ROOM.outline, sx, sy + 4, 56, 1)
  rect(ROOM.wood, sx + 6, sy + 5, 2, 4)
  rect(ROOM.wood, sx + 48, sy + 5, 2, 4)

  // rug under the yarn
  const r = t.rug
  const rx = RUG.x, ry = FLOOR_Y + 1
  if (r && !r.heart)
    for (let y = -RUG.ry; y <= RUG.ry; y++)
      for (let x = -RUG.rx; x <= RUG.rx; x++) {
        const d = (x / RUG.rx) ** 2 + (y / RUG.ry) ** 2
        if (d > 1) continue
        px(d > 0.82 ? r.edge : d > 0.5 && d < 0.6 ? r.inner : r.main, rx + x, ry + y)
      }
  if (r?.heart) {
    // a heart, squashed flat because it lies on the floor
    const inHeart = (x: number, y: number) => {
      const X = (x / RUG.rx) * 1.25
      const Y = -(y / (RUG.ry + 3)) * 1.25 + 0.25
      return (X * X + Y * Y - 1) ** 3 - X * X * Y ** 3 <= 0
    }
    for (let y = -RUG.ry - 3; y <= RUG.ry + 3; y++)
      for (let x = -RUG.rx; x <= RUG.rx; x++) {
        if (!inHeart(x, y)) continue
        const edge = !inHeart(x - 1, y) || !inHeart(x + 1, y) || !inHeart(x, y - 1) || !inHeart(x, y + 1)
        const inner = !edge && (!inHeart(x - 3, y) || !inHeart(x + 3, y) || !inHeart(x, y + 2))
        px(edge ? r.edge : inner ? r.inner : r.main, rx + x, ry + y)
      }
  }

  // plant in the corner, art on the wall
  if (t.plant) drawSprite(ctx, t.plant, 6, FLOOR_Y - t.plant.h + 2, 1)
  wallArt(t.art, rect, px, ctx)
  return c
}

type Rect = (col: string, x: number, y: number, w: number, h: number) => void
type Px = (col: string, x: number, y: number) => void

function paper(w: Theme['wall'], rect: Rect, px: Px) {
  const top = 71
  if (w.pattern === 'stripes') for (let x = 6; x < ROOM_W; x += 12) rect(w.stripe, x, 0, 2, top)
  if (w.pattern === 'dots')
    for (let y = 5, row = 0; y < top - 2; y += 9, row++) for (let x = (row % 2) * 6 + 3; x < ROOM_W; x += 12) rect(w.stripe, x, y, 2, 2)
  if (w.pattern === 'checks') {
    for (let x = 0; x < ROOM_W; x += 12) rect(w.stripe, x, 0, 5, top)
    for (let y = 0; y < top; y += 12) rect(w.stripe, 0, y, ROOM_W, 5)
    for (let x = 0; x < ROOM_W; x += 12) for (let y = 0; y < top; y += 12) rect(w.stripe2 ?? w.stripe, x, y, 5, Math.min(5, top - y))
  }
  if (w.pattern === 'hearts')
    for (let y = 6, row = 0; y < top - 5; y += 14, row++)
      for (let x = (row % 2) * 10 + 4; x < ROOM_W - 4; x += 20) {
        rect(w.stripe, x, y, 2, 1)
        rect(w.stripe, x + 3, y, 2, 1)
        rect(w.stripe, x, y + 1, 5, 1)
        rect(w.stripe, x + 1, y + 2, 3, 1)
        px(w.stripe, x + 2, y + 3)
      }
  if (w.pattern === 'stars')
    for (let y = 8, row = 0; y < top - 3; y += 13, row++)
      for (let x = (row % 2) * 11 + 5; x < ROOM_W - 2; x += 22) {
        px(w.stripe, x, y)
        if ((x + y) % 3) {
          px(w.stripe, x - 1, y)
          px(w.stripe, x + 1, y)
          px(w.stripe, x, y - 1)
          px(w.stripe, x, y + 1)
        }
      }
}

function wallArt(art: Theme['art'], rect: Rect, px: Px, ctx: CanvasRenderingContext2D) {
  if (art === 'none') return
  const frame = (x: number, y: number, w: number, h: number, bg: string) => {
    rect(ROOM.outline, x, y, w, h)
    rect(ROOM.wood, x + 1, y + 1, w - 2, h - 2)
    rect(ROOM.woodLight, x + 1, y + 1, w - 2, 1)
    rect(ROOM.outline, x + 3, y + 3, w - 6, h - 6)
    rect(bg, x + 4, y + 4, w - 8, h - 8)
  }
  if (art === 'mallow') {
    // a proper portrait of the cat of the house
    frame(13, 16, 42, 30, '#f4dfe4')
    drawSprite(ctx, portrait('happy'), 18, 21, 1)
  } else if (art === 'fish') {
    frame(18, 20, 32, 22, '#a9d4ee')
    const fx = 26, fy = 28
    for (const [x, y, w] of [[2, 0, 8], [1, 1, 11], [0, 2, 12], [1, 3, 11], [2, 4, 8]]) rect('#ef8a5e', fx + x, fy + y, w, 1)
    rect('#ef8a5e', fx + 12, fy + 1, 2, 3) // tail
    rect('#f9c09c', fx + 3, fy + 1, 5, 1)
    px(ROOM.outline, fx + 3, fy + 2) // eye
    for (const [x, y] of [[20, 4], [18, 8], [7, 9]]) px('#ffffff', 18 + x, 20 + y)
  } else if (art === 'sunset') {
    frame(16, 18, 36, 26, '#f6c37a')
    const x0 = 20, y0 = 22, w = 28
    rect('#f2a07a', x0, y0 + 6, w, 4)
    rect('#d97f8c', x0, y0 + 10, w, 3)
    for (let y = -4; y <= 0; y++) for (let x = -4; x <= 4; x++) if (x * x + y * y <= 16) px('#fff1b8', x0 + 14 + x, y0 + 12 + y)
    rect('#6f86b8', x0, y0 + 13, w, 5)
    rect('#9fb3dc', x0 + 4, y0 + 14, 6, 1)
    rect('#9fb3dc', x0 + 16, y0 + 16, 8, 1)
  }
}

/** Background for this decor, cached until day turns to night (or the decor changes). */
export function roomCanvas(decor: Decor = {}, bookOut = false): HTMLCanvasElement {
  const k = `${isNight()}|${decorKey(decor)}|${bookOut}`
  let c = cached.get(k)
  if (!c) {
    if (cached.size > 40) cached.clear()
    cached.set(k, (c = paint(isNight(), themeOf(decor), bookOut)))
  }
  return c
}

const at = (s: Sprite, cx: number, bottom: number) => ({ x: Math.round(cx - s.w / 2), y: bottom - s.h })
export const bedPos = () => at(BED, SPOTS.bed, FLOOR_Y + 4)
/** The bowl, showing whatever food is in it. */
export const bowlSprite = (food: FoodId | null) => (food ? (foodById(food)?.bowl ?? BOWL_FULL) : BOWL_EMPTY)
export const bowlPos = () => at(BOWL_EMPTY, SPOTS.bowl, FLOOR_Y + 4)
/** The yarn gets nudged while Mallow plays with it. */
export const yarnPos = (nudge: number) => {
  const p = at(YARN, SPOTS.yarn, FLOOR_Y + 2)
  return { x: p.x + nudge, y: p.y }
}
export const litterPos = () => at(LITTER, SPOTS.litter, FLOOR_Y + 3)
export const boxPos = () => at(BOX, SPOTS.box, FLOOR_Y + 3)
export const mousePos = (x: number, nudge: number) => at(TOY_MOUSE, x + nudge, FLOOR_Y + 2)
export { BOWL_FULL, BOX, BOX_FRONT, LITTER, TOY_MOUSE, YARN }
