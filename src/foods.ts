// The kitchen menu. Each food has a price, what it does for Mallow, and how Mallow secretly feels about it.
import { FOOD_ICONS, bowlWith, type Sprite } from './sprites'

export type FoodId = keyof typeof FOOD_ICONS
/** Mallow's private opinion of a food. The player only finds out after serving it once. */
export type Pref = 'love' | 'like' | 'meh' | 'dislike'

export type Food = {
  id: FoodId
  name: string
  blurb: string
  price: number
  hunger: number
  happiness: number
  energy?: number
  clean?: number
  pref: Pref
  treat?: boolean // small, limited per day, fine even when Mallow is nearly full
  eatTime: number
  icon: Sprite
  bowl: Sprite // the bowl with this food in it
}

const food = (f: Omit<Food, 'icon' | 'bowl'> & { colors: [string, string] }): Food => {
  const { colors, ...rest } = f
  return { ...rest, icon: FOOD_ICONS[f.id], bowl: bowlWith(colors[0], colors[1]) }
}

export const FOODS: Food[] = [
  food({ id: 'kibble', name: 'Kibble', blurb: 'Crunchy everyday dinner.', price: 0, hunger: 30, happiness: 2, pref: 'like', eatTime: 3, colors: ['F', 'f'] }),
  food({ id: 'wet', name: 'Pâté', blurb: 'Smooth wet food from a tin.', price: 4, hunger: 40, happiness: 6, pref: 'like', eatTime: 3, colors: ['z', 'W'] }),
  food({ id: 'chicken', name: 'Chicken', blurb: 'Plain, cooked, no bones. Gives a little pep.', price: 7, hunger: 40, happiness: 6, energy: 6, pref: 'like', eatTime: 3, colors: ['q', 'l'] }),
  food({ id: 'tuna', name: 'Tuna', blurb: 'Smelly in the best way.', price: 8, hunger: 35, happiness: 10, pref: 'love', eatTime: 3, colors: ['i', 'b'] }),
  food({ id: 'salmon', name: 'Salmon', blurb: 'A fancy fillet for a fancy cat.', price: 10, hunger: 45, happiness: 12, pref: 'love', eatTime: 3.5, colors: ['E', 'h'] }),
  food({ id: 'milk', name: 'Cat milk', blurb: 'Lactose-free, made for cats.', price: 5, hunger: 15, happiness: 8, pref: 'meh', eatTime: 2.5, colors: ['c', 'C'] }),
  food({ id: 'pumpkin', name: 'Pumpkin', blurb: 'Good for the tummy. Vets approve.', price: 5, hunger: 20, happiness: 0, clean: 12, pref: 'dislike', eatTime: 3, colors: ['v', 't'] }),
  food({ id: 'treat', name: 'Fishy treat', blurb: 'A crunchy snack. Max 3 a day!', price: 3, hunger: 8, happiness: 12, pref: 'love', treat: true, eatTime: 1.5, colors: ['F', 'f'] }),
]

export const foodById = (id: string) => FOODS.find((f) => f.id === id)
export const isFoodId = (id: unknown): id is FoodId => typeof id === 'string' && !!foodById(id)

export const PREF_LABEL: Record<Pref, string> = { love: 'Loves it', like: 'Likes it', meh: 'Meh', dislike: 'Dislikes it' }

export const TREATS_PER_DAY = 3
export const MEAL_BONUS = 3
/** Breakfast and dinner windows (local hours). Serving a meal then pays a small bonus, once per window. */
export const MEALTIMES = [
  { name: 'Breakfast', from: 7, to: 10 },
  { name: 'Dinner', from: 17, to: 20 },
]
export function mealtimeNow(d = new Date()) {
  const h = d.getHours()
  return MEALTIMES.find((m) => h >= m.from && h < m.to)
}
export function nextMealtime(d = new Date()) {
  const h = d.getHours()
  return MEALTIMES.find((m) => h < m.from) ?? MEALTIMES[0]
}
