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
  // props
  '#a892ce', // 19 bed purple
  '#806aaa', // 20 bed shade
  '#cdbee8', // 21 bed light
  '#d66c62', // 22 bowl red
  '#aa4c48', // 23 bowl shade
  '#f0a08c', // 24 bowl shine
  '#96603c', // 25 kibble
  '#c48c5a', // 26 kibble light
  '#c880b8', // 27 yarn
  '#96568c', // 28 yarn shade
  '#e8b0d6', // 29 yarn light
  '#6f9a5b', // 30 leaf
  '#4d7442', // 31 leaf shade
  '#9cc27f', // 32 leaf light
  '#c7774f', // 33 pot
  '#a0583a', // 34 pot shade
  // ui + litter
  '#f2c14e', // 35 gold
  '#c48a2c', // 36 gold shade
  '#96bece', // 37 litter tray
  '#6e96a8', // 38 litter tray shade
  '#ecdebe', // 39 litter sand
  '#d6c4a0', // 40 litter sand shade
  // litter hood + foods
  '#cee4ec', // 41 hood highlight
  '#ef8a5e', // 42 salmon / shrimp
  '#f9c09c', // 43 salmon light
  '#d9707a', // 44 tuna
  '#ecca94', // 45 chicken
  '#c99a5e', // 46 chicken shade
  '#eb9440', // 47 pumpkin
  '#bb6a2c', // 48 pumpkin shade
  '#a8725a', // 49 pate
  '#c9967a', // 50 pate light
  '#a9c46e', // 51 stink green
  // toys
  '#d6a066', // 52 cardboard
  '#b07a44', // 53 cardboard shade
  '#e8bf86', // 54 cardboard light
  '#6e4a30', // 55 inside the box
  '#ff4f5a', // 56 laser red
  '#ffb0b4', // 57 laser glow
]

export const KEY: Record<string, number> = {
  '.': 0, o: 1, D: 2, M: 3, L: 4, C: 5, c: 6, p: 7, b: 8,
  e: 9, r: 10, R: 11, w: 12, k: 13, s: 14, S: 15, m: 16, K: 17, T: 18,
  U: 19, u: 20, V: 21, A: 22, a: 23, I: 24, F: 25, f: 26, Y: 27, y: 28, Z: 29, G: 30, g: 31, H: 32, P: 33, Q: 34,
  J: 35, j: 36, N: 37, n: 38, X: 39, x: 40,
  B: 41, E: 42, h: 43, i: 44, l: 45, q: 46, t: 47, v: 48, z: 49, W: 50, d: 51,
  O: 52, '0': 53, '7': 54, '8': 55, '3': 56, '4': 57,
}

// Room colors (drawn as flat rects, not sprites).
export const ROOM = {
  outline: '#3b2f2f',
  wall: '#ead7c3',
  wallStripe: '#e2cbb4',
  wainscot: '#d9bfa6',
  trim: '#b58d6e',
  wood: '#8a5f45',
  woodLight: '#a87c5e',
  floor: '#c09372',
  floorSeam: '#a97d5e',
  shadow: '#a67a58',
  skyNight: ['#353a63', '#3d4270', '#454b7d'],
  skyDay: ['#9fcdeb', '#b0d8f0', '#c4e3f5'],
  star: '#f6e7b0',
  cloud: '#ffffff',
  curtain: '#e8a5a0',
  curtainFold: '#cf8a86',
  rug: '#8fae74',
  rugEdge: '#6f8f58',
  rugInner: '#a5c28a',
  lightWire: '#6b5f60',
  bulbs: ['#f6d58a', '#f2a7a5', '#a9d4ee'],
  books: ['#8e7cc3', '#c98a5c', '#7fa38a', '#e3b85c', '#d97f8c'],
}
