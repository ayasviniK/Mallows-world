// Shared palette. Colors sampled/tuned from reference/mallow-sheet.png.
// Sprites are written as character grids; KEY maps each character to a palette index.
export const PALETTE: (string | null)[] = [
  null,      // 0  transparent
  '#3b2f2f', // 1  outline (warm near-black)
  '#6e6260', // 2  dark fur (grey-brown cap, back, tail)
  '#8f8280', // 3  mid fur (soft shine on dark fur)
  '#b9aca6', // 4  light greige (tail blend)
  '#faf1e8', // 5  cream fur
  '#e3d2c5', // 6  cream shade
  '#f2a7a5', // 7  pink (inner ear, nose)
  '#f4b9b0', // 8  blush
  '#2a1f1d', // 9  eye dark
  '#8a5a3c', // 10 iris brown
  '#c48c5c', // 11 iris light
  '#ffffff', // 12 eye shine
  '#3a3340', // 13 collar
  '#d6d9e0', // 14 bell silver
  '#8d919c', // 15 bell shade
  '#e07f86', // 16 mouth / tongue
  '#6b5f78', // 17 bow highlight
  '#8fc3e8', // 18 tear
]

export const KEY: Record<string, number> = {
  '.': 0, o: 1, D: 2, M: 3, L: 4, C: 5, c: 6, p: 7, b: 8,
  e: 9, r: 10, R: 11, w: 12, k: 13, s: 14, S: 15, m: 16, K: 17, T: 18,
}
