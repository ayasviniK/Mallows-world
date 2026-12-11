// The cozy room behind Mallow: painted once at 1x into an offscreen canvas, then scaled like a sprite.
import { ROOM } from './palette'
import { BED, BED_FRONT, BOWL_EMPTY, BOWL_FULL, BOX, BOX_FRONT, LITTER, PLANT, TOY_MOUSE, YARN, type Sprite } from './sprites'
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

let cached: { night: boolean; canvas: HTMLCanvasElement } | null = null

export function isNight(d = new Date()) {
  const h = d.getHours()
  return h < 7 || h >= 19
}

function paint(night: boolean): HTMLCanvasElement {
  const c = document.createElement('canvas')
  c.width = ROOM_W
  c.height = ROOM_H
  const ctx = c.getContext('2d')!
  const rect = (col: string, x: number, y: number, w: number, h: number) => {
    ctx.fillStyle = col
    ctx.fillRect(x, y, w, h)
  }
  const px = (col: string, x: number, y: number) => rect(col, x, y, 1, 1)

  // wall + striped wallpaper + wainscot
  rect(ROOM.wall, 0, 0, ROOM_W, WALL_BOTTOM)
  for (let x = 6; x < ROOM_W; x += 12) rect(ROOM.wallStripe, x, 0, 2, 72)
  rect(ROOM.trim, 0, 71, ROOM_W, 2)
  rect(ROOM.wainscot, 0, 73, ROOM_W, WALL_BOTTOM - 73)
  for (let x = 14; x < ROOM_W; x += 28) {
    rect(ROOM.trim, x, 77, 18, 1)
    rect(ROOM.trim, x, 77, 1, 15)
    rect(ROOM.wallStripe, x + 1, 91, 18, 1)
    rect(ROOM.wallStripe, x + 18, 78, 1, 14)
  }
  // baseboard
  rect(ROOM.outline, 0, WALL_BOTTOM - 1, ROOM_W, 1)
  rect(ROOM.wood, 0, WALL_BOTTOM, ROOM_W, 4)
  rect(ROOM.woodLight, 0, WALL_BOTTOM, ROOM_W, 1)
  rect(ROOM.outline, 0, WALL_BOTTOM + 4, ROOM_W, 1)
  // plank floor
  rect(ROOM.floor, 0, WALL_BOTTOM + 5, ROOM_W, ROOM_H)
  for (let y = WALL_BOTTOM + 11, row = 0; y < ROOM_H; y += 7, row++) {
    rect(ROOM.floorSeam, 0, y, ROOM_W, 1)
    for (let x = (row % 2) * 22 + 10; x < ROOM_W; x += 44) rect(ROOM.floorSeam, x, y - 6, 1, 6)
  }

  // window with curtains
  const wx = 70, wy = 14, ww = 44, wh = 40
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
    rect(ROOM.curtain, cx, wy - 5, 7, wh + 8)
    rect(ROOM.curtainFold, cx + (side < 0 ? 4 : 2), wy - 5, 1, wh + 8)
    rect(ROOM.curtainFold, cx, wy + 18, 7, 2) // tie-back
  }
  rect(ROOM.wood, wx - 14, wy - 8, ww + 28, 2) // curtain rod

  // fairy lights along the top
  for (let x = 2; x < ROOM_W; x++) {
    const y = 5 + Math.round(Math.abs(Math.sin((x / ROOM_W) * Math.PI * 4)) * 4)
    px(ROOM.lightWire, x, y)
    if (x % 10 === 5) {
      const b = ROOM.bulbs[(x / 10) % 3 | 0]
      rect(ROOM.outline, x - 1, y + 1, 3, 3)
      px(b, x, y + 2)
    }
  }

  // shelf with books
  const sx = 158, sy = 42
  let bx = sx + 3
  ;[12, 14, 10, 13, 11].forEach((h, i) => {
    rect(ROOM.outline, bx, sy - h, 6, h)
    rect(ROOM.books[i], bx + 1, sy - h + 1, 4, h - 1)
    rect(ROOM.wall, bx + 2, sy - h + 3, 2, 1)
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
  const rx = RUG.x, ry = FLOOR_Y + 1
  for (let y = -RUG.ry; y <= RUG.ry; y++)
    for (let x = -RUG.rx; x <= RUG.rx; x++) {
      const d = (x / RUG.rx) ** 2 + (y / RUG.ry) ** 2
      if (d > 1) continue
      px(d > 0.82 ? ROOM.rugEdge : d > 0.5 && d < 0.6 ? ROOM.rugInner : ROOM.rug, rx + x, ry + y)
    }

  // plant in the corner
  drawSprite(ctx, PLANT, 6, FLOOR_Y - PLANT.h + 2, 1)
  return c
}

/** Background, cached until day turns to night (or back). */
export function roomCanvas(): HTMLCanvasElement {
  const night = isNight()
  if (!cached || cached.night !== night) cached = { night, canvas: paint(night) }
  return cached.canvas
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
export { BED, BED_FRONT, BOWL_FULL, BOX, BOX_FRONT, LITTER, TOY_MOUSE, YARN }
