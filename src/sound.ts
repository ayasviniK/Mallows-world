// Tiny synthesized sounds (Web Audio, no files): a soft purr and a short hiss.
const MUTE_KEY = 'mallow-pixel-muted'
let ctx: AudioContext | null = null
let purrEnd = 0
let stopPurr: (() => void) | null = null
let muted = localStorage.getItem(MUTE_KEY) === '1'

export const isMuted = () => muted
export function setMuted(m: boolean) {
  muted = m
  localStorage.setItem(MUTE_KEY, m ? '1' : '0')
  if (m && ctx) {
    ctx.close()
    ctx = null
    purrEnd = 0
  }
}

function audio(): AudioContext | null {
  if (muted) return null
  ctx ??= new AudioContext()
  if (ctx.state === 'suspended') ctx.resume()
  return ctx
}

function noise(a: AudioContext, secs: number) {
  const buf = a.createBuffer(1, Math.ceil(a.sampleRate * secs), a.sampleRate)
  const d = buf.getChannelData(0)
  let last = 0
  for (let i = 0; i < d.length; i++) {
    // brown-ish noise: smoother and warmer than white noise
    last = (last + 0.04 * (Math.random() * 2 - 1)) / 1.02
    d[i] = last * 3
  }
  return buf
}

/** A low rumble pulsing ~24 times a second, the way a real purr does. Overlapping calls just extend it. */
export function purr(secs = 2.5) {
  const a = audio()
  if (!a) return
  const now = a.currentTime
  if (now < purrEnd - 0.6) return // already purring
  const src = a.createBufferSource()
  src.buffer = noise(a, secs)
  const lp = a.createBiquadFilter()
  lp.type = 'lowpass'
  lp.frequency.value = 220
  const pulse = a.createGain()
  pulse.gain.value = 0.5
  const lfo = a.createOscillator()
  lfo.frequency.value = 24
  const depth = a.createGain()
  depth.gain.value = 0.5
  lfo.connect(depth).connect(pulse.gain)
  const out = a.createGain()
  out.gain.setValueAtTime(0, now)
  out.gain.linearRampToValueAtTime(0.5, now + 0.35)
  out.gain.setValueAtTime(0.5, now + secs - 0.6)
  out.gain.linearRampToValueAtTime(0, now + secs)
  src.connect(lp).connect(pulse).connect(out).connect(a.destination)
  src.start(now)
  lfo.start(now)
  src.stop(now + secs)
  lfo.stop(now + secs)
  purrEnd = now + secs
  stopPurr = () => {
    out.gain.cancelScheduledValues(a.currentTime)
    out.gain.setValueAtTime(out.gain.value, a.currentTime)
    out.gain.linearRampToValueAtTime(0, a.currentTime + 0.08)
  }
}

/** A quick airy hiss. */
export function hiss() {
  const a = audio()
  if (!a) return
  const now = a.currentTime
  stopPurr?.()
  stopPurr = null
  purrEnd = 0
  const src = a.createBufferSource()
  const buf = a.createBuffer(1, Math.ceil(a.sampleRate * 0.7), a.sampleRate)
  const d = buf.getChannelData(0)
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1
  src.buffer = buf
  const hp = a.createBiquadFilter()
  hp.type = 'highpass'
  hp.frequency.value = 2800
  const out = a.createGain()
  out.gain.setValueAtTime(0, now)
  out.gain.linearRampToValueAtTime(0.18, now + 0.04)
  out.gain.exponentialRampToValueAtTime(0.001, now + 0.7)
  src.connect(hp).connect(out).connect(a.destination)
  src.start(now)
}

// ---- little effect sounds
type Wave = OscillatorType

/** One note, optionally gliding to another pitch. */
function tone(a: AudioContext, at: number, freq: number, dur: number, wave: Wave, vol: number, glide?: number) {
  const o = a.createOscillator()
  o.type = wave
  o.frequency.setValueAtTime(freq, at)
  if (glide) o.frequency.exponentialRampToValueAtTime(glide, at + dur)
  const g = a.createGain()
  g.gain.setValueAtTime(0, at)
  g.gain.linearRampToValueAtTime(vol, at + 0.008)
  g.gain.exponentialRampToValueAtTime(0.0008, at + dur)
  o.connect(g).connect(a.destination)
  o.start(at)
  o.stop(at + dur + 0.02)
}

