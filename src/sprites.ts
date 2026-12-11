import { KEY } from './palette'

export type Sprite = { w: number; h: number; px: Uint8Array }

// '_' in a stamp means "leave the pixel underneath alone".
const KEEP = 255

/** Char grid -> palette indices. `top` re-adds blank rows that were trimmed off the top of the grid. */
export function parse(rows: string[], top = 0): Sprite {
  const w = rows[0].length
  const h = rows.length + top
  const px = new Uint8Array(w * h)
  rows.forEach((row, y) => {
    if (row.length !== w) throw new Error(`sprite row ${y} is ${row.length} wide, expected ${w}`)
    for (let x = 0; x < w; x++) {
      const i = row[x] === '_' ? KEEP : KEY[row[x]]
      if (i === undefined) throw new Error(`unknown sprite char "${row[x]}"`)
      px[(y + top) * w + x] = i
    }
  })
  return { w, h, px }
}

const mirror = (rows: string[]) => rows.map((r) => [...r].reverse().join(''))

export function stamp(target: Sprite, s: Sprite, ox: number, oy: number) {
  for (let y = 0; y < s.h; y++)
    for (let x = 0; x < s.w; x++) {
      const v = s.px[y * s.w + x]
      const ty = oy + y
      const tx = ox + x
      if (v !== KEEP && v !== 0 && tx >= 0 && ty >= 0 && tx < target.w && ty < target.h) target.px[ty * target.w + tx] = v
    }
}

// ============================================================================ grids
// Bodies are 44x32 frames; the head is placed on top (or under, for sitting poses
// where the collar should overlap the chin).

// licking a paw held under the chin (toe beans showing)
const GROOM = parse([
  '....oo......................................',
  '...oCCo.....................................',
  '...oCLo.....................................',
  '...oLMD.............oooooo..................',
  '...oMDDo...........oCCCCCCo.................',
  '...oDDDDo..okkkkkkooCpCpCpookkkkkko.........',
  '....oDDDDDo.oDDCCCCoCCbbCCoCCCCDDo..........',
  '...oDDDDDDDDoDDDCCCCooooooccoCDDDo..........',
  '...oMDDDDDDDoDDDCCCCCowsoocccoDDDo..........',
  '...oDDDDDDDDoDDDDCCCCCooCocccoDDDo..........',
  '....oDDDDDDDoDDDDDCCCCCCCCCCoDDDDo..........',
  '....oDDDDDDDoDDDDDoCCCCCCCCCoDDDDo..........',
  '.....oDDDDDDoDDDDDoCCCcCCCCCoDDDDo..........',
  '......oDDDDDoDDDDDoCCCoCCCCCoDDDDo..........',
  '.......ooooooMDDDoCCCCoCCCCCoDDDMo..........',
  '.............ooooooCcCooooooooooo...........',
  '..................ooooo.....................',
], 15)
// kneading: front paws take turns pressing
const KNEAD_A = parse([
  '....oo......................................',
  '...oCCo.....................................',
  '...oCLo.....................................',
  '...oLMD.....................................',
  '...oMDDo...........oo....oo.................',
  '...oDDDDo..okkkkkkoKKooooKKokkkkkko.........',
  '....oDDDDDo.oDDCCCCooCooCooCCCCDDo..........',
  '...oDDDDDDDDoDDDCCCCCossoCCCCCDDDo..........',
  '...oMDDDDDDDoDDDCCCCCowsoCCCCCDDDo..........',
  '...oDDDDDDDDoDDDDCCCCCooCCCCCDDDDo..........',
  '....oDDDDDDDoDDDDDoCCCcCCCCCDDDDDo..........',
  '....oDDDDDDDoDDDDDoCCCoCCCCoDDDDDo..........',
  '.....oDDDDDDoDDDDDCCCCocCCCoDDDDDo..........',
  '......oDDDDDoDDDDDoCcCCoCCCoDDDDDo..........',
  '.......ooooooMDDDoooooooCCCCoDDDMo..........',
  '.............ooooo.....ooCCcCoooo...........',
  '.......................ooooo................',
], 15)
const KNEAD_B = parse([
  '....oo......................................',
  '...oCCo.....................................',
  '...oCLo.....................................',
  '...oLMD.....................................',
  '...oMDDo...........oo....oo.................',
  '...oDDDDo..okkkkkkoKKooooKKokkkkkko.........',
  '....oDDDDDo.oDDCCCCooCooCooCCCCDDo..........',
  '...oDDDDDDDDoDDDCCCCCossoCCCCCDDDo..........',
  '...oMDDDDDDDoDDDCCCCCowsoCCCCCDDDo..........',
  '...oDDDDDDDDoDDDDCCCCCooCCCCCDDDDo..........',
  '....oDDDDDDDoDDDDDCCCCCcCCCoDDDDDo..........',
  '....oDDDDDDDoDDDDDoCCCCoCCCoDDDDDo..........',
  '.....oDDDDDDoDDDDDoCCCcoCCCCDDDDDo..........',
  '......oDDDDDoDDDDDoCCCoooCCcDDDDDo..........',
  '.......ooooooMDDDoCCCCoooooooDDDMo..........',
  '.............ooooooCcCC.....Coooo...........',
  '..................ooooo.....................',
], 15)

// 32x20 front-facing head, face left blank. Faces are stamped on (see FACES).
const HEAD = parse([
  '....oo....................oo....',
  '...oDDo.........oo.......oDDo...',
  '...oDpDo.......oDo......oDpDo...',
  '..oDppDDo.....oDDo.....oDDppDo..',
  '..oDpppDDooooooDDooooooDDpppDo..',
  '..oDppDDDMMDDDDDDDDDDDDDDDppDo..',
  '.oDDDpDDMDDDDDDDDDDDDDDDDDpDDDo.',
  '.oDDDDDDDDDDDDDDDDDDDDDDDDDDDDo.',
  'oDDDDDDDDDDDDDDDCCDDDDDDDDDDDDDo',
  'oDDDDDDDDDDDDDCDCCCCDDDDDDDDDDDo',
  'oDDDDDDDDDDDDCCCCCCDDDDDDDDDDDDo',
  'oDDDDDDDDDDDDCCCCCCCCCCCCCCCCCco',
  'oMDDDDCCCCCCCCCCCCCCCCCCCCCCCCco',
  'ocCCCCCCCCCCCCCCCCCCCCCCCCCCCCco',
  'ocCbbCCCCCCCCCCCCCCCCCCCCCbbCCco',
  'ocCbbCCCCCCCCCCCCCCCCCCCCCbbCCco',
  'ocCCCCCCCCCCCCCCCCCCCCCCCCCCCCco',
  '.ocCCCCCCCCCCCCCCCCCCCCCCCCCCco.',
  '..oocCCCCCCCCCCCCCCCCCCCCCCcoo..',
  '..oooooooooooooooooooooooooooo..',
], 0)

