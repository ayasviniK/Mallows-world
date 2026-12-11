// Mallow's wardrobe: hats, glasses, neckwear, clothes, collar colors and coat colors.
// Head items are stamped onto the head, so they follow every pose. Neckwear hangs from the chin
// (which always sits on the collar). Clothes recolor the fur inside each pose's torso box.
import { KEY, PALETTE } from './palette'
import { ANIMS, BODY_KIND, headWith, parse, stamp, type AnimName, type FaceName, type Frame, type Sprite } from './sprites'

/** Extra rows above every frame so tall hats (crown, frog) aren't cut off. */
export const PAD = 8

const addColor = (hex: string) => PALETTE.push(hex) - 1
const key = (ch: string, hex: string) => (KEY[ch] = addColor(hex))

// item colors, usable in the grids below
key('1', '#e889a3') // knit pink
key('2', '#f7c0cf') // knit light
key('5', '#5b8fd1') // denim blue
key('6', '#3d679f') // denim dark
key('9', '#84c46c') // frog green
key('+', '#5c9a4c') // frog dark
key('*', '#d4bb8a') // bucket tan
key('=', '#a88f62') // tan dark
key('#', '#6fa57f') // sweater green
key('%', '#f0e3c8') // sweater cream
key('&', '#4f8060') // sweater dark
key('@', '#d9534f') // red
key('$', '#a33a3a') // red dark
key('^', '#3f9aa0') // harness teal
key('~', '#2c7177') // harness dark
key('!', '#2b2f3a') // dark lens
key('?', '#6e7a96') // lens shine

export type Slot = 'hat' | 'eyes' | 'neck' | 'body' | 'collar' | 'coat'
export const SLOTS: { id: Slot; name: string }[] = [
  { id: 'hat', name: 'Hats' },
  { id: 'eyes', name: 'Glasses' },
  { id: 'neck', name: 'Neck' },
  { id: 'body', name: 'Clothes' },
  { id: 'collar', name: 'Collar' },
  { id: 'coat', name: 'Coat' },
]
export type Outfit = Partial<Record<Slot, string>>

/** An overlay placed relative to the head's top-left corner. */
type Overlay = { rows: string[]; x: number; y: number }
const ov = (x: number, y: number, rows: string[]): Overlay => ({ x, y, rows })

const HATS: Record<string, Overlay> = {
  beanie: ov(7, -6, [
    '.......oooo.......',
    '......o2222o......',
    '......o2112o......',
    '....oooo11oooo....',
    '...o1111111111o...',
    '..o111111111111o..',
    '.o11111111111111o.',
    '.o11211111112111o.',
    'o1111111111111111o',
    'oooooooooooooooooo',
    'o2121212121212121o',
    'oooooooooooooooooo',
  ]),
  cap: ov(8, -4, [
    '......oooo......',
    '....oo5555oo....',
    '...o55566555o...',
    '..o5556666555o..',
    '..o5566666655o..',
    '.o555666666555o.',
    '.o555566665555o.',
    'oooooooooooooooo',
    'o66666666666666o',
    '.oooooooooooooo.',
  ]),
  frog: ov(5, -7, [
    '..oooo..........oooo..',
    '.owwwwo........owwwwo.',
    '.oweewo........oweewo.',
    '.o9ww9oooooooooo9ww9o.',
    'o99999999999999999999o',
    'o99999999999999999999o',
    'o99999999999999999999o',
    'o99bb999999999999bb99o',
    'o99999o99999999o99999o',
    'o999999oooooooo999999o',
    'o++++++++++++++++++++o',
    'oooooooooooooooooooooo',
  ]),
  flowers: ov(5, 1, [
    '.ooo.....ooo.....ooo.',
    'ommmo...oJJJo...oNNNo',
    'omwmooGooJwJooGooNwNo',
    'ommmogGgoJJJogGgoNNNo',
    '.ooo..o..ooo..o..ooo.',
  ]),
  crown: ov(10, -4, [
    'o....oo....o',
    'oo..oJJo..oo',
    'oJo.oJJo.oJo',
    'oJJooJJooJJo',
    'oJJJJJJJJJJo',
    'oJJmJJJJNJJo',
    'oJJJJmmJJJJo',
    'ojjjjjjjjjjo',
    'oooooooooooo',
  ]),
  bucket: ov(4, -3, [
    '.......oooooooooo.......',
    '......o**********o......',
    '.....o************o.....',
    '.....o************o.....',
    '.....o============o.....',
    '...oo**************oo...',
    '.oo******************oo.',
    'o**********************o',
    '.oooooooooooooooooooooo.',
  ]),
  ribbon: ov(21, 1, [
    'oo...oo',
    'o1o.o1o',
    'o11o11o',
    'o1o.o1o',
    'oo...oo',
  ]),
}

