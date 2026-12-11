// Room decor: wallpaper, floor, rug, curtains, fairy lights, bed, plant and wall art.
// Each choice feeds a Theme that room.ts paints from.
import { KEY, PALETTE, ROOM } from './palette'
import { BED, BED_FRONT, PLANT, parse, type Sprite } from './sprites'

export type DecorSlot = 'wall' | 'floor' | 'rug' | 'curtain' | 'lights' | 'bed' | 'plant' | 'art'
export const DECOR_SLOTS: { id: DecorSlot; name: string }[] = [
  { id: 'wall', name: 'Wallpaper' },
  { id: 'floor', name: 'Floor' },
  { id: 'rug', name: 'Rug' },
  { id: 'curtain', name: 'Curtains' },
  { id: 'lights', name: 'Lights' },
  { id: 'bed', name: 'Bed' },
  { id: 'plant', name: 'Plant' },
  { id: 'art', name: 'Wall art' },
]
export type Decor = Partial<Record<DecorSlot, string>>

type Wall = { wall: string; stripe: string; stripe2?: string; wainscot: string; trim: string; panel: string; pattern: 'stripes' | 'dots' | 'checks' | 'hearts' | 'stars' }
type Floor = { floor: string; seam: string; tile?: string }
type Rug = { main: string; inner: string; edge: string; heart?: boolean } | null
export type Art = 'none' | 'mallow' | 'fish' | 'sunset'

export type DecorItem = {
  id: string
  slot: DecorSlot
  name: string
  price: number
  level?: number
  wall?: Wall
  floor?: Floor
  rug?: Rug
  curtain?: [string, string]
  lights?: string[] | null
  bed?: [string, string, string]
  plant?: Sprite | null
  art?: Art
}

const POT = [
  '...oooooooooooo.....',
  '...oPPPPPPPPPPo.....',
  '...oQQQQQQQQQQo.....',
  '....oPPPPPPPPo......',
  '....oPPPPPPPPo......',
  '....oPPPPPPPQo......',
  '.....oQQQQQQo.......',
  '......oooooo........',
]
const CACTUS = parse([
  '........ooo.........',
  '.......ommmo........',
  '.......oHGGo........',
  '.......oHGGo...oo...',
  '..oo...oHgGo..oHGo..',
  '.oHGo..oHGGo..oHGo..',
  '.oHGo..oHGgo..oHGo..',
  '.oHGGooHGGGooGHGo...',
  '..oGGGGHGgGGGGGo....',
  '...ooooHGGGoooo.....',
  '.......oHGgo........',
  '.......oHGGo........',
  ...POT,
])
const TULIPS = parse([
  '........o.o.........',
  '.......omomo........',
  '.......ommmo..o.o...',
  '..o.o..ommmo.oJoJo..',
  '.oAoAo..ooo..oJJJo..',
  '.oAAAo...g...oJJJo..',
  '.oAAAo...g....ooo...',
  '..ooo....g.....g....',
  '...g....Gg.G...g....',
  '...g.G.G.gG....g.G..',
  '...gG....g....GgG...',
  '...g.....g...G.g....',
  '...g.....g.....g....',
  ...POT,
])

const wall = (id: string, name: string, price: number, w: Wall, level?: number): DecorItem => ({ id, slot: 'wall', name, price, wall: w, level })
const CREAM: Wall = { wall: ROOM.wall, stripe: ROOM.wallStripe, wainscot: ROOM.wainscot, trim: ROOM.trim, panel: ROOM.wallStripe, pattern: 'stripes' }