const SIT = parse([
  '....oo......................................',
  '...oCCo.....................................',
  '...oCLo.....................................',
  '...oLMD.....................................',
  '...oMDDo...........oo....oo.................',
  '...oDDDDo..okkkkkkoKKooooKKokkkkkko.........',
  '....oDDDDDo.oDDCCCCooCooCooCCCCDDo..........',
  '...oDDDDDDDDoDDDCCCCCossoCCCCCDDDo..........',
  '...oMDDDDDDDoDDDCCCCCowsoCCCCCDDDo..........',
  '...oDDDDDDDDoDDDDCCCCCooCCCCCDDDDo..........',
  '....oDDDDDDDoDDDDDCCCCCCCCCCDDDDDo..........',
  '....oDDDDDDDoDDDDDoCCCCCCCCoDDDDDo..........',
  '.....oDDDDDDoDDDDDoCCCccCCCoDDDDDo..........',
  '......oDDDDDoDDDDDoCCCooCCCoDDDDDo..........',
  '.......ooooooMDDDoCCCCooCCCCoDDDMo..........',
  '.............ooooooCcCCooCCcCoooo...........',
  '..................oooooooooo................',
], 15)

const PLAY_UP = parse([
  '.................................ooo........',
  '................................ocCco.......',
  '....oo.........................oCCCCCo......',
  '...oCCo........................oCCCCCo......',
  '...oCLo.......................oCCCCCCo......',
  '...oLMD......................oCCCCCCo.......',
  '...oMDDo...........oo....oo.oCCCCCoo........',
  '...oDDDDo..okkkkkkoKKooooKKooCCCCoo.........',
  '....oDDDDDo.oDDCCCCooCooCoooCCCCoo..........',
  '...oDDDDDDDDoDDDCCCCCossoCoCCCCCoo..........',
  '...oMDDDDDDDoDDDCCCCCowsooCCCCCoDo..........',
  '...oDDDDDDDDoDDDDCCCCCooCoCCCCoDDo..........',
  '....oDDDDDDDoDDDDDCCCCCCCoCCCoDDDo..........',
  '....oDDDDDDDoDDDDDoCCCCCCCoooDDDDo..........',
  '.....oDDDDDDoDDDDDoCCCcCCCCoDDDDDo..........',
  '......oDDDDDoDDDDDoCCCoCCCCoDDDDDo..........',
  '.......ooooooMDDDoCCCCoooooooDDDMo..........',
  '.............ooooooCcCCo.....oooo...........',
  '..................oooooo....................',
], 13)

const PLAY_SWIPE = parse([
  '....oo......................................',
  '...oCCo.....................................',
  '...oCLo.....................................',
  '...oLMD.............................ooo.....',
  '...oMDDo...........oo....oo........oCCCo....',
  '...oDDDDo..okkkkkkoKKooooKKokkkooooCCCCco...',
  '....oDDDDDo.oDDCCCCooCooCooCoooCCCCCCCCCo...',
  '...oDDDDDDDDoDDDCCCCCossoCooCCCCCCCCCCCco...',
  '...oMDDDDDDDoDDDCCCCCowsooCCCCCCCCCCCCCo....',
  '...oDDDDDDDDoDDDDCCCCCooCoCCCCCCCoooooo.....',
  '....oDDDDDDDoDDDDDCCCCCCCoCCCCoooo..........',
  '....oDDDDDDDoDDDDDoCCCCCCCooooDDDo..........',
  '.....oDDDDDDoDDDDDoCCCcCCCCoDDDDDo..........',
  '......oDDDDDoDDDDDoCCCoCCCCoDDDDDo..........',
  '.......ooooooMDDDoCCCCoooooooDDDMo..........',
  '.............ooooooCcCCo.....oooo...........',
  '..................oooooo....................',
], 15)

const PLAY_TAP = parse([
  '....oo......................................',
  '...oCCo.....................................',
  '...oCLo.....................................',
  '...oLMD.....................................',
  '...oMDDo...........oo....oo.................',
  '...oDDDDo..okkkkkkoKKooooKKokkkkkko.........',
  '....oDDDDDo.oDDCCCCooCooCooCCCCDDo..........',
  '...oDDDDDDDDoDDDCCCCCossoCooooDDDo..........',
  '...oMDDDDDDDoDDDCCCCCowsooCCCCooDo..........',
  '...oDDDDDDDDoDDDDCCCCCooCoCCCCCCoooo........',
  '....oDDDDDDDoDDDDDCCCCCCCoCCCCCCCCCCo.......',
  '....oDDDDDDDoDDDDDoCCCCCCCooCCCCCCCCCo......',
  '.....oDDDDDDoDDDDDoCCCcCCCCoooCCCCCCCo......',
  '......oDDDDDoDDDDDoCCCoCCCCoDDooCCCCCo......',
  '.......ooooooMDDDoCCCCoooooooDDDocCco.......',
  '.............ooooooCcCCo.....ooooooo........',
  '..................oooooo....................',
], 15)

const WALK_A = parse([
  '...ooo......................................',
  '..oCCCo.....................................',
  '.oCCCCo.....................................',
  '.oCCCCo.....................................',
  'oLCCCo......................................',
  'oLLLo.......................................',
  'oLLLo.......................................',
  'oDDDo.......................................',
  'oDDDo.......................................',
  'oDDDo.......................................',
  'oDDDDo..........ooooooooo...................',
  '.oDDDo...oooooooDDDDDDDDDooooooo............',
  '.oDDDDoooDDDDDDDDDDDDDDDDDDDDDDDooo.........',
  '..oDooDDDDDDDDDDDDDDDDDDDDDDDDDDDDDoo.......',
  '..ooDDDDDDDDDDDDDDDDDDDDDDDDDDDCCCCCCo......',
  '..oDDDDDDDDDDDDDDDDDDDDDDDDDDDDCCCCCCCo.....',
  '..oDDDDDDDDDDDDDDDDDDDDDDDDDDDDCCCCCCCo.....',
  '..oDDDDDDDDDDDDDDDDDDDDDDDDDDDDCCCCCCCo.....',
  '...oDDDDDDDDDDDDDDDDDDDDDDDDDDDCCCCCCo......',
  '....ooCCCCCoooCCCCCCCCCCCCCCCCCCCoooo.......',
  '......oooCoDDDoCCCCCCCCCCCCCCCCCoCCCo.......',
  '.......oDooDDDooCCCCCCCCCooooooooCCCo.......',
  '.......oDoDDDo..ooooooooo..occco.oCCCo......',
  '.......ooDDDo..............occco..oCCCo.....',
  '........oDDDo.............occco...oCCCo.....',
  '........oCCCo.............occco...oCCCo.....',
  '.......oCCCoo.............occco....oCCCo....',
  '........oooo...............ooo......ooo.....',
], 4)

