// The toy box. Some toys are Mallow's from the start, some are bought once, and catnip is used up.
import { TOY_ICONS, type Sprite } from './sprites'

export type ToyId = keyof typeof TOY_ICONS

export type Toy = {
  id: ToyId
  name: string
  blurb: string
  tag: string
  price: number
  consumable?: boolean // paid every time (catnip)
  minEnergy: number
  effects: [string, number][]
  icon: Sprite
}

const toy = (t: Omit<Toy, 'icon'>): Toy => ({ ...t, icon: TOY_ICONS[t.id] })

export const TOYS: Toy[] = [
  toy({ id: 'yarn', name: 'Yarn ball', blurb: 'Batting practice. A classic.', tag: 'starter', price: 0, minEnergy: 15, effects: [['happy', 24], ['energy', -14]] }),
  toy({ id: 'laser', name: 'Laser pointer', blurb: 'Mini-game: sweep the red dot around and Mallow pounces. Keep it moving!', tag: 'mini-game', price: 0, minEnergy: 20, effects: [['coins', 10], ['energy', -12]] }),
  toy({ id: 'wand', name: 'Feather wand', blurb: 'Mini-game: dangle the feather and watch Mallow leap for it.', tag: 'mini-game', price: 12, minEnergy: 20, effects: [['coins', 10], ['happy', 20]] }),
  toy({ id: 'mouse', name: 'Toy mouse', blurb: 'Pounce, bat, chase, pounce again.', tag: 'toy', price: 15, minEnergy: 15, effects: [['happy', 30], ['energy', -16]] }),
  toy({ id: 'box', name: 'Cardboard box', blurb: 'The best toy comes free with a delivery. Mallow will hop in on their own, too.', tag: 'room item', price: 25, minEnergy: 0, effects: [['happy', 12], ['energy', 3]] }),
  toy({ id: 'catnip', name: 'Catnip', blurb: 'Instant zoomies, then a very chill cat. Needs a break between doses.', tag: 'one use', price: 6, consumable: true, minEnergy: 25, effects: [['happy', 28], ['energy', -15]] }),
]

export const toyById = (id: string) => TOYS.find((t) => t.id === id)
export const isToyId = (id: unknown): id is ToyId => typeof id === 'string' && !!toyById(id)

export const STARTER_TOYS: ToyId[] = ['yarn', 'laser']
export const CHASE_TIME = 20 // seconds per laser / feather round
export const CHASE_MAX_COINS = 10
export const CATNIP_COOLDOWN = 30 * 60 * 1000 // real cats stop reacting for a while, too
