import { KEY } from './palette'

export type Sprite = { w: number; h: number; px: Uint8Array }

// '_' in a stamp means "leave the pixel underneath alone".
const KEEP = 255

function parse(rows: string[]): Sprite {
  const h = rows.length
  const w = rows[0].length
  const px = new Uint8Array(w * h)
  rows.forEach((row, y) => {
    if (row.length !== w) throw new Error(`sprite row ${y} is ${row.length} wide, expected ${w}`)
    for (let x = 0; x < w; x++) {
      const i = row[x] === '_' ? KEEP : KEY[row[x]]
      if (i === undefined) throw new Error(`unknown sprite char "${row[x]}"`)
      px[y * w + x] = i
    }
  })
  return { w, h, px }
}

const mirror = (rows: string[]) => rows.map((r) => [...r].reverse().join(''))

function stamp(target: Sprite, s: Sprite, ox: number, oy: number) {
  for (let y = 0; y < s.h; y++)
    for (let x = 0; x < s.w; x++) {
      const v = s.px[y * s.w + x]
      if (v !== KEEP) target.px[(oy + y) * target.w + ox + x] = v
    }
}

// 38x32, sitting, facing forward. Face left blank: expressions stamp eyes + mouth on.
export const BODY_SIT = parse([
  '......................................',
  '........oo....................oo......',
  '.......oDDo.........oo.......oDDo.....',
  '.......oDpDo.......oDo......oDpDo.....',
  '......oDppDDo.....oDDo.....oDDppDo....',
  '......oDpppDDooooooDDooooooDDpppDo....',
  '......oDppDDDMMDDDDDDDDDDDDDDDppDo....',
  '.....oDDDpDDMDDDDDDDDDDDDDDDDDpDDDo...',
  '.....oDDDDDDDDDDDDDDDDDDDDDDDDDDDDo...',
  '....oDDDDDDDDDDDDDDDCCDDDDDDDDDDDDDo..',
  '....oDDDDDDDDDDDDDCDCCCCDDDDDDDDDDDo..',
  '....oDDDDDDDDDDDDCCCCCCDDDDDDDDDDDDo..',
  '....oDDDDDDDDDDDDCCCCCCCCCCCCCCCCCco..',
  '....oMDDDDCCCCCCCCCCCCCCCCCCCCCCCCco..',
  '....ocCCCCCCCCCCCCCCCCCCCCCCCCCCCCco..',
  '.oo.ocCbbCCCCCCCCCCCCCCCCCCCCCbbCCco..',
  'oCCoocCbbCCCCCCCCCCCCCCCCCCCCCbbCCco..',
  'oCLoocCCCCCCCCCCCCCCCCCCCCCCCCCCCCco..',
  'oLMD.ocCCCCCCCCCCCCCCCCCCCCCCCCCCco...',
  'oMDDo.oocCCCCCCCooCCCCooCCCCCCCcoo....',
  'oDDDDo..okkkkkkoKKooooKKokkkkkko......',
  '.oDDDDDo.oDDCCCCooCooCooCCCCDDo.......',
  'oDDDDDDDDoDDDCCCCCossoCCCCCDDDo.......',
  'oMDDDDDDDoDDDCCCCCowsoCCCCCDDDo.......',
  'oDDDDDDDDoDDDDCCCCCooCCCCCDDDDo.......',
  '.oDDDDDDDoDDDDDCCCCCCCCCCDDDDDo.......',
  '.oDDDDDDDoDDDDDoCCCCCCCCoDDDDDo.......',
  '..oDDDDDDoDDDDDoCCCccCCCoDDDDDo.......',
  '...oDDDDDoDDDDDoCCCooCCCoDDDDDo.......',
  '....ooooooMDDDoCCCCooCCCCoDDDMo.......',
  '..........ooooooCcCCooCCcCoooo........',
  '...............oooooooooo.............',
])