const WALK_PASS = parse([
  '...ooo......................................',
  '..oCCCo.....................................',
  '.oCCCCo.....................................',
  '.oCCCCo.....................................',
  'oLCCCo......................................',
  'oLLLo.......................................',
  'oLLLo.......................................',
  'oDDDo.......................................',
  'oDDDo.......................................',
  'oDDDo.......................................',
  'oDDDDo..........ooooooooo...................',
  '.oDDDo...oooooooDDDDDDDDDooooooo............',
  '.oDDDDoooDDDDDDDDDDDDDDDDDDDDDDDooo.........',
  '..oDooDDDDDDDDDDDDDDDDDDDDDDDDDDDDDoo.......',
  '..ooDDDDDDDDDDDDDDDDDDDDDDDDDDDCCCCCCo......',
  '..oDDDDDDDDDDDDDDDDDDDDDDDDDDDDCCCCCCCo.....',
  '..oDDDDDDDDDDDDDDDDDDDDDDDDDDDDCCCCCCCo.....',
  '..oDDDDDDDDDDDDDDDDDDDDDDDDDDDDCCCCCCCo.....',
  '...oDDDDDDDDDDDDDDDDDDDDDDDDDDDCCCCCCo......',
  '....ooCCCCCoooCCCCCCCCCCCCCCCCCCCoooo.......',
  '......oooCoDDDoCCCCCCCCCCCCCCCCCoCCCo.......',
  '......oDDooDDDooCCCCCCCCCooooooooCCCo.......',
  '......oDDDoDDDo.ooooooooo...occcoCCCo.......',
  '......oDDDoDDDo.............occcoCCCo.......',
  '......occcoCCCo.............occcoCCCo.......',
  '......occcoCCCo.............occcoCCCo.......',
  '.......ooo.ooo...............ooo.ooo........',
], 5)

const WALK_B = parse([
  '...ooo......................................',
  '..oCCCo.....................................',
  '.oCCCCo.....................................',
  '.oCCCCo.....................................',
  'oLCCCo......................................',
  'oLLLo.......................................',
  'oLLLo.......................................',
  'oDDDo.......................................',
  'oDDDo.......................................',
  'oDDDo.......................................',
  'oDDDDo..........ooooooooo...................',
  '.oDDDo...oooooooDDDDDDDDDooooooo............',
  '.oDDDDoooDDDDDDDDDDDDDDDDDDDDDDDooo.........',
  '..oDooDDDDDDDDDDDDDDDDDDDDDDDDDDDDDoo.......',
  '..ooDDDDDDDDDDDDDDDDDDDDDDDDDDDCCCCCCo......',
  '..oDDDDDDDDDDDDDDDDDDDDDDDDDDDDCCCCCCCo.....',
  '..oDDDDDDDDDDDDDDDDDDDDDDDDDDDDCCCCCCCo.....',
  '..oDDDDDDDDDDDDDDDDDDDDDDDDDDDDCCCCCCCo.....',
  '...oDDDDDDDDDDDDDDDDDDDDDDDDDDDCCCCCCo......',
  '....ooCCCCCoooCCCCCCCCCCCCCCCCCCCoooo.......',
  '......oooCoDDDoCCCCCCCCCCCCCCCCCoCCCo.......',
  '.....oDDDooDDDooCCCCCCCCCooooooooCCCo.......',
  '.....oDDDo.oDDDoooooooooo.....ooCCCo........',
  '.....oDDDo..oDDDo.............ooCCCo........',
  '....oDDDo...oDDDo.............ooCCCo........',
  '....occco...oCCCo.............oCCCoo........',
  '....occco....oCCCo............oCCCoo........',
  '.....ooo......ooo..............oooo.........',
], 4)

const RUN_REACH = parse([
  '...ooo......................................',
  '..oCCCo.....................................',
  '.oCCCCo.....................................',
  '.oCCCCo.....................................',
  'oLCCCo......................................',
  'oLLLo.......................................',
  'oLLLo.......................................',
  'oDDDo.......................................',
  'oDDDo.......................................',
  'oDDDo.......................................',
  'oDDDDo..........ooooooooo...................',
  '.oDDDo...oooooooDDDDDDDDDooooooo............',
  '.oDDDDoooDDDDDDDDDDDDDDDDDDDDDDDooo.........',
  '..oDooDDDDDDDDDDDDDDDDDDDDDDDDDDDDDoo.......',
  '..ooDDDDDDDDDDDDDDDDDDDDDDDDDDDCCCCCCo......',
  '..oDDDDDDDDDDDDDDDDDDDDDDDDDDDDCCCCCCCo.....',
  '..oDDDDDDDDDDDDDDDDDDDDDDDDDDDDCCCCCCCo.....',
  '..oDDDDDDDDDDDDDDDDDDDDDDDDDDDDCCCCCCCo.....',
  '...oDDDDDDDDDDDDDDDDDDDDDDDDDDDCCCCCCo......',
  '....ooCCCCCoooCCCCCCCCCCCCCCCCCCCoooo.......',
  '.....ooooCoDDDoCCCCCCCCCCCCCCCCCoCCCo.......',
  '.....oDDDoDDDoooCCCCCCCCCooooooocoCCCo......',
  '....oDDDooDDDo..ooooooooo.....occoCCCo......',
  '....oDDDoDDDo..................occoCCCo.....',
  '...oDDDoDDDo...................occoCCCo.....',
  '...oDDoDDDo.....................occoCCCo....',
  '..occcoCCCo.....................occoCCCo....',
  '..occoCCCo.......................occoCCCo...',
  '...oooooo.........................oooooo....',
], 3)

const RUN_GATHER = parse([
  '...ooo......................................',
  '..oCCCo.....................................',
  '.oCCCCo.....................................',
  '.oCCCCo.....................................',
  'oLCCCo......................................',
  'oLLLo.......................................',
  'oLLLo.......................................',
  'oDDDo.......................................',
  'oDDDo.......................................',
  'oDDDo.......................................',
  'oDDDDo..........ooooooooo...................',
  '.oDDDo...oooooooDDDDDDDDDooooooo............',
  '.oDDDDoooDDDDDDDDDDDDDDDDDDDDDDDooo.........',
  '..oDooDDDDDDDDDDDDDDDDDDDDDDDDDDDDDoo.......',
  '..ooDDDDDDDDDDDDDDDDDDDDDDDDDDDCCCCCCo......',
  '..oDDDDDDDDDDDDDDDDDDDDDDDDDDDDCCCCCCCo.....',
  '..oDDDDDDDDDDDDDDDDDDDDDDDDDDDDCCCCCCCo.....',
  '..oDDDDDDDDDDDDDDDDDDDDDDDDDDDDCCCCCCCo.....',
  '...oDDDDDDDDDDDDDDDDDDDDDDDDDDDCCCCCCo......',
  '....ooCCCCCoooCCCCCCCCCCCCCCCCCCCoooo.......',
  '......oooCoDDDoCCCCCCCCCCCCCCCCCoCCCo.......',
  '.......oDoooDDDoCCCCCCCCCooooooooCCCo.......',
  '.......oDDDoDDDoooooooooo..occcooCCCo.......',
  '.......oDDDooDDDo..........occcoCCCo........',
  '........occcoCCCo.........occcooCCCo........',
  '........occcooCCCo........occcooCCCo........',
  '.........ooo..ooo..........ooo..ooo.........',
], 5)

