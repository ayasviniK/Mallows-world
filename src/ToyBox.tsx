// The toy box overlay: play with what Mallow owns, buy new toys, use catnip.
import { TOYS, type ToyId } from './toys'
import { cantPlay, ownsToy, type Game } from './game'
import { COIN } from './sprites'
import { PixelIcon } from './ui'

export function ToyBox({ game: g, onPlay, onBuy }: { game: Game; onPlay: (id: ToyId) => void; onBuy: (id: ToyId) => void }) {
  return (
    <div className="kitchen">
      <div className="kitchen-status">
        <span className="tag">Energy: {Math.round(g.stats.energy)}</span>
        <span className="tag">Mini-games pay up to 10 coins a round</span>
        <span className="tag coins-tag">
          <PixelIcon sprite={COIN} scale={2} /> {g.coins}
        </span>
      </div>
      <div className="foods">
        {TOYS.map((t) => {
          const owned = t.consumable || ownsToy(g, t.id)
          const why = owned ? cantPlay(g, t) : g.coins < t.price ? 'Not enough coins' : null
          const label = !owned ? 'Buy' : t.consumable ? 'Use' : t.id === 'box' ? 'Hop in' : 'Play'
          return (
            <button
              key={t.id}
              className={`food${owned ? '' : ' locked'}`}
              disabled={!!why}
              onClick={() => (owned ? onPlay(t.id) : onBuy(t.id))}
            >
              <span className="food-art">
                <PixelIcon sprite={t.icon} scale={4} />
                <span className={`toy-tag ${t.tag.replace(' ', '-')}`}>{t.tag}</span>
              </span>
              <span className="food-name">{t.name}</span>
              <span className="food-blurb">{t.blurb}</span>
              <span className="food-tags">
                {t.effects.map(([k, v]) => (
                  <i key={k} className={`fx fx-${k}`}>
                    {k === 'coins' ? `up to ${v} coins` : `${v > 0 ? '+' : ''}${v} ${k}`}
                  </i>
                ))}
              </span>
              <span className="price">
                {why ? (
                  <span className="why">{why}</span>
                ) : (t.consumable || !owned) && t.price ? (
                  <>
                    {label} · <PixelIcon sprite={COIN} scale={1} /> {t.price}
                  </>
                ) : (
                  label
                )}
              </span>
            </button>
          )
        })}
      </div>
    </div>
  )
}
