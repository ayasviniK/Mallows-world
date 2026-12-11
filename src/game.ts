// Game state and rules. No React, no canvas: App.tsx calls tick() every frame and draws view().
import type { AnimName, FaceName, Mark } from './sprites'
import { MOOD_MARK } from './sprites'
import { FLOOR_Y, PLAY_X, ROOM_W, SPOTS } from './room'

export type Stats = { hunger: number; energy: number; happiness: number; clean: number } // 0-100, higher is better
export type Action = 'feed' | 'play' | 'sleep' | 'clean'
type Mode = 'idle' | 'walk' | 'run' | 'eat' | 'play' | 'sleep' | 'sad' | 'hop' | 'purr' | 'hiss' | 'litter'
/** Things the UI should celebrate: coins earned, bond XP, level-ups, the daily gift. */
export type GameEvent = { kind: 'reward' | 'level' | 'gift'; coins: number; xp: number; level?: number }

export type Game = {
  stats: Stats
  cat: {
    x: number
    dir: 1 | -1
    mode: Mode
    modeT: number // seconds in current mode
    targetX: number
    goal?: 'eat' | 'play' | 'sleep' | 'litter' // what to do on arrival at targetX
    idleFor: number
    flash?: { face: FaceName; mark?: Mark; until: number } // short reaction face (pet, refusals, quirks)
    nextQuirk: number
    purrUntil: number
    taps: number[] // recent pet times, to notice rapid tapping
    nextLitter: number // when Mallow next wants the litter box
  }
  msg?: { text: string; until: number }
  bowlFull: boolean
  litter: number // 0 = freshly scooped, up to 3 = needs scooping badly
  coins: number
  xp: number // bond XP towards the next level
  level: number
  lastDaily: string // date of the last daily gift
  petRewardAt: number // pets only pay out once in a while
  events: GameEvent[]
  time: number // seconds since load, drives flashes and messages
}

// ---- tuning (logical pixels / seconds). Room layout lives in room.ts.
export { FLOOR_Y, ROOM_W, SPOTS }
const MIN_X = 26
const MAX_X = ROOM_W - 26
const WALK_SPEED = 16
const RUN_SPEED = 42
const DECAY = { hunger: 2 / 60, energy: 1.5 / 60, happiness: 1 / 60, clean: 1 / 60 } // per second awake (per minute: 2, 1.5, 1, 1)
const LITTER_TIME = 3
const DAILY_GIFT = 15
const OFFLINE_RATE = 0.25 // time away decays at a quarter speed
const OFFLINE_CAP = 8 * 3600
const EAT_TIME = 3
const PLAY_TIME = 4
const HOP_TIME = 4 / 6 // 4 jump frames at 6 fps
const SAD_TIME = 4
const PURR_TIME = 2.5 // each pet keeps the purr going this long
const HISS_TIME = 1.4
const ANNOY_TAPS = 4 // this many taps...
const ANNOY_WINDOW = 2 // ...within this many seconds is too much
const LOW = 25

const clamp = (v: number) => Math.max(0, Math.min(100, v))
const rand = (a: number, b: number) => a + Math.random() * (b - a)

export function newGame(): Game {
  return {
    stats: { hunger: 80, energy: 80, happiness: 80, clean: 90 },
    cat: {
      x: 92, dir: 1, mode: 'idle', modeT: 0, targetX: ROOM_W / 2, idleFor: 2,
      nextQuirk: rand(10, 20), purrUntil: 0, taps: [], nextLitter: rand(60, 120),
    },
    bowlFull: false,
    litter: 0,
    coins: 30,
    xp: 0,
    level: 1,
    lastDaily: '',
    petRewardAt: -999,
    events: [],
    time: 0,
  }
}

// ---- coins + bond level
/** Bond XP needed to go from `level` to the next one. */
export const xpNeeded = (level: number) => 30 + level * 20