const CROUCH = parse([
  '...ooo......................................',
  '..oCCCo.....................................',
  '.oCCCCo.....................................',
  '.oCCCCo.....................................',
  'oLCCCo......................................',
  'oLLLo.......................................',
  'oLLLo.......................................',
  'oDDDo.......................................',
  'oDDDo.......................................',
  'oDDDo.......................................',
  'oDDDDo..........ooooooooo...................',
  '.oDDDo...oooooooDDDDDDDDDooooooo............',
  '.oDDDDoooDDDDDDDDDDDDDDDDDDDDDDDooo.........',
  '..oDooDDDDDDDDDDDDDDDDDDDDDDDDDDDDDoo.......',
  '..ooDDDDDDDDDDDDDDDDDDDDDDDDDDDCCCCCCo......',
  '..oDDDDDDDDDDDDDDDDDDDDDDDDDDDDCCCCCCCo.....',
  '..oDDDDDDDDDDDDDDDDDDDDDDDDDDDDCCCCCCCo.....',
  '..oDDDDDDDDDDDDDDDDDDDDDDDDDDDDCCCCCCCo.....',
  '...oDDDDDDDDDDDDDDDDDDDDDDDDDDDCCCCCCo......',
  '....ooCCCCCoooCCCCCCCCCCCCCCCCCCCoooo.......',
  '......oooCoDDDoCCCCCCCCCCCCCCCCCoCCCo.......',
  '.......oDoooDDDoCCCCCCCCCooooooooCCCo.......',
  '........occcoCCCooooooooo..occcooCCCo.......',
  '........occcooCCCo.........occcooCCCo.......',
  '.........ooo..ooo...........ooo..ooo........',
], 7)

const SLEEP_A = parse([
  '.................o..........................',
  '.........ooooooooDoooooooo..................',
  '......oooMMMMMMMMDDDDDDDDDooo...............',
  '....ooMMMMMMMMMMMDDDDDDDDDDDDoo.............',
  '...oDDDDDDDDDDDDDDDDDDDDDDDDDDDo............',
  '..oDDDDDDDDDDDDDDDDDDDDDDDDDDDDDo...........',
  '.oDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDo..........',
  '.oDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDo..........',
  'oDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDo.........',
  '.oDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDo..........',
  '.oDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDo..........',
  '..oCCCCCCCCCCCCCCCCCCCCCCCCCCCCCo...........',
  '...ooooooooooooooooooooooooCCCCo............',
  '...oDDDDDDDDDDDDDDDDDDDCCCCoCoo.............',
  '...oDDDDDDDDDDDDDDDDDDDCCCCoo...............',
  '....ooooooooooooooooooooooo.................',
], 16)

const SLEEP_B = parse([
  '............ooooooooooo.....................',
  '........ooooMMMMMDDDDDDoooo.................',
  '......ooMMMMMMMMMDDDDDDDDDDoo...............',
  '....ooMMMMMMMMMMMDDDDDDDDDDDDoo.............',
  '...oDDDDDDDDDDDDDDDDDDDDDDDDDDDo............',
  '..oDDDDDDDDDDDDDDDDDDDDDDDDDDDDDo...........',
  '.oDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDo..........',
  '.oDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDo..........',
  'oDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDo.........',
  '.oDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDo..........',
  '.oDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDo..........',
  '..oDDDDDDDDDDDDDDDDDDDDDDDDDDDDDo...........',
  '...oCCCCCCCCCCCCCCCCCCCCCCCCCCCo............',
  '....oooooooooooooooooooooooCCoo.............',
  '...oDDDDDDDDDDDDDDDDDDDCCCCoo...............',
  '...oDDDDDDDDDDDDDDDDDDDCCCCo................',
  '....ooooooooooooooooooooooo.................',
], 15)

// ============================================================================ faces
// Positions are in head coordinates: eyes at x=7 and x=19, mouth at x=13,y=15 (its first row is the nose).
const EYE_OPEN = ['_eeee_', 'ewwree', 'ewrrre', 'errrre', 'eRRRwe', '_eeee_'] // y=10
const EYE_WIDE = ['_eeee_', 'ewwree', 'ewwrre', 'errrre', 'errrre', 'eRRRwe', '_eeee_'] // y=9
const EYE_SPARKLE = ['_eeee_', 'ewwrwe', 'ewwrre', 'errrre', 'errrwe', 'eRwRRe', '_eeee_'] // y=9
const EYE_ARC = ['______', '______', '__oo__', '_o__o_', 'o____o', '______'] // closed ^, y=10
const EYE_SHUT = ['______', '______', '______', 'o____o', '_oooo_', '______'] // closed u, y=10
const EYE_GRUMPY = ['______', 'oo____', '__ooo_', 'eeeeee', 'errrre', 'eRRwRe', '_eeee_'] // y=9
const EYE_SAD = ['___oo_', '_oo___', '_eeee_', 'ewwree', 'errrre', 'eRRRRe', '_eeTe_', '___T__'] // y=8

const MOUTH_SMILE = ['__pp__', '_o__o_', '__oo__']
const MOUTH_OPEN = ['__pp__', '_ommo_', '_oooo_']
const MOUTH_WIDE = ['__pp__', 'ommmmo', '_oooo_']
const MOUTH_DOT = ['__pp__', '__oo__', '______']
const MOUTH_FROWN = ['__pp__', '__oo__', '_o__o_']
const MOUTH_BLEP = ['__pp__', '_o__o_', '__mm__']
const MOUTH_HISS = ['__pp__', 'oooooo', 'owmmwo', '_oooo_'] // open mouth, little white fangs
const MOUTH_YAWN = ['__pp__', 'oooooo', 'ommmmo', 'ommmmo', '_oooo_']
const MOUTH_MEOW = ['__pp__', '_oooo_', '_ommo_', '__oo__']

/** Moods the game can be in. */
export type Expression = 'neutral' | 'happy' | 'curious' | 'sleepy' | 'grumpy' | 'excited' | 'blep'
export const EXPRESSIONS: Expression[] = ['neutral', 'happy', 'curious', 'sleepy', 'grumpy', 'excited', 'blep']
/** Faces also include a few that only animations use. */
export type FaceName = Expression | 'sad' | 'chomp' | 'content' | 'hiss' | 'groom' | 'lick' | 'yawn' | 'meow'

