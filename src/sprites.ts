import { KEY } from './palette'

export type Sprite = { w: number; h: number; px: Uint8Array }

function parse(rows: string[]): Sprite {
  const h = rows.length
  const w = rows[0].length
  const px = new Uint8Array(w * h)
  rows.forEach((row, y) => {
    if (row.length !== w) throw new Error(`sprite row ${y} is ${row.length} wide, expected ${w}`)
    for (let x = 0; x < w; x++) {
      const i = KEY[row[x]]
      if (i === undefined) throw new Error(`unknown sprite char "${row[x]}"`)
      px[y * w + x] = i
    }
  })
  return { w, h, px }
}

// 36x32, sitting, facing forward. Tail on the left, bell on the collar.
export const IDLE = parse([
  '....................................',
  '......oo....................oo......',
  '.....oDDo.........oo.......oDDo.....',
  '.....oDpDo.......oDo......oDpDo.....',
  '....oDppDDo.....oDDo.....oDDppDo....',
  '....oDpppDDooooooDDooooooDDpppDo....',
  '....oDppDDDMMDDDDDDDDDDDDDDDppDo....',
  '...oDDDpDDMDDDDDDDDDDDDDDDDDpDDDo...',
  '...oDDDDDDDDDDDDDDDDDDDDDDDDDDDDo...',
  '..oDDDDDDDDDDDDDDDCCDDDDDDDDDDDDDo..',
  '..oDDDDDDDDDDDDDCDCCCCDDDDDDDDDDDo..',
  '..oDDDDDDDeeeeDCCCCCCDeeeeDDDDDDDo..',
  '..oDDDDDDewwreeCCCCCCewwreeCCCCCco..',
  '..oMDDDDCewrrreCCCCCCewrrreCCCCCco..',
  '..ocCCCCCerrrreCCCCCCerrrreCCCCCco..',
  '..ocCbbCCeRRRweCCCCCCeRRRweCbbCCco..',
  '..ocCbbCCCeeeeCCCppCCCeeeeCCbbCCco..',
  '..ocCCCCCCCCCCCCoCCoCCCCCCCCCCCCco..',
  '...ocCCCCCCCCCCCCooCCCCCCCCCCCCco...',
  '....oocCCCCCCCCCCCCCCCCCCCCCCcoo....',
  '.ooo..okkkkkkkkkkkkkkkkkkkkkko......',
  'oCCCo..oDDCCCCCCossoCCCCCCDDo.......',
  'oCLMDo.oDDDCCCCCowsoCCCCCDDDo.......',
  'oMDDDDDoDDDCCCCCCooCCCCCCDDDo.......',
  'oDDDDDDoDDDDCCCCCCCCCCCCDDDDo.......',
  'oDDDDDDoDDDDDCCCCCCCCCCDDDDDo.......',
  'oDDDDDDoDDDDDoCCCCCCCCoDDDDDo.......',
  '.oDDDDDDDDDDDoCCCCCCCCoDDDDDo.......',
  '..oDDDDDDDDDDoCCCooCCCoDDDDDo.......',
  '...oooooMDDDDoCCCooCCCoDDDDMo.......',
  '.......oooooooooooooooooooooo.......',
  '....................................',
])
