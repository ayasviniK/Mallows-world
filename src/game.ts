// Game state and rules. No React, no canvas: App.tsx calls tick() every frame and draws view().
import type { AnimName, FaceName, Mark } from './sprites'
import { MOOD_MARK } from './sprites'
import { FLOOR_Y, PLAY_X, ROOM_W, RUG, SHELF_X, SPOTS, WALL_BOTTOM, WINDOW_X, isNight } from './room'
import { CATNIP_COOLDOWN, CHASE_MAX_COINS, CHASE_TIME, STARTER_TOYS, isToyId, toyById, type Toy, type ToyId } from './toys'
import { DECOR, DECOR_SLOTS, decorById, isFree, type Decor, type DecorSlot } from './decor'
import { SLOTS, WEARS, wearById, type Outfit, type Slot } from './outfits'
import { MEAL_BONUS, TREATS_PER_DAY, foodById, isFoodId, mealtimeNow, type Food, type FoodId, type Pref } from './foods'

export type Stats = { hunger: number; energy: number; happiness: number; clean: number } // 0-100, higher is better
export type Action = 'feed' | 'play' | 'sleep' | 'clean'
type Mode =
  | 'idle' | 'walk' | 'run' | 'eat' | 'play' | 'sleep' | 'sad' | 'hop' | 'purr' | 'hiss' | 'litter' | 'chase' | 'box' | 'zoomies' | 'mellow'
  | 'groom' | 'yawn' | 'knead' | 'spin' | 'watch' | 'mischief' | 'hack' | 'brushed'
/** Little messes Mallow leaves around: tap them to tidy up. `at` is when it appeared (for the fall). */
/** Sounds and particles the view should play, at a spot in room pixels. */
export type FxKind = 'coin' | 'level' | 'meow' | 'chomp' | 'thud' | 'chirp' | 'swish' | 'tidy' | 'scoop' | 'hop' | 'pop'
export type Fx = { kind: FxKind; x: number; y: number }
export type Mess = { kind: 'book' | 'hairball'; x: number; at: number }
/** Things the UI should celebrate: coins earned, bond XP, level-ups, the daily gift. */
export type GameEvent = { kind: 'reward' | 'level' | 'gift' | 'note'; coins: number; xp: number; level?: number; text?: string }

export type Game = {
  stats: Stats
  cat: {
    x: number
    dir: 1 | -1
    mode: Mode
    modeT: number // seconds in current mode
    targetX: number
    goal?: 'eat' | 'play' | 'sleep' | 'litter' | 'box' | 'knead' | 'watch' | 'mischief' // what to do on arrival at targetX
    playToy?: 'yarn' | 'mouse'
    hopH?: number // how high the next hop goes
    moving?: boolean // during a chase
    idleFor: number
    flash?: { face: FaceName; mark?: Mark; until: number } // short reaction face (pet, refusals, quirks)
    nextQuirk: number
    purrUntil: number
    taps: number[] // recent pet times, to notice rapid tapping
    nextLitter: number // when Mallow next wants the litter box
    nextMeow: number // when Mallow may next meow for attention
  }
  msg?: { text: string; until: number }
  bowl: FoodId | null // what's in the bowl right now
  meal?: Meal // what eating the bowl will do, worked out when Mallow starts eating
  tasted: FoodId[] // foods Mallow has tried, so their likes and dislikes are known
  treats: { day: string; n: number }
  lastMeals: FoodId[] // the most recent meals, newest last (Mallow likes variety)
  mealClaimed: string // which breakfast/dinner bonus was already paid
  owned: ToyId[]
  wardrobe: string[] // clothes bought
  outfit: Outfit // what Mallow is wearing
  decorOwned: string[]
  decor: Decor // how the room looks
  catnipAt: number // real time of the last catnip (ms)
  chase?: Chase // a laser or feather round in progress
  mouse?: { x: number; tx: number; rounds: number } // the toy mouse while Mallow plays with it
  litter: number // 0 = freshly scooped, up to 3 = needs scooping badly
  messes: Mess[]
  brushes: number[] // when Mallow was last brushed (game time), for their patience
  coins: number
  xp: number // bond XP towards the next level
  level: number
  lastDaily: string // date of the last daily gift
  petRewardAt: number // pets only pay out once in a while
  events: GameEvent[]
  fx: Fx[]
  time: number // seconds since load, drives flashes and messages
}

/** A laser-pointer or feather-wand round. x/y is where the player is pointing, in room pixels. */
export type Chase = {
  kind: 'laser' | 'wand'
  x: number
  y: number
  has: boolean // is the pointer over the room?
  left: number // seconds remaining
  catches: number
  armed: boolean // the toy must move away after a catch before the next one counts
  lx: number
  ly: number
}

type Meal = { food: Food; pref: Pref; hunger: number; happiness: number; energy: number; clean: number; repeat: boolean }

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
const PLAY_TIME = 4
const HOP_TIME = 4 / 6 // 4 jump frames at 6 fps
const BOX_TIME = 8
const ZOOM_TIME = 6
const MELLOW_TIME = 4
const SAD_TIME = 4
const PURR_TIME = 2.5 // each pet keeps the purr going this long
const HISS_TIME = 1.4
const ANNOY_TAPS = 4 // this many taps...
const ANNOY_WINDOW = 2 // ...within this many seconds is too much
const LOW = 25
const GROOM_TIME = 4
const YAWN_TIME = 2.5 // 5 frames at 2 fps
const KNEAD_TIME = 5
const SPIN_TIME = 2.4
const WATCH_TIME = 7
const HACK_TIME = 1.6
const BRUSH_TIME = 3
const BRUSH_PATIENCE = 2 // brushes Mallow puts up with...
const BRUSH_WINDOW = 120 // ...in this many seconds
const MISCHIEF_HOP = 0.8 // when the hop at the shelf starts
const MISCHIEF_LIFT = 22