type Face = { eyes: string[]; eyeY: number; mirrorRight?: boolean; mouth: string[] }
const FACES: Record<FaceName, Face> = {
  neutral: { eyes: EYE_OPEN, eyeY: 10, mouth: MOUTH_SMILE },
  happy: { eyes: EYE_ARC, eyeY: 10, mouth: MOUTH_OPEN },
  curious: { eyes: EYE_WIDE, eyeY: 9, mouth: MOUTH_DOT },
  sleepy: { eyes: EYE_SHUT, eyeY: 10, mouth: MOUTH_DOT },
  grumpy: { eyes: EYE_GRUMPY, eyeY: 9, mirrorRight: true, mouth: MOUTH_FROWN },
  excited: { eyes: EYE_SPARKLE, eyeY: 9, mouth: MOUTH_WIDE },
  blep: { eyes: EYE_OPEN, eyeY: 10, mouth: MOUTH_BLEP },
  sad: { eyes: EYE_SAD, eyeY: 8, mirrorRight: true, mouth: MOUTH_FROWN },
  chomp: { eyes: EYE_ARC, eyeY: 10, mouth: MOUTH_SMILE },
  content: { eyes: EYE_ARC, eyeY: 10, mouth: MOUTH_SMILE },
  hiss: { eyes: EYE_GRUMPY, eyeY: 9, mirrorRight: true, mouth: MOUTH_HISS },
  groom: { eyes: EYE_SHUT, eyeY: 10, mouth: MOUTH_BLEP },
  lick: { eyes: EYE_SHUT, eyeY: 10, mouth: MOUTH_SMILE },
  yawn: { eyes: EYE_SHUT, eyeY: 10, mouth: MOUTH_YAWN },
  meow: { eyes: EYE_OPEN, eyeY: 10, mouth: MOUTH_MEOW },
}
// Faces whose eyes are already closed don't blink.
const NO_BLINK: FaceName[] = ['happy', 'sleepy', 'chomp', 'content', 'groom', 'lick', 'yawn']

export function headWith(face: FaceName, blink: boolean): Sprite {
  const f = FACES[face]
  const s: Sprite = { w: HEAD.w, h: HEAD.h, px: HEAD.px.slice() }
  const closed = blink && !NO_BLINK.includes(face)
  const eyes = closed ? EYE_SHUT : f.eyes
  const ey = closed ? 10 : f.eyeY
  stamp(s, parse(eyes), 7, ey)
  stamp(s, parse(f.mirrorRight && !closed ? mirror(eyes) : eyes), 19, ey)
  stamp(s, parse(f.mouth), 13, 15)
  return s
}

// ============================================================================ animations
export type Frame = { body: Sprite; hx: number; hy: number; headOnTop?: boolean; blink?: boolean; dx?: number; face?: FaceName } // dx shakes the whole frame
type Anim = { fps: number; frames: Frame[]; face?: FaceName; mark?: Mark }

export type AnimName = 'idle' | 'walk' | 'run' | 'jump' | 'sleep' | 'eat' | 'play' | 'hurt' | 'purr' | 'hiss' | 'groom' | 'yawn' | 'knead'
export const ANIM_NAMES: AnimName[] = ['idle', 'walk', 'run', 'jump', 'sleep', 'eat', 'play', 'hurt', 'purr', 'hiss', 'groom', 'yawn', 'knead']

const sit = (hy: number, blink = false): Frame => ({ body: SIT, hx: 7, hy, blink })
const side = (body: Sprite, hy: number): Frame => ({ body, hx: 12, hy, headOnTop: true })

export const ANIMS: Record<AnimName, Anim> = {
  idle: { fps: 3, frames: [sit(1), sit(1), sit(2), sit(2), sit(1), sit(1, true)] },
  walk: { fps: 6, frames: [side(WALK_A, 1), side(WALK_PASS, 2), side(WALK_B, 1), side(WALK_PASS, 2)] },
  run: { fps: 10, frames: [side(RUN_REACH, 0), side(WALK_PASS, 2), side(RUN_GATHER, 2), side(WALK_PASS, 2)] },
  jump: { fps: 6, face: 'excited', frames: [side(CROUCH, 4), side(RUN_REACH, 0), side(RUN_REACH, 0), side(RUN_GATHER, 2)] },
  sleep: {
    fps: 1.5,
    face: 'sleepy',
    mark: 'zzz',
    frames: [{ body: SLEEP_A, hx: 12, hy: 10, headOnTop: true }, { body: SLEEP_B, hx: 12, hy: 10, headOnTop: true }],
  },
  eat: { fps: 4, face: 'happy', mark: 'heart', frames: [{ ...sit(3), headOnTop: true }, { ...sit(4), headOnTop: true }] },
  play: {
    fps: 6,
    face: 'excited',
    mark: 'sparkle',
    frames: [
      { body: PLAY_UP, hx: 7, hy: 1 },
      { body: PLAY_SWIPE, hx: 7, hy: 1 },
      { body: PLAY_TAP, hx: 7, hy: 2 },
      { body: PLAY_SWIPE, hx: 7, hy: 1 },
    ],
  },
  hurt: { fps: 2, face: 'sad', mark: 'gloom', frames: [{ ...sit(2), headOnTop: true }, { ...sit(3), headOnTop: true }] },
  // purring: eyes closed, a gentle 1px rumble with a slow breath
  purr: { fps: 10, face: 'content', mark: 'purr', frames: [sit(1), { ...sit(1), dx: 1 }, sit(1), { ...sit(1), dx: 1 }, sit(2), { ...sit(2), dx: 1 }, sit(2), { ...sit(2), dx: 1 }] },
  // hissing: puffed up and shaking
  hiss: { fps: 14, face: 'hiss', mark: 'anger', frames: [sit(1), { ...sit(1), dx: 1 }, { ...sit(1), dx: -1 }, { ...sit(1), dx: 1 }] },
  // licking a paw: tongue on the paw, then a little bob
  groom: { fps: 3, frames: [{ body: GROOM, hx: 7, hy: 0, face: 'groom' }, { body: GROOM, hx: 7, hy: 1, face: 'lick' }] },
  // a big yawn, head tipped back
  yawn: {
    fps: 2,
    frames: [{ ...sit(1), face: 'neutral' }, { ...sit(0), face: 'yawn' }, { ...sit(0), face: 'yawn' }, { ...sit(0), face: 'yawn' }, { ...sit(1), face: 'content' }],
  },
  // making biscuits, purring
  knead: { fps: 3, face: 'content', mark: 'purr', frames: [{ body: KNEAD_A, hx: 7, hy: 1 }, { body: KNEAD_B, hx: 7, hy: 2 }] },
}

/** Which way each body faces, so clothes know where the torso is. */
export const BODY_KIND = new Map<Sprite, 'sit' | 'side' | 'sleep'>([
  ...[SIT, PLAY_UP, PLAY_SWIPE, PLAY_TAP, GROOM, KNEAD_A, KNEAD_B].map((b) => [b, 'sit'] as const),
  ...[WALK_A, WALK_PASS, WALK_B, RUN_REACH, RUN_GATHER, CROUCH].map((b) => [b, 'side'] as const),
  ...[SLEEP_A, SLEEP_B].map((b) => [b, 'sleep'] as const),
])