function reward(g: Game, coins: number, xp: number) {
  g.coins += coins
  g.xp += xp
  g.events.push({ kind: 'reward', coins, xp })
  while (g.xp >= xpNeeded(g.level)) {
    g.xp -= xpNeeded(g.level)
    g.level++
    g.coins += 10
    g.events.push({ kind: 'level', coins: 10, xp: 0, level: g.level })
  }
}

/** Hand the UI whatever happened since it last asked. */
export function drainEvents(g: Game): GameEvent[] {
  const e = g.events
  g.events = []
  return e
}

const today = () => new Date().toLocaleDateString('en-CA') // yyyy-mm-dd, local time

function dailyGift(g: Game) {
  if (g.lastDaily === today()) return
  g.lastDaily = today()
  g.coins += DAILY_GIFT
  g.events.push({ kind: 'gift', coins: DAILY_GIFT, xp: 0 })
}

// ---- save / load
const SAVE_KEY = 'mallow-pixel-save-v2'
const OLD_SAVE_KEY = 'mallow-pixel-save-v1' // phase-d saves are carried over
type Save = {
  v: 2
  stats: Stats
  coins: number
  xp: number
  level: number
  litter: number
  lastDaily: string
  savedAt: number
  asleep: boolean
}

export function save(g: Game) {
  const s: Save = {
    v: 2, stats: g.stats, coins: g.coins, xp: g.xp, level: g.level, litter: g.litter,
    lastDaily: g.lastDaily, savedAt: Date.now(), asleep: g.cat.mode === 'sleep',
  }
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(s))
  } catch {
    // storage full or disabled: the game still runs, it just won't persist
  }
}

function read(key: string): Record<string, unknown> | null {
  try {
    const v = JSON.parse(localStorage.getItem(key) ?? 'null')
    return v && typeof v === 'object' ? v : null
  } catch {
    return null
  }
}

export function load(): Game {
  const g = newGame()
  const s = read(SAVE_KEY) ?? read(OLD_SAVE_KEY)
  const st = s?.stats as Partial<Stats> | undefined
  if (s && st && (s.v === 1 || s.v === 2)) {
    const num = (v: unknown, d: number) => (typeof v === 'number' && Number.isFinite(v) ? v : d)
    g.stats = {
      hunger: clamp(num(st.hunger, 80)),
      energy: clamp(num(st.energy, 80)),
      happiness: clamp(num(st.happiness, 80)),
      clean: clamp(num(st.clean, 90)),
    }
    g.coins = Math.max(0, Math.floor(num(s.coins, 30)))
    g.level = Math.max(1, Math.floor(num(s.level, 1)))
    g.xp = Math.max(0, Math.floor(num(s.xp, 0)))
    g.litter = Math.max(0, Math.min(3, Math.floor(num(s.litter, 0))))
    g.lastDaily = typeof s.lastDaily === 'string' ? s.lastDaily : ''
    // Catch up on time away, gently.
    const savedAt = num(s.savedAt, Date.now())
    const away = Math.min(Math.max(0, (Date.now() - savedAt) / 1000), OFFLINE_CAP)
    const t = away * OFFLINE_RATE
    g.stats.hunger = clamp(g.stats.hunger - DECAY.hunger * t)
    g.stats.happiness = clamp(g.stats.happiness - DECAY.happiness * t)
    g.stats.clean = clamp(g.stats.clean - DECAY.clean * t)
    g.stats.energy = clamp(s.asleep ? g.stats.energy + 5 * t : g.stats.energy - DECAY.energy * t)
    if (away > 2 * 3600) g.litter = Math.min(3, g.litter + 1) // Mallow didn't wait for you
    if (s.asleep && g.stats.energy < 100) {
      g.cat.x = SPOTS.bed
      setMode(g, 'sleep')
    }
  }
  dailyGift(g)
  return g
}

export function reset(): Game {
  try {
    localStorage.removeItem(SAVE_KEY)
    localStorage.removeItem(OLD_SAVE_KEY)
  } catch {
    // ignore
  }
  const g = newGame()
  dailyGift(g)
  return g
}

// ---- behaviour
function setMode(g: Game, mode: Mode) {
  g.cat.mode = mode
  g.cat.modeT = 0
}