const clamp = (v: number) => Math.max(0, Math.min(100, v))
const rand = (a: number, b: number) => a + Math.random() * (b - a)

export function newGame(): Game {
  return {
    stats: { hunger: 80, energy: 80, happiness: 80, clean: 90 },
    cat: {
      x: 92, dir: 1, mode: 'idle', modeT: 0, targetX: ROOM_W / 2, idleFor: 2,
      nextQuirk: rand(8, 16), purrUntil: 0, taps: [], nextLitter: rand(60, 120), nextMeow: 20,
    },
    bowl: null,
    tasted: [],
    treats: { day: '', n: 0 },
    lastMeals: [],
    mealClaimed: '',
    owned: [...STARTER_TOYS],
    wardrobe: [],
    outfit: {},
    decorOwned: [],
    decor: {},
    catnipAt: 0,
    litter: 0,
    messes: [],
    brushes: [],
    coins: 30,
    xp: 0,
    level: 1,
    lastDaily: '',
    petRewardAt: -999,
    events: [],
    fx: [],
    time: 0,
  }
}

// ---- coins + bond level
/** Bond XP needed to go from `level` to the next one. */
export const xpNeeded = (level: number) => 30 + level * 20

const HEAD_Y = FLOOR_Y - 30 // roughly where Mallow's head is when sitting

function fx(g: Game, kind: FxKind, x = g.cat.x, y = HEAD_Y) {
  if (g.fx.length < 20) g.fx.push({ kind, x, y })
}

/** Hand the view the sounds and particles since it last asked. */
export function drainFx(g: Game): Fx[] {
  const f = g.fx
  g.fx = []
  return f
}