export const DECOR: DecorItem[] = [
  wall('wall-cream', 'Cream stripes', 0, CREAM),
  wall('wall-blush', 'Blush dots', 25, { wall: '#f3d6d6', stripe: '#e6b3b9', wainscot: '#e2c0bf', trim: '#c48a8f', panel: '#d7aeb0', pattern: 'dots' }),
  wall('wall-mint', 'Mint stripes', 25, { wall: '#d6eadb', stripe: '#c0dcc7', wainscot: '#bfd6c4', trim: '#7fa58b', panel: '#aac8b2', pattern: 'stripes' }),
  wall('wall-lemon', 'Lemon gingham', 30, { wall: '#f6ecc8', stripe: '#ecdba4', stripe2: '#e0c97e', wainscot: '#e2d0a2', trim: '#b99a5a', panel: '#d2bd86', pattern: 'checks' }),
  wall('wall-lilac', 'Lilac hearts', 30, { wall: '#e6ddf2', stripe: '#c9b6e4', wainscot: '#d2c6e3', trim: '#9886b8', panel: '#bcaed6', pattern: 'hearts' }),
  wall('wall-night', 'Starry night', 45, { wall: '#3f4670', stripe: '#f6e7b0', wainscot: '#353b5e', trim: '#272c48', panel: '#2c3152', pattern: 'stars' }, 3),

  { id: 'floor-oak', slot: 'floor', name: 'Oak planks', price: 0, floor: { floor: ROOM.floor, seam: ROOM.floorSeam } },
  { id: 'floor-honey', slot: 'floor', name: 'Honey planks', price: 20, floor: { floor: '#d9b48a', seam: '#c29b70' } },
  { id: 'floor-walnut', slot: 'floor', name: 'Walnut planks', price: 25, floor: { floor: '#8e6447', seam: '#74503a' } },
  { id: 'floor-tiles', slot: 'floor', name: 'Checker tiles', price: 30, floor: { floor: '#efe3d0', seam: '#c4ab92', tile: '#d9c4ad' } },

  { id: 'rug-meadow', slot: 'rug', name: 'Meadow rug', price: 0, rug: { main: ROOM.rug, inner: ROOM.rugInner, edge: ROOM.rugEdge } },
  { id: 'rug-rose', slot: 'rug', name: 'Rose rug', price: 15, rug: { main: '#e8a1b3', inner: '#f4c4d0', edge: '#c97a8f' } },
  { id: 'rug-ocean', slot: 'rug', name: 'Ocean rug', price: 15, rug: { main: '#86b6d9', inner: '#b2d3ea', edge: '#5e93bd' } },
  { id: 'rug-sunny', slot: 'rug', name: 'Sunny rug', price: 15, rug: { main: '#efcf6e', inner: '#f7e3a1', edge: '#cda740' } },
  { id: 'rug-heart', slot: 'rug', name: 'Heart rug', price: 30, level: 2, rug: { main: '#e8a1b3', inner: '#f4c4d0', edge: '#c97a8f', heart: true } },
  { id: 'rug-none', slot: 'rug', name: 'Bare floor', price: 0, rug: null },

  { id: 'curtain-rose', slot: 'curtain', name: 'Rose curtains', price: 0, curtain: [ROOM.curtain, ROOM.curtainFold] },
  { id: 'curtain-sage', slot: 'curtain', name: 'Sage curtains', price: 15, curtain: ['#a9c4a0', '#8aa883'] },
  { id: 'curtain-denim', slot: 'curtain', name: 'Denim curtains', price: 15, curtain: ['#8fb0d6', '#6f92bd'] },
  { id: 'curtain-butter', slot: 'curtain', name: 'Butter curtains', price: 15, curtain: ['#f2d98e', '#d9bd6c'] },
  { id: 'curtain-lavender', slot: 'curtain', name: 'Lavender curtains', price: 15, curtain: ['#c3b0e0', '#a492c7'] },

  { id: 'lights-party', slot: 'lights', name: 'Party lights', price: 0, lights: ROOM.bulbs },
  { id: 'lights-warm', slot: 'lights', name: 'Warm glow', price: 10, lights: ['#f6d58a', '#f9e3a8', '#f6d58a'] },
  { id: 'lights-pink', slot: 'lights', name: 'Pink lights', price: 10, lights: ['#f2a7a5', '#f7c6d6', '#e88fa6'] },
  { id: 'lights-off', slot: 'lights', name: 'No lights', price: 0, lights: null },

  { id: 'bed-lavender', slot: 'bed', name: 'Lavender bed', price: 0, bed: ['#a892ce', '#806aaa', '#cdbee8'] },
  { id: 'bed-peach', slot: 'bed', name: 'Peach bed', price: 25, bed: ['#f0a98c', '#d0846a', '#f8cdb9'] },
  { id: 'bed-mint', slot: 'bed', name: 'Mint bed', price: 25, bed: ['#9cd3b9', '#71b096', '#c6ead9'] },
  { id: 'bed-sky', slot: 'bed', name: 'Sky bed', price: 25, bed: ['#9ec3e6', '#7299c4', '#c9def2'] },
  { id: 'bed-rose', slot: 'bed', name: 'Rose bed', price: 25, bed: ['#e99aae', '#c87489', '#f6c6d2'] },

  { id: 'plant-snake', slot: 'plant', name: 'Snake plant', price: 0, plant: PLANT },
  { id: 'plant-cactus', slot: 'plant', name: 'Little cactus', price: 20, plant: CACTUS },
  { id: 'plant-tulips', slot: 'plant', name: 'Tulips', price: 25, plant: TULIPS },
  { id: 'plant-none', slot: 'plant', name: 'No plant', price: 0, plant: null },

  { id: 'art-none', slot: 'art', name: 'Bare wall', price: 0, art: 'none' },
  { id: 'art-fish', slot: 'art', name: 'Fish print', price: 20, art: 'fish' },
  { id: 'art-sunset', slot: 'art', name: 'Sunset painting', price: 25, art: 'sunset' },
  { id: 'art-mallow', slot: 'art', name: 'Mallow portrait', price: 35, level: 2, art: 'mallow' },
]
export const decorById = (id: string) => DECOR.find((d) => d.id === id)
/** The first item in each slot is what the room starts with. */
export const DEFAULT_DECOR: Record<DecorSlot, string> = Object.fromEntries(
  DECOR_SLOTS.map(({ id }) => [id, DECOR.find((d) => d.slot === id)!.id]),
) as Record<DecorSlot, string>
/** Free choices (the defaults, "none" options) never need buying. */
export const isFree = (d: DecorItem) => d.price === 0 && !d.level