function say(g: Game, text: string, secs = 2.5) {
  g.msg = { text, until: g.time + secs }
}

function flash(g: Game, face: FaceName, secs: number, mark?: Mark) {
  g.cat.flash = { face, mark, until: g.time + secs }
}

function goTo(g: Game, x: number, goal?: Game['cat']['goal'], run = false) {
  const c = g.cat
  c.targetX = Math.max(MIN_X, Math.min(MAX_X, x))
  c.goal = goal
  if (Math.abs(c.targetX - c.x) < 1) return arrive(g)
  c.dir = c.targetX > c.x ? 1 : -1
  setMode(g, run ? 'run' : 'walk')
}

function arrive(g: Game) {
  const goal = g.cat.goal
  g.cat.goal = undefined
  if (goal) setMode(g, goal)
  else {
    setMode(g, 'idle')
    g.cat.idleFor = rand(2, 6)
  }
}

const busy = (g: Game) => g.cat.goal !== undefined || ['eat', 'play', 'sleep', 'hop', 'hiss', 'litter'].includes(g.cat.mode)

export function tick(g: Game, dt: number) {
  dt = Math.min(dt, 0.25) // tab switches shouldn't teleport the cat
  g.time += dt
  const s = g.stats
  const c = g.cat
  c.modeT += dt

  // stats
  const asleep = c.mode === 'sleep'
  s.hunger = clamp(s.hunger - DECAY.hunger * dt * (asleep ? 0.5 : 1))
  s.clean = clamp(s.clean - DECAY.clean * dt * (g.litter >= 2 ? 2 : 1)) // a full litter box makes everything grubby
  if (!asleep) {
    s.energy = clamp(s.energy - DECAY.energy * dt)
    const needy = s.hunger < LOW || s.energy < LOW || s.clean < LOW
    s.happiness = clamp(s.happiness - DECAY.happiness * dt * (needy ? 2 : 1))
  }

  switch (c.mode) {
    case 'walk':
    case 'run': {
      const step = (c.mode === 'run' ? RUN_SPEED : WALK_SPEED) * dt
      if (Math.abs(c.targetX - c.x) <= step) {
        c.x = c.targetX
        arrive(g)
      } else c.x += step * c.dir
      break
    }
    case 'eat':
      s.hunger = clamp(s.hunger + (36 / EAT_TIME) * dt)
      s.happiness = clamp(s.happiness + (5 / EAT_TIME) * dt)
      if (c.modeT >= EAT_TIME) {
        g.bowlFull = false
        reward(g, 2, 6)
        c.nextLitter = Math.min(c.nextLitter, g.time + rand(40, 80)) // what goes in...
        arrive(g)
      }
      break
    case 'play':
      s.happiness = clamp(s.happiness + (24 / PLAY_TIME) * dt)
      s.energy = clamp(s.energy - (14 / PLAY_TIME) * dt)
      s.hunger = clamp(s.hunger - (4 / PLAY_TIME) * dt)
      if (c.modeT >= PLAY_TIME) {
        reward(g, 3, 8)
        setMode(g, 'hop') // a happy little hop to finish
      }
      break
    case 'sleep':
      s.energy = clamp(s.energy + 5 * dt)
      if (s.energy >= 100) {
        arrive(g)
        reward(g, 0, 5)
        say(g, 'Mallow woke up refreshed!')
      }
      break
    case 'hop':
      if (c.modeT >= HOP_TIME) arrive(g)
      break
    case 'sad':
      if (c.modeT >= SAD_TIME) arrive(g)
      break
    case 'purr':
      if (g.time >= c.purrUntil) arrive(g)
      break
    case 'litter':
      if (c.modeT >= LITTER_TIME) {
        g.litter = Math.min(3, g.litter + 1)
        s.clean = clamp(s.clean - 8)
        c.nextLitter = g.time + rand(150, 300)
        say(g, g.litter >= 2 ? 'Mallow used the litter box… it could use a scoop.' : 'Mallow used the litter box.')
        arrive(g)
      }
      break
    case 'hiss':
      // after the hiss, stomp off somewhere else, still cross
      if (c.modeT >= HISS_TIME) {
        flash(g, 'grumpy', 4, 'anger')
        const away = c.x < ROOM_W / 2 ? rand(c.x + 50, MAX_X) : rand(MIN_X, c.x - 50)
        goTo(g, away)
      }
      break
    case 'idle':
      if (s.energy < 6) {
        say(g, 'Mallow is exhausted and heads to bed…')
        goTo(g, SPOTS.bed, 'sleep')
      } else if (s.happiness < 20 && c.modeT > 1) {
        setMode(g, 'sad')
      } else if (g.time >= c.nextLitter) {
        goTo(g, SPOTS.litter, 'litter')
      } else if (c.modeT >= c.idleFor) {
        const zoomies = s.happiness > 80 && s.energy > 70 && Math.random() < 0.3
        const range = s.energy < LOW ? 30 : 90 // tired cats don't go far
        goTo(g, c.x + rand(-range, range), undefined, zoomies)
      } else if (g.time >= c.nextQuirk) {
        // little idle personality moments when content
        if (s.hunger >= LOW && s.energy >= LOW) {
          if (Math.random() < 0.5) flash(g, 'curious', 2.5, 'question')
          else flash(g, 'blep', 2.5)
        }
        c.nextQuirk = g.time + rand(12, 25)
      }
      break
  }
}