/** A burst of filtered noise (crunches, swishes, dust). */
function burst(a: AudioContext, at: number, dur: number, type: BiquadFilterType, freq: number, vol: number, sweep?: number) {
  const src = a.createBufferSource()
  const buf = a.createBuffer(1, Math.ceil(a.sampleRate * dur), a.sampleRate)
  const d = buf.getChannelData(0)
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1
  src.buffer = buf
  const f = a.createBiquadFilter()
  f.type = type
  f.frequency.setValueAtTime(freq, at)
  if (sweep) f.frequency.exponentialRampToValueAtTime(sweep, at + dur)
  const g = a.createGain()
  g.gain.setValueAtTime(0, at)
  g.gain.linearRampToValueAtTime(vol, at + 0.01)
  g.gain.exponentialRampToValueAtTime(0.0008, at + dur)
  src.connect(f).connect(g).connect(a.destination)
  src.start(at)
}

/** A small "mrrow": a buzzy voice through two vowel-ish filters, pitch rising then falling. */
function meow(a: AudioContext, at: number) {
  const o = a.createOscillator()
  o.type = 'sawtooth'
  o.frequency.setValueAtTime(480, at)
  o.frequency.linearRampToValueAtTime(760, at + 0.18)
  o.frequency.linearRampToValueAtTime(430, at + 0.55)
  const g = a.createGain()
  g.gain.setValueAtTime(0, at)
  g.gain.linearRampToValueAtTime(0.09, at + 0.06)
  g.gain.setValueAtTime(0.09, at + 0.35)
  g.gain.exponentialRampToValueAtTime(0.0008, at + 0.6)
  for (const [f, q] of [[900, 4], [2400, 6]]) {
    const bp = a.createBiquadFilter()
    bp.type = 'bandpass'
    bp.frequency.setValueAtTime(f * 0.7, at)
    bp.frequency.linearRampToValueAtTime(f, at + 0.2) // "m" opening into "ow"
    bp.Q.value = q
    o.connect(bp).connect(g)
  }
  g.connect(a.destination)
  o.start(at)
  o.stop(at + 0.65)
}

export type Sfx = 'coin' | 'level' | 'meow' | 'chomp' | 'thud' | 'chirp' | 'swish' | 'tidy' | 'scoop' | 'hop' | 'pop' | 'tap'

export function sfx(kind: Sfx) {
  const a = audio()
  if (!a) return
  const t = a.currentTime + 0.01
  switch (kind) {
    case 'coin':
      tone(a, t, 988, 0.08, 'square', 0.035)
      tone(a, t + 0.07, 1319, 0.2, 'square', 0.035)
      break
    case 'level':
      ;[523, 659, 784, 1047, 1319].forEach((f, i) => tone(a, t + i * 0.09, f, 0.22, 'triangle', 0.09))
      tone(a, t + 0.45, 1568, 0.5, 'triangle', 0.07)
      break
    case 'meow':
      meow(a, t)
      break
    case 'chomp':
      burst(a, t, 0.06, 'lowpass', 1200, 0.22)
      burst(a, t + 0.09, 0.05, 'lowpass', 900, 0.16)
      break
    case 'thud': // the book lands a moment after it tips off the shelf
      tone(a, t + 0.36, 150, 0.2, 'sine', 0.3, 45)
      burst(a, t + 0.36, 0.15, 'lowpass', 500, 0.2)
      break
    case 'chirp':
      tone(a, t, 2600, 0.06, 'sine', 0.05, 3600)
      tone(a, t + 0.1, 2800, 0.07, 'sine', 0.05, 3900)
      break
    case 'swish':
      burst(a, t, 0.28, 'bandpass', 1500, 0.1, 4000)
      break
    case 'tidy':
      tone(a, t, 660, 0.09, 'triangle', 0.08, 990)
      tone(a, t + 0.08, 1320, 0.18, 'triangle', 0.06)
      break
    case 'scoop':
      burst(a, t, 0.22, 'lowpass', 700, 0.18, 2500)
      tone(a, t + 0.2, 880, 0.12, 'triangle', 0.06, 1320)
      break
    case 'hop':
      tone(a, t, 280, 0.12, 'sine', 0.08, 620)
      break
    case 'pop':
      tone(a, t, 220, 0.12, 'sine', 0.12, 80)
      break
    case 'tap':
      tone(a, t, 900, 0.04, 'triangle', 0.035)
      break
  }
}