const frameCache = new Map<string, Sprite>()

/**
 * One finished frame: body + head with face. `face` is the mood; animations that
 * force a face (eat, sleep, play, hurt) override it, and eat swaps to a chewing face on odd frames.
 */
export function frameSprite(anim: AnimName, i: number, face: FaceName): Sprite {
  const a = ANIMS[anim]
  i = ((i % a.frames.length) + a.frames.length) % a.frames.length
  const f = a.frames[i]
  let useFace = f.face ?? a.face ?? face
  if (anim === 'eat' && i % 2 === 1) useFace = 'chomp'
  const key = `${anim}:${i}:${useFace}`
  let s = frameCache.get(key)
  if (s) return s
  s = { w: f.body.w, h: f.body.h, px: new Uint8Array(f.body.w * f.body.h) }
  const head = headWith(useFace, !!f.blink)
  const dx = f.dx ?? 0
  if (f.headOnTop) {
    stamp(s, f.body, dx, 0)
    stamp(s, head, f.hx + dx, f.hy)
  } else {
    stamp(s, head, f.hx + dx, f.hy)
    stamp(s, f.body, dx, 0)
  }
  frameCache.set(key, s)
  return s
}

export const animFrameCount = (anim: AnimName) => ANIMS[anim].frames.length
export const animFps = (anim: AnimName) => ANIMS[anim].fps

// ============================================================================ marks
// Small doodles drawn beside the head, like the ones on the sheet.
export type Mark = 'heart' | 'question' | 'zzz' | 'anger' | 'sparkle' | 'gloom' | 'purr' | 'note'
export const MARKS: Record<Mark, Sprite> = {
  heart: parse(['.oo.oo.', 'ommommo', 'ommmmmo', '.ommmo.', '..omo..', '...o...']),
  question: parse(['.ooo.', 'o...o', '...o.', '..o..', '..o..', '.....', '..o..']),
  zzz: parse(['....oooo', '......o.', '.....o..', '....oooo', 'oo......', '.o......', '.oo.....']),
  anger: parse(['.m.m.', 'mm.mm', '.....', 'mm.mm', '.m.m.']),
  sparkle: parse(['..R..', '..R..', 'RRwRR', '..R..', '..R..']),
  gloom: parse(['o.o.o', 'o.o.o', 'o.o.o', '..o..']),
  purr: parse(['.mm....', 'm..m.m.', '....m..', '.......', '..mm...', '.m..m.m', '.....m.']),
  note: parse(['..ooo', '..o.o', '..o..', 'ooo..', 'ooo..']),
}
export const MOOD_MARK: Partial<Record<Expression, Mark>> = {
  happy: 'heart',
  curious: 'question',
  sleepy: 'zzz',
  grumpy: 'anger',
  excited: 'sparkle',
}
export const animMark = (anim: AnimName): Mark | undefined => ANIMS[anim].mark

/** Where the head sits in a frame, so marks can float beside it. */
export function headPos(anim: AnimName, i: number) {
  const a = ANIMS[anim]
  const f = a.frames[i % a.frames.length]
  return { x: f.hx, y: f.hy }
}

// ============================================================================ props
// Cushion bed. When Mallow sleeps, rows from BED_LIP down are redrawn over the cat.
export const BED = parse([
  '............................................................',
  '............................................................',
  '.................oooooooooooooooooooooooooo.................',
  '............oooooVVVVVVVVVVVVVVVVVVVVVVVVVVooooo............',
  '.........oooVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVooo.........',
  '.......ooVVVVVVVVVVVVVuuuuuuuuuuuuuuuuVVVVVVVVVVVVVoo.......',
  '.....ooUUUUUUUUUuuuuuuuuuuuuuuuuuuuuuuuuuuuuUUUUUUUUUoo.....',
  '....oUUUUUUUUuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuUUUUUUUUo....',
  '...oUUUUUUUuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuUUUUUUUo...',
  '..oUUUUUUUuUUUUUUUUUUUUUUUUUUUUUUUUUUUUUUUUUUUUUUuUUUUUUUo..',
  '.oUUUUUUUUVUUUUUUUUUUUUUUUUUUUUUUUUUUUUUUUUUUUUUUVUUUUUUUUo.',
  '.oUUUUUUUUVVVUUUUUUUUUUUUUUUUUUUUUUUUUUUUUUUUUUVVUUUUUUUUUo.',
  '.oUUUUUUUUUVVVVVUUUUUUUUUUUUUUUUUUUUUUUUUUUUVVVVVUUUUUUUUUo.',
  '..oUUUUUUUUUUVUVVVVVVVUUUUUUUUUUUUUUUUVVVVVVVVVUUUUUUUUUUo..',
  '...oUUUUUUUUUUUUVVVVVUVVVVVVVVVVVVVVVVVVVVUVUUUUUUUUUUUUo...',
  '....oUUUUUUUUUUUUUUUUUVVVVVVUVVVVVVUVVUUUUUUUUUUUUUUUUUo....',
  '.....ooUUUUUUUUUUUUUUUUUUUUUUUUUUUUUUUUUUUUUUUUUUUUUUoo.....',
  '.......oouuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuoo.......',
  '.........ooouuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuooo.........',
  '............ooooouuuuuuuuuuuuuuuuuuuuuuuuuuooooo............',
  '.................oooooooooooooooooooooooooo.................',
])

export const BOWL_EMPTY = parse([
  '....................',
  '....................',
  '..oooooooooooooooo..',
  '.oaaaaaaaaaaaaaaaao.',
  '.oIIAAAAAAAAAAAAAAo.',
  '..oIAAAAAAAAAAAAAo..',
  '..oAAAAAAAAAAAAAAo..',
  '...oaaaaaaaaaaaao...',
  '....oooooooooooo....',
])

export const BOWL_FULL = parse([
  '......oo.oo.oo......',
  '....ooFfoFfoFfoo....',
  '..ooFfFFfFFfFFfFoo..',
  '.oFFfFFFFfFFFFfFFFo.',
  '.oIIAAAAAAAAAAAAAAo.',
  '..oIAAAAAAAAAAAAAo..',
  '..oAAAAAAAAAAAAAAo..',
  '...oaaaaaaaaaaaao...',
  '....oooooooooooo....',
])

export const YARN = parse([
  '....ooooo.....',
  '..ooZZYYYoo...',
  '.oZZYYyYYYYo..',
  '.oZYYyYYYyYo..',
  'oZYYyYYYyYYYo.',
  'oYYyYYYyYYYyo.',
  'oYyYYYyYYYyYo.',
  'oYYYYyYYYyYYo.',
  '.oYYyYYYyYYo..',
  '.oyYYYYyYYyo..',
  '..ooyyyyyoo.oo',
  '....ooooo.oo..',
])