const LENS = ['.oooooo.', 'o......o', 'o......o', 'o......o', 'o......o', 'o......o', 'o......o', '.oooooo.']
const glasses = (lens: string[]) =>
  ov(1, 8, lens.map((r, y) => (y === 2 ? 'ooooo' : '.....') + r + (y === 2 ? 'oooo' : '....') + r + (y === 2 ? 'ooooo' : '.....')))
const EYES: Record<string, Overlay> = {
  round: glasses(LENS),
  shades: glasses(['.oooooo.', 'o??!!!!o', 'o?!!!!!o', 'o!!!!!!o', 'o!!!!!!o', 'o!!!!!!o', 'o!!!!!!o', '.oooooo.']),
  hearts: glasses(['.oo..oo.', 'ommoommo', 'obmmmmmo', 'ommmmmmo', '.ommmmo.', '..ommo..', '...oo...', '........']),
}

const NECKS: Record<string, Overlay> = {
  bandana: ov(9, 18, [
    'oooooooooooooo',
    'o555w5555w555o',
    '.o55555w5555o.',
    '..o5w555555o..',
    '...o5555w5o...',
    '....o5555o....',
    '.....o55o.....',
    '......oo......',
  ]),
  bowtie: ov(11, 18, [
    'oo.....oo',
    'o@oo.oo@o',
    'o@@@o@@@o',
    'o@oo.oo@o',
    'oo.....oo',
  ]),
  scarf: ov(3, 17, [
    'oooooooooooooooooooooooooo',
    'o@@ww@@ww@@ww@@ww@@ww@@wwo',
    'o@@ww@@ww@@ww@@ww@@ww@@wwo',
    'oooooooooooooooooo@@wwoooo',
    '.................o@@wwo...',
    '.................o@@wwo...',
    '.................o@@wwo...',
    '.................oooooo...',
  ]),
}

const COLLARS: Record<string, [string, string]> = {
  red: ['#c94b4b', '#ec8b8b'],
  pink: ['#e27fa0', '#f7bfd0'],
  sky: ['#4f8fcf', '#9cc6ec'],
  mint: ['#4fa283', '#9dd6bf'],
  gold: ['#b9892a', '#f2c14e'],
}
// fur indices: dark, shine, light, cream, cream shade
const FUR = [KEY.D, KEY.M, KEY.L, KEY.C, KEY.c]
const COATS: Record<string, string[]> = {
  ginger: ['#d98a4a', '#eaa96a', '#f1c592', '#fff4e6', '#f0dcc6'],
  snow: ['#dcd6d1', '#ece7e3', '#f4f0ec', '#ffffff', '#e8e0d8'],
  midnight: ['#3b3640', '#56505e', '#6e6778', '#ece6ef', '#d3cad8'],
  cocoa: ['#8a6248', '#a57d61', '#c49e82', '#f7ecdf', '#e6d5c3'],
}