function reward(g: Game, coins: number, xp: number) {
  g.coins += coins
  g.xp += xp
  g.events.push({ kind: 'reward', coins, xp })
  if (coins > 0) fx(g, 'coin')
  while (g.xp >= xpNeeded(g.level)) {
    g.xp -= xpNeeded(g.level)
    g.level++
    g.coins += 10
    g.events.push({ kind: 'level', coins: 10, xp: 0, level: g.level })
    fx(g, 'level')
    const unlocked = [...WEARS, ...DECOR].filter((w) => w.level === g.level).map((w) => w.name)
    if (unlocked.length) g.events.push({ kind: 'note', coins: 0, xp: 0, text: `New in the closet & shop: ${unlocked.join(', ')}!` })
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
  bowl?: FoodId | null
  tasted?: FoodId[]
  treats?: { day: string; n: number }
  lastMeals?: FoodId[]
  mealClaimed?: string
  owned?: ToyId[]
  catnipAt?: number
  wardrobe?: string[]
  outfit?: Outfit
  decorOwned?: string[]
  decor?: Decor
  messes?: Mess[]
  savedAt: number
  asleep: boolean
}

export function save(g: Game) {
  const s: Save = {
    v: 2, stats: g.stats, coins: g.coins, xp: g.xp, level: g.level, litter: g.litter,
    lastDaily: g.lastDaily, bowl: g.bowl, tasted: g.tasted, treats: g.treats, lastMeals: g.lastMeals,
    mealClaimed: g.mealClaimed, owned: g.owned, catnipAt: g.catnipAt,
    wardrobe: g.wardrobe, outfit: g.outfit, decorOwned: g.decorOwned, decor: g.decor, messes: g.messes, savedAt: Date.now(), asleep: g.cat.mode === 'sleep',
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
    const foods = (v: unknown) => (Array.isArray(v) ? v.filter(isFoodId) : [])
    g.bowl = isFoodId(s.bowl) ? s.bowl : null
    g.tasted = [...new Set(foods(s.tasted))]
    g.lastMeals = foods(s.lastMeals).slice(-3)
    const tr = s.treats as { day?: unknown; n?: unknown } | undefined
    if (tr && typeof tr.day === 'string') g.treats = { day: tr.day, n: Math.max(0, Math.floor(num(tr.n, 0))) }
    g.mealClaimed = typeof s.mealClaimed === 'string' ? s.mealClaimed : ''
    if (Array.isArray(s.owned)) g.owned = [...new Set([...STARTER_TOYS, ...s.owned.filter(isToyId)])]
    g.catnipAt = num(s.catnipAt, 0)
    if (Array.isArray(s.wardrobe)) g.wardrobe = s.wardrobe.filter((id): id is string => typeof id === 'string' && !!wearById(id))
    if (Array.isArray(s.decorOwned)) g.decorOwned = s.decorOwned.filter((id): id is string => typeof id === 'string' && !!decorById(id))
    const dc = s.decor as Record<string, unknown> | undefined
    if (dc && typeof dc === 'object')
      for (const { id: slot } of DECOR_SLOTS) {
        const d = typeof dc[slot] === 'string' ? decorById(dc[slot] as string) : undefined
        if (d && d.slot === slot && (isFree(d) || g.decorOwned.includes(d.id))) g.decor[slot] = d.id
      }
    if (Array.isArray(s.messes))
      g.messes = (s.messes as Partial<Mess>[])
        .filter((m) => m && (m.kind === 'book' || m.kind === 'hairball') && typeof m.x === 'number' && Number.isFinite(m.x))
        .map((m) => ({ kind: m.kind!, x: m.x!, at: -99 }))
        .slice(0, 4)
    const o = s.outfit as Record<string, unknown> | undefined
    if (o && typeof o === 'object')
      for (const { id: slot } of SLOTS) {
        const w = typeof o[slot] === 'string' ? wearById(o[slot] as string) : undefined
        if (w && w.slot === slot) g.outfit[slot] = w.id
      }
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

// strolling over to knead, birdwatch or cause trouble can be interrupted by the player
const LAZY_GOALS = ['knead', 'watch', 'mischief']
const busy = (g: Game) =>
  (g.cat.goal !== undefined && !LAZY_GOALS.includes(g.cat.goal)) ||
  ['eat', 'play', 'sleep', 'hop', 'hiss', 'litter', 'chase', 'box', 'zoomies', 'mellow', 'mischief', 'hack', 'brushed'].includes(g.cat.mode)

export function tick(g: Game, dt: number) {
  dt = Math.min(dt, 0.25) // tab switches shouldn't teleport the cat
  g.time += dt
  const s = g.stats
  const c = g.cat
  c.modeT += dt

  // stats
  const asleep = c.mode === 'sleep'
  s.hunger = clamp(s.hunger - DECAY.hunger * dt * (asleep ? 0.5 : 1))
  const grubby = (g.litter >= 2 ? 2 : 1) * (g.messes.some((m) => m.kind === 'hairball') ? 1.5 : 1)
  s.clean = clamp(s.clean - DECAY.clean * dt * grubby) // a full litter box (or a hairball) makes everything grubby
  if (!asleep) {
    s.energy = clamp(s.energy - DECAY.energy * dt)
    const needy = s.hunger < LOW || s.energy < LOW || s.clean < LOW
    s.happiness = clamp(s.happiness - DECAY.happiness * dt * (needy ? 2 : 1))
  }

  if (g.mouse && Math.abs(g.mouse.tx - g.mouse.x) > 0.5) {
    const step = 70 * dt // mice are quicker than cats
    g.mouse.x += Math.sign(g.mouse.tx - g.mouse.x) * Math.min(step, Math.abs(g.mouse.tx - g.mouse.x))
  }
  if (g.chase) g.chase.left -= dt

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
    case 'eat': {
      if (!g.bowl) {
        arrive(g)
        break
      }
      const m = (g.meal ??= planMeal(g, foodById(g.bowl)!))
      const k = dt / m.food.eatTime
      s.hunger = clamp(s.hunger + m.hunger * k)
      s.happiness = clamp(s.happiness + m.happiness * k)
      s.energy = clamp(s.energy + m.energy * k)
      s.clean = clamp(s.clean + m.clean * k)
      if (Math.floor(c.modeT * 2) !== Math.floor((c.modeT - dt) * 2)) fx(g, 'chomp', c.x, FLOOR_Y - 8)
      if (c.modeT >= m.food.eatTime) finishMeal(g, m)
      break
    }
    case 'play': {
      const mouse = c.playToy === 'mouse' && g.mouse
      const k = mouse ? 0.5 / 0.6 : 1 // the mouse is two shorter rounds
      s.happiness = clamp(s.happiness + ((mouse ? 30 : 24) / PLAY_TIME) * dt * k)
      s.energy = clamp(s.energy - ((mouse ? 16 : 14) / PLAY_TIME) * dt * k)
      s.hunger = clamp(s.hunger - (4 / PLAY_TIME) * dt * k)
      const roundTime = mouse ? PLAY_TIME * 0.6 : PLAY_TIME
      if (mouse && c.modeT >= roundTime && g.mouse!.rounds < 1) {
        // the mouse "escapes": it skitters off and Mallow gives chase
        g.mouse!.rounds++
        g.mouse!.tx = mouseSpot(c.x)
        goTo(g, g.mouse!.tx - 18, 'play', true)
      } else if (c.modeT >= roundTime) {
        reward(g, 3, 8)
        c.hopH = 10
        setMode(g, 'hop') // a happy little hop to finish
      }
      break
    }
    case 'sleep':
      s.energy = clamp(s.energy + 5 * dt)
      if (s.energy >= 100) {
        arrive(g)
        reward(g, 0, 5)
        say(g, 'Mallow woke up refreshed!')
        setMode(g, 'yawn') // a big good-morning yawn
      }
      break
    case 'hop':
      if (c.modeT - dt <= 0) fx(g, 'hop', c.x, FLOOR_Y)
      if (c.modeT >= HOP_TIME) {
        if (g.chase) setMode(g, 'chase')
        else {
          g.mouse = undefined
          arrive(g)
        }
      }
      break
    case 'chase':
      tickChase(g, dt)
      break
    case 'box':
      s.happiness = clamp(s.happiness + (12 / BOX_TIME) * dt)
      s.energy = clamp(s.energy + (3 / BOX_TIME) * dt)
      if (c.modeT >= BOX_TIME) {
        reward(g, 1, 3)
        arrive(g)
      }
      break
    case 'zoomies': {
      s.happiness = clamp(s.happiness + (28 / ZOOM_TIME) * dt)
      s.energy = clamp(s.energy - (15 / ZOOM_TIME) * dt)
      const step = RUN_SPEED * 1.3 * dt
      if (Math.abs(c.targetX - c.x) <= step) {
        c.x = c.targetX
        // dash off the other way
        c.targetX = c.x < ROOM_W / 2 ? rand(ROOM_W / 2 + 20, MAX_X) : rand(MIN_X, ROOM_W / 2 - 20)
        c.dir = c.targetX > c.x ? 1 : -1
      } else c.x += step * c.dir
      if (c.modeT >= ZOOM_TIME) {
        reward(g, 2, 8)
        say(g, 'Mallow is feeling very… mellow.')
        setMode(g, 'mellow')
      }
      break
    }
    case 'mellow':
      if (c.modeT >= MELLOW_TIME) arrive(g)
      break
    case 'groom':
      s.clean = clamp(s.clean + (4 / GROOM_TIME) * dt)
      if (c.modeT >= GROOM_TIME) arrive(g)
      break
    case 'yawn':
      if (c.modeT >= YAWN_TIME) arrive(g)
      break
    case 'knead':
      s.happiness = clamp(s.happiness + (8 / KNEAD_TIME) * dt)
      if (c.modeT >= KNEAD_TIME) {
        reward(g, 1, 3)
        arrive(g)
      }
      break
    case 'spin': {
      // round and round after their own tail
      const d = Math.floor(c.modeT / 0.3) % 2 ? -1 : 1
      c.dir = d
      c.x = Math.max(MIN_X, Math.min(MAX_X, c.x + d * 30 * dt))
      s.happiness = clamp(s.happiness + (5 / SPIN_TIME) * dt)
      if (c.modeT >= SPIN_TIME) {
        flash(g, 'curious', 2.5, 'question')
        say(g, 'Mallow caught… their own tail? Hmm.')
        arrive(g)
      }
      break
    }
    case 'watch':
      s.happiness = clamp(s.happiness + (6 / WATCH_TIME) * dt)
      if (c.modeT >= 2 && c.modeT - dt < 2) say(g, 'Ek-ek-ek! Mallow chatters at the birds.')
      if (!isNight() && Math.floor(c.modeT / 1.7) !== Math.floor((c.modeT - dt) / 1.7)) fx(g, 'chirp', WINDOW_X, 40)
      if (c.modeT >= WATCH_TIME) {
        reward(g, 0, 2)
        arrive(g)
      }
      break
    case 'mischief': {
      // look up at the shelf… hop… and a book comes down
      const fall = MISCHIEF_HOP + HOP_TIME / 2
      if (c.modeT >= fall && c.modeT - dt < fall && !g.messes.some((m) => m.kind === 'book')) {
        g.messes.push({ kind: 'book', x: SHELF_X + 2, at: g.time })
        fx(g, 'thud', SHELF_X + 2, FLOOR_Y)
      }
      if (c.modeT >= MISCHIEF_HOP && c.modeT - dt < MISCHIEF_HOP) fx(g, 'hop', c.x, FLOOR_Y)
      if (c.modeT >= MISCHIEF_HOP + HOP_TIME + 0.6) {
        flash(g, 'blep', 3)
        say(g, 'Oops, a book fell. Mallow is not sorry. (Tap it to tidy up.)', 3.5)
        arrive(g)
      }
      break
    }
    case 'hack':
      if (c.modeT >= HACK_TIME) {
        if (!g.messes.some((m) => m.kind === 'hairball')) {
          const x = Math.max(MIN_X, Math.min(MAX_X, c.x + 16))
          g.messes.push({ kind: 'hairball', x, at: g.time })
          fx(g, 'pop', x, FLOOR_Y)
        }
        say(g, 'Hrk… a hairball. Brushing Mallow helps! (Tap it to clean up.)', 3.5)
        flash(g, 'grumpy', 2)
        arrive(g)
      }
      break
    case 'brushed':
      if (Math.floor(c.modeT / 0.63) !== Math.floor((c.modeT - dt) / 0.63)) fx(g, 'swish', c.x - 6, FLOOR_Y - 14)
      s.clean = clamp(s.clean + (22 / BRUSH_TIME) * dt)
      s.happiness = clamp(s.happiness + (6 / BRUSH_TIME) * dt)
      if (c.modeT >= BRUSH_TIME) {
        reward(g, 2, 5)
        flash(g, 'happy', 2, 'sparkle')
        say(g, 'So soft and shiny!')
        arrive(g)
      }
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
      } else if (g.bowl && s.hunger < 90 && c.modeT > 1) {
        goTo(g, SPOTS.bowl, 'eat') // food left in the bowl doesn't stay there long
      } else if (g.time >= c.nextLitter) {
        goTo(g, SPOTS.litter, 'litter')
      } else if (g.time >= c.nextMeow && needs(g)) {
        // meow for attention, saying (sort of) what's wrong
        c.nextMeow = g.time + rand(20, 32)
        flash(g, 'meow', 2, 'note')
        fx(g, 'meow')
        say(g, needs(g)!)
      } else if (c.modeT >= c.idleFor && g.owned.includes('box') && Math.random() < 0.15) {
        goTo(g, SPOTS.box, 'box') // if it fits, Mallow sits
      } else if (c.modeT >= c.idleFor) {
        const zoomies = s.happiness > 80 && s.energy > 70 && Math.random() < 0.3
        const range = s.energy < LOW ? 30 : 90 // tired cats don't go far
        goTo(g, c.x + rand(-range, range), undefined, zoomies)
      } else if (g.time >= c.nextQuirk) {
        quirk(g)
        c.nextQuirk = g.time + rand(10, 20)
      }
      break
  }
}

/** What Mallow would meow about right now, if anything. */
function needs(g: Game): string | null {
  const s = g.stats
  if (s.hunger < LOW) return g.bowl ? null : 'Mrrow! (Mallow is staring at the empty bowl.)'
  if (g.litter >= 2) return 'Mrrow! (Mallow glares at the litter box.)'
  if (s.clean < LOW) return 'Mrrow… (Mallow feels grubby. A brush would help.)'
  if (s.happiness < 35) return 'Mew? (Mallow wants some attention.)'
  return null
}

/** Little personality moments when Mallow has nothing else to do. Picked at random from what fits. */
function quirk(g: Game) {
  const s = g.stats
  const content = s.hunger >= LOW && s.energy >= LOW
  const options: [number, () => void][] = [
    [3, () => setMode(g, 'groom')],
    [s.energy < 60 ? 3 : 1, () => setMode(g, 'yawn')],
  ]
  if (g.outfit.hat)
    options.push([1, () => {
      flash(g, 'grumpy', 2)
      say(g, 'Mallow tries to shake the hat off… then decides it is fine.')
    }])
  if (content) options.push([2, () => flash(g, Math.random() < 0.5 ? 'curious' : 'blep', 2.5, Math.random() < 0.5 ? 'question' : undefined)])
  if (s.happiness > 60) options.push([2, () => goTo(g, RUG.x - 6 + rand(-8, 8), 'knead')])
  if (s.happiness > 60 && s.energy > 50) options.push([1, () => setMode(g, 'spin')])
  if (!isNight()) options.push([2, () => goTo(g, WINDOW_X, 'watch')])
  if (s.energy > 30 && !g.messes.some((m) => m.kind === 'book')) options.push([s.happiness < 60 ? 2 : 1, () => goTo(g, SHELF_X, 'mischief')])
  if (s.clean < 35 && !g.messes.some((m) => m.kind === 'hairball')) options.push([3, () => setMode(g, 'hack')])
  let r = Math.random() * options.reduce((t, [w]) => t + w, 0)
  for (const [w, fn] of options) if ((r -= w) < 0) return fn()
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
    fx(g, 'scoop', SPOTS.litter, FLOOR_Y - 12)
    s.clean = clamp(s.clean + 35)
    reward(g, wasDirty ? 3 : 0, 5)
    if (g.cat.mode === 'idle') flash(g, 'happy', 1.5, 'sparkle')
    return say(g, 'Scooped! Fresh and clean.')
  }
  if (busy(g)) return
  if (a === 'feed') {
    serve(g, 'kibble')
  } else if (a === 'play') {
    play(g, 'yarn')
  } else {
    if (s.energy > 90) {
      flash(g, 'excited', 2, 'sparkle')
      return say(g, "Mallow isn't sleepy!")
    }
    goTo(g, SPOTS.bed, 'sleep')
  }
}