// ---- face parts. Eyes sit at x=11 (left) and x=23 (right); mouth at x=17, y=16 (its first row is the nose).
const EYE_OPEN = ['_eeee_', 'ewwree', 'ewrrre', 'errrre', 'eRRRwe', '_eeee_'] // y=11
const EYE_WIDE = ['_eeee_', 'ewwree', 'ewwrre', 'errrre', 'errrre', 'eRRRwe', '_eeee_'] // y=10
const EYE_SPARKLE = ['_eeee_', 'ewwrwe', 'ewwrre', 'errrre', 'errrwe', 'eRwRRe', '_eeee_'] // y=10
const EYE_ARC = ['______', '______', '__oo__', '_o__o_', 'o____o', '______'] // closed ^, y=11
const EYE_SHUT = ['______', '______', '______', 'o____o', '_oooo_', '______'] // closed u, y=11
const EYE_GRUMPY = ['______', 'oo____', '__ooo_', 'eeeeee', 'errrre', 'eRRwRe', '_eeee_'] // y=10

const MOUTH_SMILE = ['__pp__', '_o__o_', '__oo__']
const MOUTH_OPEN = ['__pp__', '_ommo_', '_oooo_']
const MOUTH_WIDE = ['__pp__', 'ommmmo', '_oooo_']
const MOUTH_DOT = ['__pp__', '__oo__', '______']
const MOUTH_FROWN = ['__pp__', '__oo__', '_o__o_']
const MOUTH_BLEP = ['__pp__', '_o__o_', '__mm__']

export type Expression = 'neutral' | 'happy' | 'curious' | 'sleepy' | 'grumpy' | 'excited' | 'blep'
export const EXPRESSIONS: Expression[] = ['neutral', 'happy', 'curious', 'sleepy', 'grumpy', 'excited', 'blep']

type Face = { eyes: string[]; eyeY: number; mirrorRight?: boolean; mouth: string[] }
const FACES: Record<Expression, Face> = {
  neutral: { eyes: EYE_OPEN, eyeY: 11, mouth: MOUTH_SMILE },
  happy: { eyes: EYE_ARC, eyeY: 11, mouth: MOUTH_OPEN },
  curious: { eyes: EYE_WIDE, eyeY: 10, mouth: MOUTH_DOT },
  sleepy: { eyes: EYE_SHUT, eyeY: 11, mouth: MOUTH_DOT },
  grumpy: { eyes: EYE_GRUMPY, eyeY: 10, mirrorRight: true, mouth: MOUTH_FROWN },
  excited: { eyes: EYE_SPARKLE, eyeY: 10, mouth: MOUTH_WIDE },
  blep: { eyes: EYE_OPEN, eyeY: 11, mouth: MOUTH_BLEP },
}

// Offset of the face on a body frame, so other poses can reuse the same face parts.
export type FaceAnchor = { x: number; y: number }

const composed = new Map<string, Sprite>()

/** Body + face for an expression. Cached per (key, expr), so the same object comes back every time. */
export function withFace(body: Sprite, expr: Expression, anchor: FaceAnchor = { x: 0, y: 0 }, key = 'sit'): Sprite {
  const id = `${key}:${expr}`
  let s = composed.get(id)
  if (s) return s
  const f = FACES[expr]
  s = { w: body.w, h: body.h, px: body.px.slice() }
  stamp(s, parse(f.eyes), 11 + anchor.x, f.eyeY + anchor.y)
  stamp(s, parse(f.mirrorRight ? mirror(f.eyes) : f.eyes), 23 + anchor.x, f.eyeY + anchor.y)
  stamp(s, parse(f.mouth), 17 + anchor.x, 16 + anchor.y)
  composed.set(id, s)
  return s
}

// ---- small mood marks drawn beside the head, like the doodles on the sheet
export const MARKS: Partial<Record<Expression, Sprite>> = {
  happy: parse(['.oo.oo.', 'ommommo', 'ommmmmo', '.ommmo.', '..omo..', '...o...']),
  curious: parse(['.ooo.', 'o...o', '...o.', '..o..', '..o..', '.....', '..o..']),
  sleepy: parse(['....oooo', '......o.', '.....o..', '....oooo', 'oo......', '.o......', '.oo.....']),
  grumpy: parse(['.m.m.', 'mm.mm', '.....', 'mm.mm', '.m.m.']),
  excited: parse(['..R..', '..R..', 'RRwRR', '..R..', '..R..']),
}
