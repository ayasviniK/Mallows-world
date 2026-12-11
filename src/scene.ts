// Draws one frame of the room with Mallow in it, and answers "did that tap hit the cat?".
import { LITTER_DOOR, LITTER_EYES, MARKS, STINK, STINK_LIGHT, animFps, animMark, frameSprite, headPos } from './sprites'
import { drawSprite } from './render'
import { ROOM } from './palette'
import {
  BED, BED_FRONT, LITTER, ROOM_H, RUG, YARN, bedPos, bowlPos, bowlSprite, litterPos, roomCanvas, yarnPos,
} from './room'
import { FLOOR_Y, ROOM_W, inLitterBox, view, type Game } from './game'

const FW = 44
const FH = 32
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
  ctx.drawImage(roomCanvas(), 0, 0, ROOM_W * S, ROOM_H * S)

  const { v, left, top } = catBox(g)
  const i = frameIndex(v)
  const bed = bedPos()
  const bowl = bowlPos()
  const litter = litterPos()
  const playing = v.anim === 'play'
  // yarn rolls a little when the paw swipes it
  const yarn = yarnPos(playing ? [0, 2, 1, 2][i % 4] : 0)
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
  if (!playing) drawSprite(ctx, YARN, yarn.x * S, yarn.y * S, S)

  // soft floor shadow (not when curled up in bed)
  if (!asleep && !inBox) {
    const w = v.anim === 'walk' || v.anim === 'run' || v.anim === 'jump' ? 34 : 28
    const cx = Math.round(v.x) + (v.flip ? 1 : -1)
    ctx.fillStyle = Math.abs(cx - RUG.x) < RUG.rx - 6 ? ROOM.rugEdge : ROOM.shadow
    ctx.fillRect((cx - w / 2) * S, (FLOOR_Y - 1) * S, w * S, S)
    ctx.fillRect((cx - w / 2 + 3) * S, FLOOR_Y * S, (w - 6) * S, S)
  }

  // inside the litter box Mallow is hidden; only the eyes show
  if (!inBox) drawSprite(ctx, frameSprite(v.anim, i, v.face), left * S, top * S, S, v.flip)

  // in front of the cat
  if (asleep) drawSprite(ctx, BED_FRONT, bed.x * S, bed.y * S, S)
  if (eating) drawSprite(ctx, bowlSprite(g.bowl), bowl.x * S, bowl.y * S, S)
  if (playing) drawSprite(ctx, YARN, yarn.x * S, yarn.y * S, S)

  const markName = v.mark ?? animMark(v.anim)
  if (markName && !inBox) {
    const m = MARKS[markName]
    const h = headPos(v.anim, i)
    const mx = Math.min(h.x + 30, FW - 4)
    const bob = Math.floor(g.time * 2) % 2
    const x = v.flip ? FW - mx - m.w : mx
    drawSprite(ctx, m, (left + x) * S, (top + h.y - (v.anim === 'sleep' ? 9 : 4) - bob) * S, S)
  }
}

/** Where a speech bubble should point: just above Mallow's head, in room pixels. */
export function bubbleAnchor(g: Game) {
  if (inLitterBox(g)) return { x: litterPos().x + LITTER.w / 2, y: litterPos().y - 2 }
  const { v, top } = catBox(g)
  const h = headPos(v.anim, frameIndex(v))
  return { x: v.x, y: top + h.y - 2 }
}

/** Pixel-accurate hit test against the cat's current frame (with a 1px grace border). */
export function hitsCat(g: Game, lx: number, ly: number) {
  if (inLitterBox(g)) return false // give Mallow some privacy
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