export const PLANT = parse([
  '........oo..........',
  '.......oHGo....oo...',
  '..oo...oHGGo..oHo...',
  '.oHGo..oGGGo.oHGo...',
  '.oHGGo.oGgGo.oGGo...',
  '..oGGGooGgGooGGo....',
  '...oGgGoGgGoGgo.oo..',
  '.oo.oGgGGgGGgo.oHGo.',
  'oHGo.ogGgGgGo.oHGGo.',
  'oGGGooggGggggoGGGo..',
  '.oGgGgGgggggGgGgo...',
  '..ooGgggggggggoo....',
  '....oogggggggo......',
  '...oooooooooooo.....',
  '...oPPPPPPPPPPo.....',
  '...oQQQQQQQQQQo.....',
  '....oPPPPPPPPo......',
  '....oPPPPPPPPo......',
  '....oPPPPPPPQo......',
  '.....oQQQQQQo.......',
  '......oooooo........',
])

export const BOLT = parse([
  '..oooo',
  '.oRRo.',
  '.oRo..',
  'oRRRRo',
  '..oRo.',
  '.oRo..',
  '.oo...',
])

/** A copy of a sprite with every row above `y0` cleared (for drawing a prop's front edge over the cat). */
export function rowsFrom(s: Sprite, y0: number): Sprite {
  const px = s.px.slice()
  px.fill(0, 0, y0 * s.w)
  return { w: s.w, h: s.h, px }
}
export const BED_LIP = 12
export const BED_FRONT = rowsFrom(BED, BED_LIP)

const portraits = new Map<FaceName, Sprite>()
/** Just the head with a face, for UI portraits. */
export function portrait(face: FaceName): Sprite {
  let s = portraits.get(face)
  if (!s) portraits.set(face, (s = headWith(face, false)))
  return s
}
export const HEART = MARKS.heart

// ============================================================================ litter box + UI icons
// covered litter box: Mallow disappears inside; only their eyes peek out of the doorway
export const LITTER = parse([
  '........oooooooooooooo........',
  '......ooBBBBBBNNNNNNNNoo......',
  '....ooBBBBBBBNNNNNNNNNNNoo....',
  '...oBBBBBBNNNNNNNNNNNNNNNno...',
  '..oBBBBNNNNNNNNNNNNNNNNNNNno..',
  '..oBBNNNNNNNooooooNNNNNNNNno..',
  '..oBNNNNNNooeeeeeeooNNNNNNno..',
  '.oBNNNNNNoeeeeeeeeeeoNNNNNNno.',
  '.oBNNNNNNoeeeeeeeeeeoNNNNNNno.',
  '.oNNNNNNNoeeeeeeeeeeoNNNNNNno.',
  '.oNNNNNNNoeeeeeeeeeeoNNNNNNno.',
  '.oNNNNNNNoeeeeeeeeeeoNNNNNNno.',
  '.oNNNNNNNoeeeeeeeeeeoNNNNNNno.',
  '.oNNNNNNNoeeeeeeeeeeoNNNNNNno.',
  '.oNNNNNNNoeeeeeeeeeeoNNNNNNno.',
  'oooooooooooooooooooooooooooooo',
  'oUUUUUUUUUUUUUUUUUUUUUUUUUUUUo',
  'ouuuuVuVuuuuuuuuuuuuuuuuuuuuuo',
  'ouuuuuVuuuuuuuuuuuuuuuuVuVuuuo',
  'ouuuuuuuuuuuuuuuuuuuuuuuVuuuuo',
  '.oooooooooooooooooooooooooooo.',
])
export const LITTER_DOOR = { x: 10, y: 7, w: 10, h: 8 } // the dark doorway, in box pixels
export const LITTER_EYES = parse(['JJ..JJ']) // Mallow peeking out
export const STINK = parse([
  '.d...d...d.',
  'd...d...d..',
  '.d...d...d.',
  '..d...d...d',
  '.d...d...d.',
])
export const STINK_LIGHT = parse([
  '.....d.',
  '....d..',
  '.....d.',
  '......d',
  '.....d.',
])
export const COIN = parse([
  '..oooo..',
  '.oJJJJo.',
  'oJJjjJJo',
  'oJjJJJJo',
  'oJjJJJJo',
  'oJJjjJJo',
  '.oJJJJo.',
  '..oooo..',
])
export const SCOOP = parse([
  'oooo.....',
  'oNNNo....',
  'oNnNNo...',
  'oNNnNNo..',
  '.oNNNNo..',
  '..ooooko.',
  '......oko',
  '.......oo',
])
export const CAMERA = parse([
  '..ooo.....',
  '.oksko....',
  'oooooooooo',
  'oSSSoooSSo',
  'oSSoswoSSo',
  'oSSossoSSo',
  'oSSSoooSSo',
  'oooooooooo',
])
export const HANGER = parse([
  '....oo....',
  '...o..o...',
  '......o...',
  '.....o....',
  '...ooooo..',
  '..o.....o.',
  '.o.......o',
  'oooooooooo',
])
export const BAG = parse([
  '..oooo..',
  '.o....o.',
  'oooooooo',
  'oYYYYYYo',
  'oYyYYyYo',
  'oYYYYYYo',
  'oYYYYYYo',
  'oooooooo',
])
export const SPEAKER = parse([
  '...o.....',
  '..oo..o..',
  'ooso.o.o.',
  'osso..o.o',
  'osso..o.o',
  'ooso.o.o.',
  '..oo..o..',
  '...o.....',
])

// ============================================================================ foods (kitchen icons)
const FOOD_KIBBLE = parse([
  '............',
  '.....oo.....',
  '...ooFfoo...',
  '..oFfFFfFo..',
  '.oFFfoFFfFo.',
  '.ofFFFfoFFo.',
  'oFFfFFFFfFFo',
  'oooooooooooo',
])
const FOOD_WET = parse([
  '.oooooooooo.',
  'oWWzWWWzWWWo',
  'ozWWWzWWzWWo',
  'oooooooooooo',
  'osswssssssSo',
  'oAAAAAAAAAao',
  'oAICCAAAAAao',
  'oAAAAAAAAAao',
  'osssssssssSo',
  '.oooooooooo.',
])
const FOOD_TUNA = parse([
  '.oooooooooo.',
  'oibiiibiiiio',
  'oiiibiiibiio',
  'oooooooooooo',
  'osswssssssSo',
  'oNNNNNNNNNno',
  'oNBCCNNNNNno',
  'oNNNNNNNNNno',
  'osssssssssSo',
  '.oooooooooo.',
])
const FOOD_CHICKEN = parse([
  '......oooo..',
  '....oollllo.',
  '...olllClllo',
  '...olllllllo',
  '...ollllllqo',
  '...olllllqqo',
  '..owoqqqqqo.',
  '.owwoooooo..',
  'owwo........',
  '.oo.........',
])
const FOOD_SALMON = parse([
  '...oooooo...',
  '..oEhEEhEoo.',
  '.oEEhEEhEEEo',
  'oEEhEEhEEhEo',
  'oEhEEhEEhEEo',
  '.oEEhEEhEEo.',
  '..oooooooo..',
])
const FOOD_MILK = parse([
  '....oooo....',
  '....oNNo....',
  '....oooo....',
  '...oCCCco...',
  '..oCCCCCco..',
  '..oCNNNNco..',
  '..oCNwwNco..',
  '..oCNNNNco..',
  '..oCCCCCco..',
  '..oooooooo..',
])
const FOOD_PUMPKIN = parse([
  '.....oo.....',
  '.....oGo....',
  '..oooooooo..',
  '.otvttvttvo.',
  'otttvtttvtto',
  'othtvtttvtto',
  'otttvtttvtto',
  '.otvttvttvo.',
  '..oooooooo..',
])
const FOOD_TREAT = parse([
  '..ooooo...o.',
  '.oFFfFFo.oFo',
  'oFeFFFfFoFFo',
  'oFFFfFFFFFo.',
  'oFFFFfFFoFFo',
  '.oFFfFFo.oFo',
  '..ooooo...o.',
])
export const FOOD_ICONS = {
  kibble: FOOD_KIBBLE,
  wet: FOOD_WET,
  tuna: FOOD_TUNA,
  chicken: FOOD_CHICKEN,
  salmon: FOOD_SALMON,
  milk: FOOD_MILK,
  pumpkin: FOOD_PUMPKIN,
  treat: FOOD_TREAT,
}