export type Theme = {
  wall: Wall
  floor: Floor
  rug: Rug
  curtain: [string, string]
  lights: string[] | null
  plant: Sprite | null
  art: Art
}
export function themeOf(decor: Decor): Theme {
  const d = (slot: DecorSlot) => decorById(decor[slot] ?? DEFAULT_DECOR[slot]) ?? decorById(DEFAULT_DECOR[slot])!
  return {
    wall: d('wall').wall ?? CREAM,
    floor: d('floor').floor!,
    rug: d('rug').rug ?? null,
    curtain: d('curtain').curtain!,
    lights: d('lights').lights ?? null,
    plant: d('plant').plant ?? null,
    art: d('art').art ?? 'none',
  }
}

export const decorKey = (decor: Decor) => DECOR_SLOTS.map(({ id }) => decor[id] ?? '').join('|')

// ---- the bed, recolored
const addColor = (hex: string) => PALETTE.push(hex) - 1
const beds = new Map<string, { bed: Sprite; front: Sprite }>()
export function bedSprites(decor: Decor) {
  const id = decor.bed ?? DEFAULT_DECOR.bed
  let b = beds.get(id)
  if (b) return b
  const colors = decorById(id)?.bed
  if (!colors || id === DEFAULT_DECOR.bed) b = { bed: BED, front: BED_FRONT }
  else {
    const map = new Map([[KEY.U, addColor(colors[0])], [KEY.u, addColor(colors[1])], [KEY.V, addColor(colors[2])]])
    const recolor = (s: Sprite) => ({ w: s.w, h: s.h, px: s.px.map((v) => map.get(v) ?? v) })
    b = { bed: recolor(BED), front: recolor(BED_FRONT) }
  }
  beds.set(id, b)
  return b
}
