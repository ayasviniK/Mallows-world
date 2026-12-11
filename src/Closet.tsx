// The closet overlay: try things on in a live preview, buy them, and dress Mallow.
import { useEffect, useRef, useState } from 'react'
import { PAD, SLOTS, WEARS, catFrame, type Outfit, type Slot } from './outfits'
import { buyWear, cantBuyWear, hasWear, wear, type Game } from './game'
import { COIN, animFps, type AnimName } from './sprites'
import { drawSprite } from './render'
import { PixelIcon } from './ui'

const FW = 44
const FH = 32 + PAD
const BG = '#f3e6d8'
const FLOOR = '#e3cdb6'
// the preview shows off the outfit in a few poses
const POSES: { anim: AnimName; label: string }[] = [
  { anim: 'idle', label: 'sitting' },
  { anim: 'walk', label: 'walking' },
  { anim: 'play', label: 'playing' },
  { anim: 'sleep', label: 'napping' },
]

function Preview({ outfit }: { outfit: Outfit }) {
  const ref = useRef<HTMLCanvasElement>(null)
  const [pose, setPose] = useState(0)
  const S = 5
  useEffect(() => {
    const id = setInterval(() => setPose((p) => (p + 1) % POSES.length), 2600)
    return () => clearInterval(id)
  }, [])
  useEffect(() => {
    const ctx = ref.current!.getContext('2d')!
    const start = performance.now()
    let raf = 0
    const draw = (t: number) => {
      const { anim } = POSES[pose]
      const i = Math.floor((Math.max(0, t - start) / 1000) * animFps(anim))
      ctx.fillStyle = BG
      ctx.fillRect(0, 0, FW * S, FH * S)
      ctx.fillStyle = FLOOR
      ctx.fillRect(0, (FH - 3) * S, FW * S, 3 * S)
      drawSprite(ctx, catFrame(anim, i, 'happy', outfit), 0, 0, S)
      raf = requestAnimationFrame(draw)
    }
    raf = requestAnimationFrame(draw)
    return () => cancelAnimationFrame(raf)
  }, [pose, outfit])
  return (
    <div className="preview">
      <canvas ref={ref} width={FW * S} height={FH * S} className="pixel" aria-label="Mallow wearing this outfit" />
      <div className="poses" role="tablist" aria-label="Preview pose">
        {POSES.map((p, n) => (
          <button key={p.anim} className={n === pose ? 'on' : ''} onClick={() => setPose(n)} aria-pressed={n === pose}>
            {p.label}
          </button>
        ))}
      </div>
    </div>
  )
}

/** A small still of Mallow wearing one item (with the rest of the current outfit). */
function Thumb({ outfit }: { outfit: Outfit }) {
  return <PixelIcon sprite={catFrame('idle', 0, 'happy', outfit)} scale={2} />
}

export function Closet({ game: g, onChange }: { game: Game; onChange: () => void }) {
  const [slot, setSlot] = useState<Slot>('hat')
  const [trying, setTrying] = useState<string | null>(null) // an item being tried on but not owned
  const items = WEARS.filter((w) => w.slot === slot)
  const preview: Outfit = trying ? { ...g.outfit, [WEARS.find((w) => w.id === trying)!.slot]: trying } : g.outfit
  const none = slot === 'coat' ? 'Classic' : slot === 'collar' ? 'Charcoal' : 'Nothing'
  const without = { ...g.outfit }
  delete without[slot]

  return (
    <div className="closet">
      <div className="closet-left">
        <Preview outfit={preview} />
        <p className="closet-note">
          {trying ? 'Trying it on! Buy it to keep it.' : 'Tap anything to try it on. Owned items go on straight away.'}
        </p>
        <span className="tag coins-tag">
          <PixelIcon sprite={COIN} scale={2} /> {g.coins}
        </span>
      </div>
      <div className="closet-right">
        <div className="tabs" role="tablist">
          {SLOTS.map((s) => (
            <button
              key={s.id}
              role="tab"
              aria-selected={s.id === slot}
              className={s.id === slot ? 'on' : ''}
              onClick={() => {
                setSlot(s.id)
                setTrying(null)
              }}
            >
              {s.name}
            </button>
          ))}
        </div>
        <div className="wears">
          <button
            className={`wear${!g.outfit[slot] && !trying ? ' worn' : ''}`}
            onClick={() => {
              wear(g, slot, undefined)
              setTrying(null)
              onChange()
            }}
          >
            <Thumb outfit={without} />
            <span className="wear-name">{none}</span>
            <span className="wear-state">{!g.outfit[slot] ? 'Wearing' : 'Take off'}</span>
          </button>
          {items.map((w) => {
            const owned = hasWear(g, w.id)
            const worn = g.outfit[slot] === w.id
            const locked = !owned && !!w.level && g.level < w.level
            return (
              <button
                key={w.id}
                className={`wear${worn ? ' worn' : ''}${trying === w.id ? ' trying' : ''}${locked ? ' locked' : ''}`}
                onClick={() => {
                  if (owned) {
                    wear(g, slot, worn ? undefined : w.id)
                    setTrying(null)
                    onChange()
                  } else setTrying(w.id)
                }}
              >
                <Thumb outfit={{ ...g.outfit, [slot]: w.id }} />
                <span className="wear-name">{w.name}</span>
                <span className="wear-state">
                  {worn ? 'Wearing' : owned ? 'Put on' : locked ? `Lv ${w.level}` : (
                    <>
                      <PixelIcon sprite={COIN} scale={1} /> {w.price}
                    </>
                  )}
                </span>
              </button>
            )
          })}
        </div>
        {trying && (
          <div className="buy-bar">
            <span>
              {WEARS.find((w) => w.id === trying)!.name}
              {cantBuyWear(g, trying) ? ` · ${cantBuyWear(g, trying)}` : ''}
            </span>
            <button onClick={() => setTrying(null)}>Take it off</button>
            <button
              className="buy"
              disabled={!!cantBuyWear(g, trying)}
              onClick={() => {
                if (buyWear(g, trying)) setTrying(null)
                onChange()
              }}
            >
              Buy · <PixelIcon sprite={COIN} scale={1} /> {WEARS.find((w) => w.id === trying)!.price}
            </button>
          </div>
        )}
      </div>
    </div>
  )
}