/** The full bowl, with the kibble recolored to whatever food is in it. */
export function bowlWith(dark: string, light: string): Sprite {
  const out = { w: BOWL_FULL.w, h: BOWL_FULL.h, px: BOWL_FULL.px.slice() }
  for (let i = 0; i < out.px.length; i++) {
    if (out.px[i] === KEY.F) out.px[i] = KEY[dark]
    else if (out.px[i] === KEY.f) out.px[i] = KEY[light]
  }
  return out
}

// ============================================================================ toys
// cardboard box: rows from BOX_LIP down are the front panel, drawn over Mallow sitting inside
export const BOX = parse([
  '.......oooooooooooooooooo.......',
  'ooooo..o7777777777777777o..ooooo',
  'o7777o.o7777777777777777o.o0000o',
  '.o777o.o7777777777777777o.o000o.',
  '.o7777o777777777777777777o0000o.',
  '.o8888888888888888888888888888o.',
  '.o8888888888888888888888888888o.',
  '.oooooooooooooooooooooooooooooo.',
  '.oOOOOOOOOOOOOXXXXOOOOOOOO0000o.',
  '.oOOOOOOOOOOOOXXXXOOOOOOOO0000o.',
  '.oOOOOOOOOOOOOXXXXOOOOOOOO0000o.',
  '.oOOOOOOOOOOOOXXXXOOOOOOOO0000o.',
  '.oOOOOOOOOOOOOXXXXOOOOOOOO0000o.',
  '.oOOOOOOOOOOOOOOOOOOOOOOOO0000o.',
  '.oOOOOOOOOOOOOOOOOOOOOOOOO0000o.',
  '.oOOOOOOOOOOOOOOOOOOOOOOOO0000o.',
  '.oOOOOOOOOOOOOOOOOOOOOOOOO0000o.',
  '.oOOOOOOOOOOOOOOOOOOOOOOOO0000o.',
  '.oOOOOOOOOOOOOOOOOOOOOOOOO0000o.',
  '.oOOOOOOOOOOOOOOOOOOOOOOOO0000o.',
  '.oOOOOOOOOOOOOOOOOOOOOOOOO0000o.',
  '.oooooooooooooooooooooooooooooo.',
])
export const BOX_LIP = 7
export const BOX_FRONT = rowsFrom(BOX, BOX_LIP)
export const TOY_MOUSE = parse([
  '............',
  '..oo........',
  '.opMo.......',
  '.oMMMooo....',
  'oeMMMMMMo...',
  'oMMMMMMMMo..',
  '.oLLLLLLLoo.',
  '..oooooooopo',
  '..........o.',
])
export const FEATHER = parse([
  '..ooo..',
  '.oppbo.',
  '.opbpo.',
  'opbppo.',
  'opbppo.',
  '.opbppo',
  '.opbppo',
  '..opbpo',
  '..oppo.',
  '...oo..',
])
export const LASER_DOT = parse([
  '.33.',
  '3443',
  '.33.',
])
const TOY_LASER = parse([
  '.........o3o',
  '........o343',
  '.......oo3o.',
  '......osso..',
  '.....osSo...',
  '....osSo....',
  '...osSo.....',
  '..osSo......',
  '.oSSo.......',
  '.ooo........',
])
const TOY_WAND = parse([
  '.......opp..',
  '......opbpo.',
  '.....opbppo.',
  '....opbppo..',
  '...opbppo...',
  '...obppo....',
  '..oooooo....',
  '..oQo.......',
  '.oQo........',
  'oQo.........',
])
const TOY_BOX = parse([
  'oo.oooooo.oo',
  'o7oo7777oo0o',
  '.o78888880o.',
  'oooooooooooo',
  'oOOOXXOOO00o',
  'oOOOXXOOO00o',
  'oOOOOOOOO00o',
  'oOOOOOOOO00o',
  'oooooooooooo',
])
const TOY_CATNIP = parse([
  '....oo......',
  '...oHGo.oo..',
  '..oHGGooHGo.',
  '..oGGgoHGgo.',
  '...ogoHGgo..',
  '.oo.ooggoo..',
  'oHGoo.go....',
  'oGGgoogo....',
  '.oggo.go....',
  '..oo..oo....',
])
export const TOY_ICONS = { yarn: YARN, laser: TOY_LASER, wand: TOY_WAND, mouse: TOY_MOUSE, box: TOY_BOX, catnip: TOY_CATNIP }

// ============================================================================ life
export const BIRD = [parse([
  '.....ooo.',
  '....ojojE',
  'oo.ojjjEo',
  'ojojjjEEo',
  '.ojjjjEo.',
  '...o.o...',
]), parse([
  '..o......',
  '..oj.ooo.',
  'o.ojojojE',
  'ojojjjjEo',
  '.ojjjjEo.',
  '..oooo...',
])]
export const BOOK_FALLEN = parse([
  'oooooooooooo',
  'oJJJJJJJJJJo',
  'oJwwwJJJJJJo',
  'ojjjjjjjjjjo',
  'oooooooooooo',
])
export const HAIRBALL = parse([
  '..ooooo..',
  '.oMDMDMo.',
  'oDMDMDMDo',
  'oMDMDMDMo',
  '.ooooooo.',
])
export const BRUSH = parse([
  '.......ooooooooooo',
  'oooooooojjjjjjjjjo',
  'ojjjjjjjjJJJJJJJjo',
  'oooooooojjjjjjjjjo',
  '.......ooooooooooo',
  '........MwMwMwMwM.',
  '........o.o.o.o.o.',
])
