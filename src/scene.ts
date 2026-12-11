// Draws one frame of the room with Mallow in it, and answers "did that tap hit the cat?".
import { BIRD, BOOK_FALLEN, BRUSH, FEATHER, HAIRBALL, LASER_DOT, LITTER_DOOR, LITTER_EYES, MARKS, STINK, STINK_LIGHT, animFps, animMark, headPos } from './sprites'
import { PAD, catFrame } from './outfits'
import { bedSprites } from './decor'
import { drawSprite } from './render'
import { ROOM } from './palette'
import {
  BOX, BOX_FRONT, LITTER, ROOM_H, RUG, SHELF_Y, TOY_MOUSE, WINDOW, YARN, bedPos, bowlPos, bowlSprite, boxPos, isNight, litterPos, mousePos, roomCanvas, yarnPos,
} from './room'
import { FLOOR_Y, ROOM_W, inLitterBox, view, type Game, type Mess } from './game'

const FW = 44
const FH = 32 + PAD // frames have headroom for hats
const SLEEP_LIFT = 2 // sleeping Mallow sinks into the cushion

export { ROOM_W, ROOM_H }

function catBox(g: Game) {
  const v = view(g)
  const lift = v.anim === 'sleep' ? SLEEP_LIFT : v.lift
  return { v, left: Math.round(v.x) - FW / 2, top: FLOOR_Y - FH - lift }
}

const frameIndex = (v: ReturnType<typeof view>) => Math.floor(v.t * animFps(v.anim))

export function drawScene(ctx: CanvasRenderingContext2D, g: Game, S: number) {
  ctx.imageSmoothingEnabled = false
  const bookDown = g.messes.some((m) => m.kind === 'book')
  ctx.drawImage(roomCanvas(g.decor, bookDown), 0, 0, ROOM_W * S, ROOM_H * S)
  if (g.cat.mode === 'watch' && !isNight()) drawBirds(ctx, g.cat.modeT, S)
  const { bed: BED, front: BED_FRONT } = bedSprites(g.decor)

  const { v, left, top } = catBox(g)
  const i = frameIndex(v)
  const bed = bedPos()
  const bowl = bowlPos()
  const litter = litterPos()
  const playing = v.anim === 'play'
  const nudge = playing ? [0, 2, 1, 2][i % 4] : 0 // the toy rolls a little when the paw swipes it
  const withMouse = !!g.mouse
  const yarn = yarnPos(playing && !withMouse ? nudge : 0)
  const inToyBox = g.cat.mode === 'box'
  const hasBox = g.owned.includes('box')
  const eating = v.anim === 'eat'
  const asleep = v.anim === 'sleep'
  const inBox = inLitterBox(g)

  // behind the cat
  drawSprite(ctx, BED, bed.x * S, bed.y * S, S)
  // the box rocks a little while Mallow digs around inside
  const rock = inBox && g.cat.modeT > 1 && Math.floor(g.time * 8) % 2 ? 1 : 0
  drawSprite(ctx, LITTER, (litter.x + rock) * S, litter.y * S, S)
  if (inBox) {
    // two eyes peeking out of the dark doorway, blinking now and then
    const blink = Math.floor(g.time * 10) % 30 === 0
    if (!blink) {
      const d = LITTER_DOOR
      drawSprite(ctx, LITTER_EYES, (litter.x + rock + d.x + 2) * S, (litter.y + d.y + 3) * S, S)
    }
  }
  if (g.litter > 0) {
    // stink lines drift up from a box that needs scooping
    const st = g.litter >= 2 ? STINK : STINK_LIGHT
    const bob = Math.floor(g.time * 2) % 2
    drawSprite(ctx, st, (litter.x + 10) * S, (litter.y - st.h - 1 - bob) * S, S)
  }
  if (!eating) drawSprite(ctx, bowlSprite(g.bowl), bowl.x * S, bowl.y * S, S)
  if (!playing || withMouse) drawSprite(ctx, YARN, yarn.x * S, yarn.y * S, S)
  if (hasBox) drawSprite(ctx, BOX, boxPos().x * S, boxPos().y * S, S)
  if (g.mouse && !playing) {
    const m = mousePos(g.mouse.x, 0)
    drawSprite(ctx, TOY_MOUSE, m.x * S, m.y * S, S, g.mouse.tx < g.mouse.x)
  }

  // soft floor shadow (not when curled up in bed)
  if (!asleep && !inBox && !inToyBox) {
    const w = v.anim === 'walk' || v.anim === 'run' || v.anim === 'jump' ? 34 : 28
    const cx = Math.round(v.x) + (v.flip ? 1 : -1)
    ctx.fillStyle = Math.abs(cx - RUG.x) < RUG.rx - 6 ? ROOM.rugEdge : ROOM.shadow
    ctx.fillRect((cx - w / 2) * S, (FLOOR_Y - 1) * S, w * S, S)
    ctx.fillRect((cx - w / 2 + 3) * S, FLOOR_Y * S, (w - 6) * S, S)
  }

  // inside the litter box Mallow is hidden; only the eyes show
  if (!inBox) drawSprite(ctx, catFrame(v.anim, i, v.face, g.outfit), left * S, top * S, S, v.flip)

  // in front of the cat
  for (const m of g.messes) {
    const r = messRect(g, m)
    drawSprite(ctx, m.kind === 'book' ? BOOK_FALLEN : HAIRBALL, r.x * S, r.y * S, S)
  }
  if (asleep) drawSprite(ctx, BED_FRONT, bed.x * S, bed.y * S, S)
  if (eating) drawSprite(ctx, bowlSprite(g.bowl), bowl.x * S, bowl.y * S, S)
  if (playing && !withMouse) drawSprite(ctx, YARN, yarn.x * S, yarn.y * S, S)
  if (playing && g.mouse) {
    const m = mousePos(g.mouse.x, nudge)
    drawSprite(ctx, TOY_MOUSE, m.x * S, m.y * S, S)
  }
  if (inToyBox) drawSprite(ctx, BOX_FRONT, boxPos().x * S, (boxPos().y + BOX.h - BOX_FRONT.h) * S, S)
  drawChaseToy(ctx, g, S)
  if (g.cat.mode === 'brushed') {
    // long strokes down Mallow's side
    const stroke = Math.round((Math.sin(g.cat.modeT * 5) + 1) * 5)
    drawSprite(ctx, BRUSH, (left + 4 + stroke) * S, (top + PAD + 20) * S, S)
  }

  const markName = v.mark ?? animMark(v.anim)
  if (markName && !inBox) {
    const m = MARKS[markName]
    const h = headPos(v.anim, i)
    h.y += PAD - (g.outfit.hat ? 6 : 0) // float above a hat, too
    const mx = Math.min(h.x + 30, FW - 4)
    const bob = Math.floor(g.time * 2) % 2
    const x = v.flip ? FW - mx - m.w : mx
    drawSprite(ctx, m, (left + x) * S, (top + h.y - (v.anim === 'sleep' ? 9 : 4) - bob) * S, S)
  }
}

