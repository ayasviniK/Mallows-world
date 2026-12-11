// Small reusable UI pieces: pixel icons, overlay cards, stat chips, reward toasts.
import { useEffect, useRef, type ReactNode } from 'react'
import { COIN, type Sprite } from './sprites'
import { drawSprite } from './render'

/** A sprite drawn as a crisp little icon. */
export function PixelIcon({ sprite, scale = 2, label }: { sprite: Sprite; scale?: number; label?: string }) {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const ctx = ref.current!.getContext('2d')!
    ctx.clearRect(0, 0, sprite.w * scale, sprite.h * scale)
    drawSprite(ctx, sprite, 0, 0, scale)
  }, [sprite, scale])
  return (
    <canvas
      ref={ref}
      width={sprite.w * scale}
      height={sprite.h * scale}
      className="pixel icon"
      role={label ? 'img' : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
    />
  )
}

/** An overlay card. Closes on Escape, on the × button, or on a click outside the card. */
export function Modal({ title, subtitle, icon, wide, onClose, children }: {
  title: string
  wide?: boolean
  subtitle?: string
  icon?: Sprite
  onClose: () => void
  children: ReactNode
}) {
  const closeBtn = useRef<HTMLButtonElement>(null)
  useEffect(() => {
    closeBtn.current?.focus()
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])
  return (
    <div className="backdrop" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <section className={`modal${wide ? ' wide' : ''}`} role="dialog" aria-modal="true" aria-labelledby="modal-title">
        <header className="modal-head">
          {icon && <span className="modal-icon"><PixelIcon sprite={icon} scale={3} /></span>}
          <div>
            <h2 id="modal-title">{title}</h2>
            {subtitle && <p>{subtitle}</p>}
          </div>
          <button ref={closeBtn} className="modal-close" onClick={onClose} aria-label="Close">×</button>
        </header>
        <div className="modal-body">{children}</div>
      </section>
    </div>
  )
}

/** One stat as a chip: icon, name, a chunky bar and the number. Flashes when low. */
export function StatChip({ label, value, icon, color }: { label: string; value: number; icon: Sprite; color: string }) {
  const v = Math.round(value)
  return (
    <div className={`chip${v < 25 ? ' low' : ''}`}>
      <span className="chip-icon"><PixelIcon sprite={icon} scale={2} /></span>
      <span className="chip-text">
        <span className="chip-label">{label}</span>
        <span className="chip-bar" role="meter" aria-label={label} aria-valuenow={v} aria-valuemin={0} aria-valuemax={100}>
          <span className="chip-fill" style={{ width: `${v}%`, background: color }} />
        </span>
      </span>
      <span className="chip-num">{v}</span>
    </div>
  )
}

export type Toast = { id: number; text: string; coins?: number; big?: boolean }

/** Little popups under the top bar: "+3 coins", "Bond level 2!", the daily gift. */
export function Toasts({ toasts }: { toasts: Toast[] }) {
  return (
    <div className="toasts" aria-live="polite">
      {toasts.map((t) => (
        <div key={t.id} className={`toast${t.big ? ' big' : ''}`}>
          {t.coins ? <PixelIcon sprite={COIN} scale={2} /> : null}
          <span>{t.text}</span>
        </div>
      ))}
    </div>
  )
}