// ---- player actions
export function act(g: Game, a: Action) {
  const s = g.stats
  if (a === 'sleep' && g.cat.mode === 'sleep') {
    arrive(g)
    flash(g, 'grumpy', 2, 'anger')
    say(g, 'Mallow was woken up. Hmph.')
    return
  }
  if (a === 'clean') {
    // scooping is your job, so it works whatever Mallow is up to
    if (g.litter === 0 && s.clean > 90) return say(g, 'Everything is already spotless!')
    const wasDirty = g.litter > 0
    g.litter = 0
    s.clean = clamp(s.clean + 35)
    reward(g, wasDirty ? 3 : 0, 5)
    if (g.cat.mode === 'idle') flash(g, 'happy', 1.5, 'sparkle')
    return say(g, 'Scooped! Fresh and clean.')
  }
  if (busy(g)) return
  if (a === 'feed') {
    if (s.hunger > 92) {
      flash(g, 'blep', 2)
      return say(g, "Mallow isn't hungry right now.")
    }
    g.bowlFull = true
    goTo(g, SPOTS.bowl, 'eat')
  } else if (a === 'play') {
    if (s.energy < 15) {
      flash(g, 'sleepy', 2, 'zzz')
      return say(g, 'Too tired to play…')
    }
    goTo(g, PLAY_X, 'play', s.energy > 40)
  } else {
    if (s.energy > 90) {
      flash(g, 'excited', 2, 'sparkle')
      return say(g, "Mallow isn't sleepy!")
    }
    goTo(g, SPOTS.bed, 'sleep')
  }
}

export type PetResult = 'purr' | 'hiss' | 'asleep' | 'happy'