/** Everything Mallow can wear, with prices. Coats unlock with bond level instead of coins. */
export type Wear = { id: string; slot: Slot; name: string; price: number; level?: number }
export const WEARS: Wear[] = [
  { id: 'beanie', slot: 'hat', name: 'Knit beanie', price: 15 },
  { id: 'cap', slot: 'hat', name: 'Denim cap', price: 15 },
  { id: 'ribbon', slot: 'hat', name: 'Ear ribbon', price: 10 },
  { id: 'flowers', slot: 'hat', name: 'Flower crown', price: 20 },
  { id: 'bucket', slot: 'hat', name: 'Bucket hat', price: 20 },
  { id: 'frog', slot: 'hat', name: 'Frog hat', price: 30 },
  { id: 'crown', slot: 'hat', name: 'Royal crown', price: 60, level: 3 },
  { id: 'round', slot: 'eyes', name: 'Round glasses', price: 12 },
  { id: 'shades', slot: 'eyes', name: 'Cool shades', price: 18 },
  { id: 'hearts', slot: 'eyes', name: 'Heart shades', price: 22 },
  { id: 'bandana', slot: 'neck', name: 'Bandana', price: 12 },
  { id: 'bowtie', slot: 'neck', name: 'Bow tie', price: 14 },
  { id: 'scarf', slot: 'neck', name: 'Striped scarf', price: 18 },
  { id: 'harness', slot: 'body', name: 'Adventure harness', price: 20 },
  { id: 'sweater', slot: 'body', name: 'Cozy sweater', price: 28 },
  { id: 'cape', slot: 'body', name: 'Hero cape', price: 35, level: 2 },
  ...Object.keys(COLLARS).map((id) => ({ id, slot: 'collar' as const, name: `${id[0].toUpperCase()}${id.slice(1)} collar`, price: 8 })),
  { id: 'ginger', slot: 'coat', name: 'Ginger', price: 0, level: 2 },
  { id: 'snow', slot: 'coat', name: 'Snow', price: 0, level: 3 },
  { id: 'midnight', slot: 'coat', name: 'Midnight', price: 0, level: 4 },
  { id: 'cocoa', slot: 'coat', name: 'Cocoa', price: 0, level: 5 },
]
export const wearById = (id: string) => WEARS.find((w) => w.id === id)

// ---- building frames
const parsed = new Map<Overlay, Sprite>()
const overlay = (o: Overlay) => {
  let s = parsed.get(o)
  if (!s) parsed.set(o, (s = parse(o.rows)))
  return s
}

const remaps = new Map<string, Uint8Array>()
/** A lookup table: palette index -> palette index, for collar and coat colors. */
function remapFor(outfit: Outfit): Uint8Array | null {
  const k = `${outfit.coat ?? ''}|${outfit.collar ?? ''}`
  if (k === '|') return null
  let t = remaps.get(k)
  if (t) return t
  t = new Uint8Array(256).map((_, i) => i)
  const coat = outfit.coat && COATS[outfit.coat]
  if (coat) FUR.forEach((idx, n) => (t![idx] = addColor(coat[n])))
  const collar = outfit.collar && COLLARS[outfit.collar]
  if (collar) {
    t[KEY.k] = addColor(collar[0])
    t[KEY.K] = addColor(collar[1])
  }
  remaps.set(k, t)
  return t
}

const isFur = (v: number) => FUR.includes(v)

/** The box inside a body pose that clothes cover. */
function torso(body: Sprite) {
  const kind = BODY_KIND.get(body) ?? 'sit'
  let y0 = 0
  while (y0 < body.h && body.px[y0 * body.w + 20] === 0) y0++
  if (kind === 'sit') return { kind, y0, x0: 13, x1: 33, top: y0 + 2, bottom: y0 + 8 }
  if (kind === 'side') return { kind, y0, x0: 6, x1: 37, top: y0 + 1, bottom: y0 + 9 }
  return { kind, y0, x0: 2, x1: 34, top: y0 + 1, bottom: y0 + 9 }
}

function dressBody(body: Sprite, item: string | undefined): { front: Sprite; back?: Sprite } {
  if (!item) return { front: body }
  const t = torso(body)
  const out: Sprite = { w: body.w, h: body.h, px: body.px.slice() }
  const at = (x: number, y: number) => y * out.w + x
  const furAt = (x: number, y: number) => x >= 0 && y >= 0 && x < out.w && y < out.h && isFur(out.px[at(x, y)])
  if (item === 'sweater') {
    for (let y = t.top; y <= t.bottom; y++)
      for (let x = t.x0; x <= t.x1; x++)
        if (furAt(x, y)) out.px[at(x, y)] = (y - t.top) % 3 === 2 ? KEY['%'] : x === t.x1 || !furAt(x + 1, y) ? KEY['&'] : KEY['#']
    return { front: out }
  }
  if (item === 'harness') {
    if (t.kind === 'sit') {
      for (const y of [t.y0 + 6, t.y0 + 7]) for (let x = t.x0; x <= t.x1; x++) if (furAt(x, y)) out.px[at(x, y)] = y === t.y0 + 6 ? KEY['^'] : KEY['~']
      out.px[at(22, t.y0 + 6)] = KEY.J
      out.px[at(23, t.y0 + 6)] = KEY.J
    } else {
      for (let y = t.top; y <= t.bottom; y++)
        for (const x of [9, 10]) if (furAt(x, y)) out.px[at(x, y)] = x === 9 ? KEY['^'] : KEY['~']
      out.px[at(9, t.top + 3)] = KEY.J
    }
    return { front: out }
  }
  if (item === 'cape') {
    if (t.kind !== 'sit') {
      // draped over the back
      for (let y = t.y0; y <= t.y0 + 5; y++)
        for (let x = 0; x <= t.x1; x++) {
          const v = out.px[at(x, y)]
          if (v === 0 || v === KEY.o || !furAt(x, y)) continue
          out.px[at(x, y)] = y === t.y0 + 5 ? (x % 2 ? KEY.$ : v) : KEY['@']
        }
      return { front: out }
    }
    // seen from the front, the cape flares out behind Mallow
    const back: Sprite = { w: body.w, h: body.h, px: new Uint8Array(body.w * body.h) }
    const inside = (x: number, y: number) => {
      const dy = y - t.y0
      return dy >= 1 && dy <= 12 && x >= 12 - (dy >> 1) && x <= 35 + (dy >> 1) && x < body.w
    }
    for (let y = 0; y < body.h; y++)
      for (let x = 0; x < body.w; x++) {
        if (!inside(x, y)) continue
        const edge = !inside(x - 1, y) || !inside(x + 1, y) || !inside(x, y + 1)
        back.px[at(x, y)] = edge ? KEY.o : x > 33 + ((y - t.y0) >> 1) ? KEY.$ : KEY['@']
      }
    return { front: body, back }
  }
  return { front: body }
}