/** Two little birds at the window: one hopping on the sill, one flitting past. */
function drawBirds(ctx: CanvasRenderingContext2D, t: number, S: number) {
  const w = WINDOW
  const flap = Math.floor(t * 4) % 2
  const hop = Math.floor(t * 3) % 4 === 0 ? 1 : 0
  drawSprite(ctx, BIRD[0], (w.x + 9 + Math.round(Math.sin(t * 0.8) * 4)) * S, (w.y + w.h - BIRD[0].h - hop) * S, S)
  const fx = w.x + ((t * 10) % (w.w - 5))
  drawSprite(ctx, BIRD[flap], Math.round(fx) * S, (w.y + 8 + Math.round(Math.sin(t * 3) * 2)) * S, S)
}

/** Where a mess sits (a book falls from the shelf first). */
function messRect(g: Game, m: Mess) {
  const s = m.kind === 'book' ? BOOK_FALLEN : HAIRBALL
  const x = Math.round(m.x - s.w / 2)
  const floorY = FLOOR_Y + 2 - s.h
  const k = Math.min(1, (g.time - m.at) / 0.4)
  const y = m.kind === 'book' ? Math.round(SHELF_Y - 11 + (floorY - SHELF_Y + 11) * k * k) : floorY
  return { x, y, w: s.w, h: s.h }
}

/** Which mess (if any) a tap at room pixel (lx, ly) lands on. */
export function messAt(g: Game, lx: number, ly: number) {
  return g.messes.findIndex((m) => {
    const r = messRect(g, m)
    return lx >= r.x - 3 && lx <= r.x + r.w + 3 && ly >= r.y - 4 && ly <= r.y + r.h + 3
  })
}

/** The laser dot or the feather on its string, wherever the player is pointing. */
function drawChaseToy(ctx: CanvasRenderingContext2D, g: Game, S: number) {
  const ch = g.chase
  if (!ch || !ch.has) return
  const x = Math.round(ch.x)
  const y = Math.round(ch.y)
  if (ch.kind === 'laser') {
    if (Math.floor(g.time * 12) % 7 === 0) return // a little flicker
    drawSprite(ctx, LASER_DOT, (x - 2) * S, (y - 1) * S, S)
    return
  }
  // string from the top of the room down to the feather, which sways a little
  const sway = Math.round(Math.sin(g.time * 5))
  const top = y - FEATHER.h
  ctx.fillStyle = ROOM.outline
  ctx.fillRect(x * S, 0, S, Math.max(0, top + 1) * S)
  drawSprite(ctx, FEATHER, (x - 3 + sway) * S, top * S, S)
}

/** Where a speech bubble should point: just above Mallow's head, in room pixels. */
export function bubbleAnchor(g: Game) {
  if (inLitterBox(g)) return { x: litterPos().x + LITTER.w / 2, y: litterPos().y - 2 }
  const { v, top } = catBox(g)
  const h = headPos(v.anim, frameIndex(v))
  h.y += PAD - (g.outfit.hat ? 6 : 0)
  return { x: v.x, y: top + h.y - 2 }
}

/** Pixel-accurate hit test against the cat's current frame (with a 1px grace border). */
export function hitsCat(g: Game, lx: number, ly: number) {
  if (inLitterBox(g) || g.chase) return false // privacy, or the pointer is busy being a toy
  const { v, left, top } = catBox(g)
  const s = catFrame(v.anim, frameIndex(v), v.face, g.outfit)
  for (let dy = -1; dy <= 1; dy++)
    for (let dx = -1; dx <= 1; dx++) {
      let x = Math.floor(lx - left) + dx
      const y = Math.floor(ly - top) + dy
      if (v.flip) x = s.w - 1 - x
      if (x >= 0 && y >= 0 && x < s.w && y < s.h && s.px[y * s.w + x] !== 0) return true
    }
  return false
}
