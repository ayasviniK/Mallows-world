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