function dressHead(head: Sprite, outfit: Outfit): Sprite {
  const out: Sprite = { w: head.w, h: head.h + PAD, px: new Uint8Array(head.w * (head.h + PAD)) }
  stamp(out, head, 0, PAD)
  const hat = outfit.hat && HATS[outfit.hat]
  const eyes = outfit.eyes && EYES[outfit.eyes]
  if (eyes) stamp(out, overlay(eyes), eyes.x, eyes.y + PAD)
  if (hat) stamp(out, overlay(hat), hat.x, hat.y + PAD)
  return out
}

const keyOf = (o: Outfit) => `${o.hat ?? ''},${o.eyes ?? ''},${o.neck ?? ''},${o.body ?? ''},${o.collar ?? ''},${o.coat ?? ''}`

function finish(s: Sprite, outfit: Outfit) {
  const t = remapFor(outfit)
  if (t) for (let i = 0; i < s.px.length; i++) s.px[i] = t[s.px[i]]
  return s
}

const cache = new Map<string, Sprite>()

/** One frame of Mallow, dressed. Frames are 44 x (32 + PAD), bottom-aligned with the undressed ones. */
export function catFrame(anim: AnimName, i: number, face: FaceName, outfit: Outfit): Sprite {
  const a = ANIMS[anim]
  i = ((i % a.frames.length) + a.frames.length) % a.frames.length
  const f: Frame = a.frames[i]
  let useFace = f.face ?? a.face ?? face
  if (anim === 'eat' && i % 2 === 1) useFace = 'chomp'
  const k = `${anim}:${i}:${useFace}:${keyOf(outfit)}`
  let s = cache.get(k)
  if (s) return s
  if (cache.size > 3000) cache.clear()

  const { front, back } = dressBody(f.body, outfit.body)
  const head = dressHead(headWith(useFace, !!f.blink), outfit)
  s = { w: f.body.w, h: f.body.h + PAD, px: new Uint8Array(f.body.w * (f.body.h + PAD)) }
  const dx = f.dx ?? 0
  if (back) stamp(s, back, dx, PAD)
  if (f.headOnTop) {
    stamp(s, front, dx, PAD)
    stamp(s, head, f.hx + dx, f.hy)
  } else {
    stamp(s, head, f.hx + dx, f.hy)
    stamp(s, front, dx, PAD)
  }
  const neck = outfit.neck && NECKS[outfit.neck]
  if (neck) stamp(s, overlay(neck), f.hx + dx + neck.x, f.hy + PAD + neck.y)
  cache.set(k, finish(s, outfit))
  return s
}

const portraits = new Map<string, Sprite>()
/** Mallow's head with hat and glasses, for the top bar. 32 x (20 + PAD). */
export function dressedPortrait(face: FaceName, outfit: Outfit): Sprite {
  const k = `${face}:${keyOf(outfit)}`
  let s = portraits.get(k)
  if (!s) portraits.set(k, (s = finish(dressHead(headWith(face, false), outfit), outfit)))
  return s
}
