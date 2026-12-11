// The kitchen overlay: pick a food, pay for it, and Mallow trots over to the bowl.
import { FOODS, MEAL_BONUS, PREF_LABEL, TREATS_PER_DAY, mealtimeNow, nextMealtime, type Food, type FoodId } from './foods'
import { cantServe, knowsPref, treatsToday, type Game } from './game'
import { COIN, MARKS } from './sprites'
import { PixelIcon } from './ui'

const hour = (h: number) => `${h % 12 || 12} ${h < 12 ? 'am' : 'pm'}`

function effects(f: Food) {
  const out: [string, number][] = [['food', f.hunger], ['happy', f.happiness]]
  if (f.energy) out.push(['energy', f.energy])
  if (f.clean) out.push(['clean', f.clean])
  return out.filter(([, v]) => v > 0)
}

export function Kitchen({ game: g, onServe }: { game: Game; onServe: (id: FoodId) => void }) {
  const meal = mealtimeNow()
  const claimed = meal && g.mealClaimed.endsWith(meal.name)
  const next = nextMealtime()
  const treats = treatsToday(g)

  return (
    <div className="kitchen">
      <div className="kitchen-status">
        <span className={`tag ${meal && !claimed ? 'hot' : ''}`}>
          {meal
            ? claimed
              ? `${meal.name} served. Nice!`
              : `It's ${meal.name.toLowerCase()} time! A meal now earns +${MEAL_BONUS} coins.`
            : `Next mealtime: ${next.name.toLowerCase()} at ${hour(next.from)}`}
        </span>
        <span className="tag">Treats today: {treats}/{TREATS_PER_DAY}</span>
        <span className="tag coins-tag">
          <PixelIcon sprite={COIN} scale={2} /> {g.coins}
        </span>
      </div>

      <div className="foods">
        {FOODS.map((f) => {
          const why = cantServe(g, f)
          const known = knowsPref(g, f.id)
          const fav = known && f.pref === 'love'
          return (
            <button key={f.id} className={`food${fav ? ' fav' : ''}`} disabled={!!why} onClick={() => onServe(f.id)}>
              <span className="food-art">
                <PixelIcon sprite={f.icon} scale={4} />
                {fav && <span className="food-heart"><PixelIcon sprite={MARKS.heart} scale={2} /></span>}
              </span>
              <span className="food-name">{f.name}</span>
              <span className="food-blurb">{f.blurb}</span>
              <span className="food-tags">
                {effects(f).map(([k, v]) => (
                  <i key={k} className={`fx fx-${k}`}>+{v} {k}</i>
                ))}
              </span>
              <span className={`pref ${known ? f.pref : 'unknown'}`} title={known ? '' : 'Serve it once to find out'}>
                {known ? PREF_LABEL[f.pref] : '??? try it'}
              </span>
              <span className="price">
                {why ? (
                  <span className="why">{why}</span>
                ) : f.price ? (
                  <>
                    Serve · <PixelIcon sprite={COIN} scale={1} /> {f.price}
                  </>
                ) : (
                  'Serve · free'
                )}
              </span>
            </button>
          )
        })}
      </div>
    </div>
  )
}