/** A tap on Mallow. Gentle pets make Mallow purr; rapid tapping makes Mallow hiss and stomp off. */
export function pet(g: Game): PetResult {
  const c = g.cat
  c.taps = c.taps.filter((t) => g.time - t < ANNOY_WINDOW)
  const sinceLast = c.taps.length ? g.time - c.taps[c.taps.length - 1] : Infinity
  c.taps.push(g.time)
  const hasty = sinceLast < 0.5 // jabs in quick succession don't count as affection
  const stillCross = c.mode === 'hiss' || (c.flash?.face === 'grumpy' && c.flash.until > g.time && c.flash.mark === 'anger')

  if (c.mode === 'sleep' && c.taps.length < ANNOY_TAPS) {
    if (!hasty) g.stats.happiness = clamp(g.stats.happiness + 2)
    say(g, 'Purr… (still asleep)')
    return 'asleep'
  }
  if (stillCross || c.taps.length >= ANNOY_TAPS) {
    const wasAsleep = c.mode === 'sleep'
    c.taps = []
    c.goal = undefined
    g.bowlFull = c.mode === 'eat' ? false : g.bowlFull
    g.stats.happiness = clamp(g.stats.happiness - (stillCross ? 4 : 10))
    c.flash = undefined
    setMode(g, 'hiss')
    if (!stillCross) say(g, wasAsleep ? 'Hsss! Who woke me up?!' : 'Hsss! Too much!')
    return 'hiss'
  }
  if (c.mode === 'eat' || c.mode === 'play' || c.mode === 'hop' || c.goal) {
    // busy: a pet still feels nice, but Mallow keeps doing their thing
    if (!hasty) g.stats.happiness = clamp(g.stats.happiness + 4)
    flash(g, 'happy', 1.2, 'heart')
    return 'happy'
  }
  // a longer purr gives a little less each time, so spamming isn't the best way to cheer Mallow up
  if (!hasty) g.stats.happiness = clamp(g.stats.happiness + (c.mode === 'purr' ? 4 : 8))
  if (!hasty && g.time - g.petRewardAt > 20) {
    g.petRewardAt = g.time
    reward(g, 1, 2)
  }
  c.flash = undefined
  if (c.mode !== 'purr') setMode(g, 'purr')
  c.purrUntil = g.time + PURR_TIME
  return 'purr'
}

// ---- mood + view
export function mood(g: Game): { face: FaceName; why: string } {
  const s = g.stats
  const m = g.cat.mode
  if (m === 'sleep') return { face: 'sleepy', why: 'asleep' }
  if (m === 'eat') return { face: 'happy', why: 'eating' }
  if (m === 'play' || m === 'run' || m === 'hop') return { face: 'excited', why: 'playing' }
  if (m === 'purr') return { face: 'happy', why: 'purring' }
  if (m === 'hiss') return { face: 'grumpy', why: 'annoyed' }
  if (m === 'litter') return { face: 'neutral', why: 'busy in the litter box' }
  if (s.hunger < LOW) return { face: 'grumpy', why: 'hungry' }
  if (s.clean < LOW) return { face: 'grumpy', why: g.litter > 0 ? 'the litter box is dirty' : 'feeling grubby' }
  if (s.energy < LOW) return { face: 'sleepy', why: 'tired' }
  if (s.happiness < 20) return { face: 'sad', why: 'lonely' }
  if (s.happiness >= 75 && s.hunger >= 50 && s.energy >= 50) return { face: 'happy', why: 'content' }
  return { face: 'neutral', why: 'okay' }
}

const ANIM_FOR: Record<Mode, AnimName> = {
  idle: 'idle', walk: 'walk', run: 'run', eat: 'eat', play: 'play', sleep: 'sleep', sad: 'hurt', hop: 'jump',
  purr: 'purr', hiss: 'hiss', litter: 'idle',
}

export type View = { anim: AnimName; t: number; face: FaceName; mark?: Mark; flip: boolean; x: number; lift: number }

export function view(g: Game): View {
  const c = g.cat
  const fl = c.flash && c.flash.until > g.time ? c.flash : undefined
  const face = fl?.face ?? mood(g).face
  const anim = ANIM_FOR[c.mode]
  // sitting poses face the viewer; only side poses turn around
  const sideways = anim === 'walk' || anim === 'run' || anim === 'jump'
  const lift = c.mode === 'hop' ? Math.round(Math.sin(Math.PI * Math.min(1, c.modeT / HOP_TIME)) * 10) : 0
  let mark = fl?.mark
  if (!mark && c.mode === 'idle') mark = MOOD_MARK[face as keyof typeof MOOD_MARK]
  return { anim, t: c.modeT, face, mark, flip: sideways && c.dir < 0, x: c.x, lift }
}

export const message = (g: Game) => (g.msg && g.msg.until > g.time ? g.msg.text : '')
export const isAsleep = (g: Game) => g.cat.mode === 'sleep'
export const isBusy = busy
export const inLitterBox = (g: Game) => g.cat.mode === 'litter'
