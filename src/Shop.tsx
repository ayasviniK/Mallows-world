// The decor shop: try wallpaper, floors, rugs and more in a live preview of the room, then buy.
import { useEffect, useRef, useState } from 'react'
import { DECOR, DECOR_SLOTS, bedSprites, decorById, type Decor, type DecorSlot } from './decor'
import { buyDecor, cantBuyDecor, hasDecor, placeDecor, type Game } from './game'
import { ROOM_H, ROOM_W, bedPos, roomCanvas } from './room'
import { drawScene } from './scene'
import { drawSprite } from './render'
import { COIN } from './sprites'
import { PixelIcon } from './ui'

/** Which part of the room each card shows (room pixels). */
const CROP: Record<DecorSlot, [number, number]> = {
  wall: [8, 48],
  floor: [192, 100],
  rug: [144, 103],
  curtain: [52, 4],
  lights: [0, 0],
  bed: [96, 100],
  plant: [0, 96],
  art: [10, 15],
}
const TW = 48
const TH = 32

function Thumb({ decor, slot }: { decor: Decor; slot: DecorSlot }) {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const ctx = ref.current!.getContext('2d')!
    const S = 2
    const [sx, sy] = CROP[slot]
    ctx.imageSmoothingEnabled = false
    ctx.drawImage(roomCanvas(decor), sx, sy, TW, TH, 0, 0, TW * S, TH * S)
    if (slot === 'bed') {
      const p = bedPos()
      drawSprite(ctx, bedSprites(decor).bed, (p.x - sx) * S, (p.y - sy) * S, S)
    }
  }, [decor, slot])
  return <canvas ref={ref} width={TW * 2} height={TH * 2} className="pixel thumb" aria-hidden />
}

function Preview({ game, decor }: { game: Game; decor: Decor }) {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const ctx = ref.current!.getContext('2d')!
    let raf = 0
    const draw = () => {
      drawScene(ctx, { ...game, decor }, 2, false)
      raf = requestAnimationFrame(draw)
    }
    raf = requestAnimationFrame(draw)
    return () => cancelAnimationFrame(raf)
  }, [game, decor])
  return <canvas ref={ref} width={ROOM_W * 2} height={ROOM_H * 2} className="pixel shop-preview" aria-label="Preview of the room" />
}

export function Shop({ game: g, onChange }: { game: Game; onChange: () => void }) {
  const [slot, setSlot] = useState<DecorSlot>('wall')
  const [trying, setTrying] = useState<string | null>(null)
  const preview: Decor = trying ? { ...g.decor, [decorById(trying)!.slot]: trying } : g.decor
  const items = DECOR.filter((d) => d.slot === slot)
  const current = (s: DecorSlot) => g.decor[s] ?? DECOR.find((d) => d.slot === s)!.id
  const t = trying ? decorById(trying)! : null

  return (
    <div className="shop">
      <div className="shop-left">
        <Preview game={g} decor={preview} />
        <p className="closet-note">
          {t ? `Previewing ${t.name.toLowerCase()}. Buy it to keep it.` : 'Tap anything to see it in the room. Owned things go straight in.'}
        </p>
      </div>
      <div className="closet-right">
        <div className="tabs" role="tablist">
          {DECOR_SLOTS.map((s) => (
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
        <div className="wears decor-items">
          {items.map((d) => {
            const owned = hasDecor(g, d.id)
            const placed = current(slot) === d.id
            const locked = !owned && !!d.level && g.level < d.level
            return (
              <button
                key={d.id}
                className={`wear${placed ? ' worn' : ''}${trying === d.id ? ' trying' : ''}${locked ? ' locked' : ''}`}
                onClick={() => {
                  if (owned) {
                    placeDecor(g, slot, d.id)
                    setTrying(null)
                    onChange()
                  } else setTrying(d.id)
                }}
              >
                <Thumb decor={{ ...g.decor, [slot]: d.id }} slot={slot} />
                <span className="wear-name">{d.name}</span>
                <span className="wear-state">
                  {placed ? 'In the room' : owned ? 'Use' : locked ? `Lv ${d.level}` : (
                    <>
                      <PixelIcon sprite={COIN} scale={1} /> {d.price}
                    </>
                  )}
                </span>
              </button>
            )
          })}
        </div>
        {t && (
          <div className="buy-bar">
            <span>
              {t.name}
              {cantBuyDecor(g, t.id) ? ` · ${cantBuyDecor(g, t.id)}` : ''}
            </span>
            <button onClick={() => setTrying(null)}>Cancel</button>
            <button
              className="buy"
              disabled={!!cantBuyDecor(g, t.id)}
              onClick={() => {
                if (buyDecor(g, t.id)) setTrying(null)
                onChange()
              }}
            >
              Buy · <PixelIcon sprite={COIN} scale={1} /> {t.price}
            </button>
          </div>
        )}
        <span className="tag coins-tag">
          <PixelIcon sprite={COIN} scale={2} /> {g.coins}
        </span>
      </div>
    </div>
  )
}