/** Why Mallow can't be brushed right now, or null. */
export function cantBrush(g: Game): string | null {
  if (g.cat.mode === 'sleep') return 'Mallow is asleep'
  if (g.cat.mode === 'brushed') return 'Already brushing'
  if (busy(g)) return 'Mallow is busy'
  return null
}

/** Brush Mallow: cleaner and happier, but only so many times in a row. */
export function brush(g: Game): boolean {
  const why = cantBrush(g)
  if (why) {
    say(g, why + '.')
    return false
  }
  const c = g.cat
  g.brushes = g.brushes.filter((t) => g.time - t < BRUSH_WINDOW)
  c.goal = undefined
  if (g.brushes.length >= BRUSH_PATIENCE) {
    g.stats.happiness = clamp(g.stats.happiness - 3)
    setMode(g, 'idle')
    flash(g, 'grumpy', 3, 'anger')
    say(g, 'Mallow has had enough brushing for now. Hmph.')
    return false
  }
  g.brushes.push(g.time)
  setMode(g, 'brushed')
  say(g, 'Brush, brush… Mallow leans right into it.', BRUSH_TIME)
  return true
}

/** Tidy up a mess the player tapped. */
export function tidy(g: Game, i: number) {
  const m = g.messes[i]
  if (!m) return
  g.messes.splice(i, 1)
  fx(g, 'tidy', m.x, FLOOR_Y - 2)
  reward(g, 1, 2)
  if (m.kind === 'hairball') g.stats.clean = clamp(g.stats.clean + 4)
  say(g, m.kind === 'book' ? 'Book back on the shelf.' : 'Hairball cleaned up. Ew.')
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
    g.meal = undefined // a half-eaten bowl waits for later
    g.stats.happiness = clamp(g.stats.happiness - (stillCross ? 4 : 10))
    c.flash = undefined
    setMode(g, 'hiss')
    if (!stillCross) say(g, wasAsleep ? 'Hsss! Who woke me up?!' : 'Hsss! Too much!')
    return 'hiss'
  }
  if (['eat', 'play', 'hop', 'box', 'zoomies', 'mellow', 'chase', 'mischief', 'hack', 'brushed'].includes(c.mode) || c.goal) {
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

// ---- toys
const mouseSpot = (from: number) => {
  // somewhere on the open floor, not right where Mallow already is
  let x = rand(64, 196)
  if (Math.abs(x - from - 18) < 30) x = x > 130 ? x - 50 : x + 50
  return Math.round(x)
}

export const ownsToy = (g: Game, id: ToyId) => g.owned.includes(id)
export const catnipReadyIn = (g: Game) => Math.max(0, g.catnipAt + CATNIP_COOLDOWN - Date.now())

/** Why this toy can't be played with right now, or null if it can. */
export function cantPlay(g: Game, t: Toy): string | null {
  if (!t.consumable && !ownsToy(g, t.id)) return 'Not yours yet'
  if (g.cat.mode === 'sleep') return 'Mallow is asleep'
  if (busy(g)) return 'Mallow is busy'
  if (g.stats.energy < t.minEnergy) return 'Too tired to play'
  if (t.id === 'catnip' && catnipReadyIn(g) > 0) return `Ready in ${Math.ceil(catnipReadyIn(g) / 60000)} min`
  if (t.consumable && g.coins < t.price) return 'Not enough coins'
  return null
}

export function buyToy(g: Game, id: ToyId): boolean {
  const t = toyById(id)!
  if (t.consumable || ownsToy(g, id) || g.coins < t.price) return false
  g.coins -= t.price
  g.owned = [...g.owned, id]
  g.events.push({ kind: 'note', coins: 0, xp: 0, text: `New toy: ${t.name}!` })
  return true
}

export function play(g: Game, id: ToyId): boolean {
  const t = toyById(id)!
  const why = cantPlay(g, t)
  if (why) {
    if (why === 'Too tired to play') {
      flash(g, 'sleepy', 2, 'zzz')
      say(g, 'Too tired to play…')
    }
    return false
  }
  const c = g.cat
  c.flash = undefined
  switch (id) {
    case 'yarn':
      c.playToy = 'yarn'
      goTo(g, PLAY_X, 'play', g.stats.energy > 40)
      break
    case 'mouse': {
      const x = mouseSpot(c.x)
      g.mouse = { x, tx: x, rounds: 0 }
      c.playToy = 'mouse'
      goTo(g, x - 18, 'play', true)
      break
    }
    case 'laser':
    case 'wand':
      g.chase = { kind: id, x: c.x, y: FLOOR_Y, has: false, left: CHASE_TIME, catches: 0, armed: true, lx: -99, ly: -99 }
      setMode(g, 'chase')
      say(g, id === 'laser' ? 'A red dot?! Mallow is ready…' : 'Mallow spots the feather…', 2)
      break
    case 'box':
      goTo(g, SPOTS.box, 'box')
      break
    case 'catnip':
      g.coins -= t.price
      g.catnipAt = Date.now()
      c.targetX = c.x < ROOM_W / 2 ? MAX_X - 10 : MIN_X + 10
      c.dir = c.targetX > c.x ? 1 : -1
      setMode(g, 'zoomies')
      say(g, 'Catnip! Mallow goes WILD!')
      break
  }
  return true
}

const onFloor = (y: number) => y >= WALL_BOTTOM

function tickChase(g: Game, dt: number) {
  const c = g.cat
  const s = g.stats
  const ch = g.chase
  if (!ch) return arrive(g)
  s.energy = clamp(s.energy - 0.6 * dt)
  s.hunger = clamp(s.hunger - 0.1 * dt)
  s.happiness = clamp(s.happiness + 0.3 * dt)
  if (ch.left <= 0 || s.energy < 8) return endChase(g)
  c.moving = false
  if (!ch.has) return
  const laser = ch.kind === 'laser'
  // a dot up on the wall is out of reach: Mallow just sits under it and stares
  const tx = Math.max(MIN_X, Math.min(MAX_X, ch.x))
  const dx = tx - c.x
  const speed = (laser ? RUN_SPEED * 1.15 : WALK_SPEED * 2.4) * dt
  if (Math.abs(dx) > 1.5) {
    c.dir = dx > 0 ? 1 : -1
    c.x += c.dir * Math.min(Math.abs(dx), speed)
    c.moving = true
  }
  if (!ch.armed && Math.hypot(ch.x - ch.lx, ch.y - ch.ly) > (laser ? 30 : 18)) ch.armed = true
  const reach = laser ? onFloor(ch.y) && Math.abs(ch.x - c.x) < 5 : Math.abs(ch.x - c.x) < 8 && ch.y > FLOOR_Y - 54
  if (ch.armed && reach) {
    ch.armed = false
    ch.lx = ch.x
    ch.ly = ch.y
    ch.catches++
    s.happiness = clamp(s.happiness + 2)
    // pounce on the dot; leap up at the feather
    c.hopH = laser ? 5 : Math.max(4, Math.min(26, FLOOR_Y - 32 - ch.y + 8))
    c.moving = false
    setMode(g, 'hop')
  }
}

/** Finish a laser or feather round (time up, too tired, or the player stopped). */
export function endChase(g: Game) {
  const ch = g.chase
  if (!ch) return
  g.chase = undefined
  g.cat.moving = false
  const n = ch.catches
  const paid = Math.min(n, CHASE_MAX_COINS)
  reward(g, paid, 4 + 2 * paid)
  if (n === 0) say(g, 'No catches… Mallow looks a bit puzzled.')
  else if (ch.kind === 'laser') say(g, `${n} pounce${n === 1 ? '' : 's'}! Mallow finally "caught" the dot.`)
  else say(g, `${n} leap${n === 1 ? '' : 's'}! What an athlete.`)
  if (g.cat.mode === 'chase' || g.cat.mode === 'hop') arrive(g)
  flash(g, n > 0 ? 'happy' : 'curious', 2, n > 0 ? 'heart' : 'question')
}

/** The player points at the room (room pixels), or leaves it (null). */
export function aim(g: Game, x: number | null, y = 0) {
  const ch = g.chase
  if (!ch) return
  if (x === null) {
    ch.has = false
    return
  }
  ch.has = true
  ch.x = x
  ch.y = ch.kind === 'wand' ? Math.min(y, FLOOR_Y) : y
}

// ---- wardrobe
/** Coats unlock with bond level; everything else is bought once. */
export function hasWear(g: Game, id: string) {
  const w = wearById(id)
  if (!w) return false
  if (w.slot === 'coat') return g.level >= (w.level ?? 1)
  return g.wardrobe.includes(id)
}

/** Why this item can't be bought right now, or null if it can. */
export function cantBuyWear(g: Game, id: string): string | null {
  const w = wearById(id)!
  if (hasWear(g, id)) return null
  if (w.level && g.level < w.level) return `Unlocks at bond level ${w.level}`
  if (g.coins < w.price) return 'Not enough coins'
  return null
}

export function buyWear(g: Game, id: string): boolean {
  const w = wearById(id)
  if (!w || hasWear(g, id) || cantBuyWear(g, id)) return false
  g.coins -= w.price
  g.wardrobe = [...g.wardrobe, id]
  wear(g, w.slot, id)
  return true
}

/** Put an item on (or take the slot off with undefined). */
export function wear(g: Game, slot: Slot, id: string | undefined) {
  if (id !== undefined && !hasWear(g, id)) return
  g.outfit = { ...g.outfit, [slot]: id }
  if (id === undefined) delete g.outfit[slot]
  if (id && g.cat.mode === 'idle') {
    // new clothes get a good look
    flash(g, slot === 'coat' ? 'excited' : 'curious', 2, slot === 'coat' ? 'sparkle' : 'question')
  }
}

// ---- room decor
export const hasDecor = (g: Game, id: string) => {
  const d = decorById(id)
  return !!d && (isFree(d) || g.decorOwned.includes(id))
}

export function cantBuyDecor(g: Game, id: string): string | null {
  const d = decorById(id)!
  if (hasDecor(g, id)) return null
  if (d.level && g.level < d.level) return `Unlocks at bond level ${d.level}`
  if (g.coins < d.price) return 'Not enough coins'
  return null
}

export function buyDecor(g: Game, id: string): boolean {
  const d = decorById(id)
  if (!d || hasDecor(g, id) || cantBuyDecor(g, id)) return false
  g.coins -= d.price
  g.decorOwned = [...g.decorOwned, id]
  placeDecor(g, d.slot, id)
  reward(g, 0, 3) // a nicer home is good for the bond
  return true
}

export function placeDecor(g: Game, slot: DecorSlot, id: string) {
  if (!hasDecor(g, id)) return
  g.decor = { ...g.decor, [slot]: id }
  if (g.cat.mode === 'idle') {
    flash(g, 'curious', 2, 'question')
    say(g, 'Mallow inspects the new look…', 2)
  }
}

// ---- kitchen
export const treatsToday = (g: Game) => (g.treats.day === today() ? g.treats.n : 0)
export const knowsPref = (g: Game, id: FoodId) => g.tasted.includes(id)

/** Why this food can't be served right now, or null if it can. */
export function cantServe(g: Game, f: Food): string | null {
  if (g.bowl) return 'There is still food in the bowl'
  if (g.cat.mode === 'sleep') return 'Mallow is asleep'
  if (busy(g)) return 'Mallow is busy'
  if (f.treat && treatsToday(g) >= TREATS_PER_DAY) return 'No more treats today'
  if (g.stats.hunger > (f.treat ? 98 : 92)) return "Mallow isn't hungry"
  if (g.coins < f.price) return 'Not enough coins'
  return null
}

/** Pay for a food, put it in the bowl, and send Mallow over. */
export function serve(g: Game, id: FoodId): boolean {
  const f = foodById(id)!
  const why = cantServe(g, f)
  if (why) {
    if (why === "Mallow isn't hungry") {
      flash(g, 'blep', 2)
      say(g, "Mallow isn't hungry right now.")
    }
    return false
  }
  g.coins -= f.price
  if (f.treat) g.treats = { day: today(), n: treatsToday(g) + 1 }
  g.bowl = f.id
  g.meal = undefined
  // good stuff is worth running for
  goTo(g, SPOTS.bowl, 'eat', g.stats.energy > 40 && (f.pref === 'love' || f.treat === true))
  return true
}

function planMeal(g: Game, food: Food): Meal {
  const recent = g.lastMeals.slice(-2)
  const repeat = !food.treat && recent.length === 2 && recent.every((id) => id === food.id)
  let hunger = food.hunger
  let happiness = food.happiness
  if (food.pref === 'love') happiness += 6
  if (food.pref === 'meh') happiness *= 0.5
  if (food.pref === 'dislike') {
    hunger *= 0.6 // only eats some of it
    happiness = -4
  }
  if (repeat && happiness > 0) happiness *= 0.5
  return { food, pref: food.pref, hunger, happiness, energy: food.energy ?? 0, clean: food.clean ?? 0, repeat }
}

function finishMeal(g: Game, m: Meal) {
  const f = m.food
  g.bowl = null
  g.meal = undefined
  g.lastMeals = [...g.lastMeals, f.id].slice(-3)
  g.cat.nextLitter = Math.min(g.cat.nextLitter, g.time + rand(40, 80)) // what goes in...
  if (!g.tasted.includes(f.id)) {
    g.tasted = [...g.tasted, f.id]
    const verb = { love: 'loves', like: 'likes', meh: "doesn't care much for", dislike: 'dislikes' }[m.pref]
    g.events.push({ kind: 'note', coins: 0, xp: 0, text: `Discovered: Mallow ${verb} ${f.name.toLowerCase()}!` })
  }
  const meal = !f.treat && mealtimeNow()
  const mealKey = meal ? `${today()}-${meal.name}` : ''
  if (meal && g.mealClaimed !== mealKey) {
    g.mealClaimed = mealKey
    g.coins += MEAL_BONUS
    g.events.push({ kind: 'note', coins: MEAL_BONUS, xp: 0, text: `${meal.name} on time! +${MEAL_BONUS}` })
  }
  reward(g, 2, m.pref === 'love' ? 10 : 6)

  const name = f.name.toLowerCase()
  if (m.pref === 'dislike') {
    flash(g, 'grumpy', 2.5, 'anger')
    say(g, `Blegh. Mallow is not a fan of ${name}.`)
  } else if (m.repeat) {
    flash(g, 'neutral', 2.5, 'question')
    say(g, `${f.name} again…? Mallow likes variety.`)
  } else if (m.pref === 'love') {
    flash(g, 'excited', 2.5, 'sparkle')
    say(g, `Mallow LOVES ${name}!`)
    return setMode(g, 'hop')
  } else if (m.pref === 'meh') {
    flash(g, 'neutral', 2)
    say(g, `${f.name}? It's… fine.`)
  } else {
    flash(g, 'happy', 2, 'heart')
    say(g, `Yum, ${name}!`)
  }
  arrive(g)
}

// ---- mood + view
export function mood(g: Game): { face: FaceName; why: string } {
  const s = g.stats
  const m = g.cat.mode
  if (m === 'sleep') return { face: 'sleepy', why: 'asleep' }
  if (m === 'eat') {
    const pref = g.meal?.pref
    if (pref === 'dislike') return { face: 'grumpy', why: 'not a fan of this' }
    return { face: pref === 'love' ? 'excited' : 'happy', why: pref === 'love' ? 'loving this meal' : 'eating' }
  }
  if (m === 'play' || m === 'run' || m === 'hop') return { face: 'excited', why: 'playing' }
  if (m === 'purr') return { face: 'happy', why: 'purring' }
  if (m === 'hiss') return { face: 'grumpy', why: 'annoyed' }
  if (m === 'litter') return { face: 'neutral', why: 'busy in the litter box' }
  if (m === 'chase') return { face: 'excited', why: g.chase?.kind === 'wand' ? 'eyeing the feather' : 'hunting the red dot' }
  if (m === 'box') return { face: 'happy', why: 'cozy in the box' }
  if (m === 'zoomies') return { face: 'excited', why: 'ZOOMIES' }
  if (m === 'mellow') return { face: 'content', why: 'blissed out' }
  if (m === 'groom') return { face: 'content', why: 'grooming' }
  if (m === 'yawn') return { face: 'sleepy', why: 'yawning' }
  if (m === 'knead') return { face: 'content', why: 'making biscuits' }
  if (m === 'spin') return { face: 'excited', why: 'chasing their tail' }
  if (m === 'watch') return { face: 'curious', why: isNight() ? 'gazing at the stars' : 'watching birds' }
  if (m === 'mischief') return { face: 'curious', why: 'up to something…' }
  if (m === 'hack') return { face: 'grumpy', why: 'hrk… hrk…' }
  if (m === 'brushed') return { face: 'happy', why: 'being brushed' }
  if (s.hunger < LOW) return { face: 'grumpy', why: 'hungry' }
  if (s.clean < LOW) return { face: 'grumpy', why: g.litter > 0 ? 'the litter box is dirty' : 'feeling grubby' }
  if (s.energy < LOW) return { face: 'sleepy', why: 'tired' }
  if (s.happiness < 20) return { face: 'sad', why: 'lonely' }
  if (s.happiness >= 75 && s.hunger >= 50 && s.energy >= 50) return { face: 'happy', why: 'content' }
  return { face: 'neutral', why: 'okay' }
}

const ANIM_FOR: Record<Mode, AnimName> = {
  idle: 'idle', walk: 'walk', run: 'run', eat: 'eat', play: 'play', sleep: 'sleep', sad: 'hurt', hop: 'jump',
  purr: 'purr', hiss: 'hiss', litter: 'idle', chase: 'idle', box: 'idle', zoomies: 'run', mellow: 'idle',
  groom: 'groom', yawn: 'yawn', knead: 'knead', spin: 'run', watch: 'idle', mischief: 'idle', hack: 'hurt', brushed: 'purr',
}

export type View = { anim: AnimName; t: number; face: FaceName; mark?: Mark; flip: boolean; x: number; lift: number }

export function view(g: Game): View {
  const c = g.cat
  const fl = c.flash && c.flash.until > g.time ? c.flash : undefined
  let face = fl?.face ?? mood(g).face
  let anim = ANIM_FOR[c.mode]
  if (c.mode === 'chase' && c.moving) anim = g.chase?.kind === 'laser' ? 'run' : 'walk'
  if (c.mode === 'zoomies') face = Math.floor(c.modeT * 2) % 3 === 2 ? 'blep' : 'excited'
  // sitting poses face the viewer; only side poses turn around
  const hopArc = (t: number, h: number) => Math.round(Math.sin(Math.PI * Math.min(1, t / HOP_TIME)) * h)
  let lift = c.mode === 'hop' ? hopArc(c.modeT, c.hopH ?? 10) : 0
  let t = c.modeT
  if (c.mode === 'mischief' && c.modeT >= MISCHIEF_HOP && c.modeT < MISCHIEF_HOP + HOP_TIME) {
    anim = 'jump'
    t = c.modeT - MISCHIEF_HOP
    lift = hopArc(t, MISCHIEF_LIFT)
  }
  const sideways = anim === 'walk' || anim === 'run' || anim === 'jump'
  let mark = fl?.mark
  if (!mark && c.mode === 'idle') mark = MOOD_MARK[face as keyof typeof MOOD_MARK]
  return { anim, t, face, mark, flip: sideways && c.dir < 0, x: c.x, lift }
}

export const message = (g: Game) => (g.msg && g.msg.until > g.time ? g.msg.text : '')
export const isAsleep = (g: Game) => g.cat.mode === 'sleep'
export const isBusy = busy
export const inLitterBox = (g: Game) => g.cat.mode === 'litter'
