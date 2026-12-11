// The care overlay: scoop the litter box or brush Mallow.
import { cantBrush, type Game } from './game'
import { BRUSH, SCOOP, type Sprite } from './sprites'
import { PixelIcon } from './ui'

type Card = { id: 'clean' | 'brush'; name: string; blurb: string; icon: Sprite; fx: string[]; why: string | null; key: string }

export function Care({ game: g, onPick }: { game: Game; onPick: (id: 'clean' | 'brush') => void }) {
  const box = ['Fresh and clean', 'Could use a scoop', 'Getting smelly', 'Really needs a scoop!'][g.litter]
  const cards: Card[] = [
    {
      id: 'clean', name: 'Scoop the litter', blurb: `${box}. Mallow uses it on their own.`, icon: SCOOP, key: 'C',
      fx: ['+35 clean'], why: g.litter === 0 && g.stats.clean > 90 ? 'Already spotless' : null,
    },
    {
      id: 'brush', name: 'Brush Mallow', blurb: 'Fewer hairballs, shinier fur. Mallow only puts up with it so often.', icon: BRUSH, key: 'B',
      fx: ['+22 clean', '+6 happy'], why: cantBrush(g),
    },
  ]
  return (
    <div className="kitchen care">
      <div className="foods">
        {cards.map((c) => (
          <button key={c.id} className="food" disabled={!!c.why} onClick={() => onPick(c.id)}>
            <span className="food-art"><PixelIcon sprite={c.icon} scale={4} /></span>
            <span className="food-name">{c.name}</span>
            <span className="food-blurb">{c.blurb}</span>
            <span className="food-tags">
              {c.fx.map((f) => <i key={f} className={`fx fx-${f.split(' ')[1]}`}>{f}</i>)}
            </span>
            <span className="price">{c.why ?? `Free · key ${c.key}`}</span>
          </button>
        ))}
      </div>
    </div>
  )
}
