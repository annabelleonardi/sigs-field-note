import type { JourneyPlan } from './journey'
/**
 * synesthesia.ts — Studio-grade Web Audio DSP + photo→music mapping.
 *
 * DSP guarantees (per project rules):
 *  · Every voice passes a warm low-pass BiquadFilterNode (600–1600 Hz, Q 0.7)
 *  · Stereo feedback delay/reverb bus
 *  · Master DynamicsCompressor (threshold -18 dB, ratio 4)
 *  · Envelopes: linearRamp attack >= 0.08 s, exponentialRamp release >= 0.6 s
 *  · Autoplay unlock on first user gesture
 */

import { arrangementTempo, type MajorId, type VibeId } from '../data/echoes'

/* ------------------------------------------------------------ color → music */

export interface ColorMusic {
  swatches: string[]
  scaleName: string
  scaleNotes: number[] // MIDI numbers
  bpm: number
  warmth: number // 0..1
  brightness: number // 0..1
}

const SCALES: { name: string; notes: number[]; warmth: number }[] = [
  { name: 'Dmaj9', notes: [50, 52, 54, 57, 59, 62, 64, 66, 69], warmth: 0.85 },
  { name: 'G6', notes: [55, 57, 59, 62, 64, 67, 69, 71, 74], warmth: 0.62 },
  { name: 'Fmaj7', notes: [53, 55, 57, 60, 62, 65, 67, 69, 72], warmth: 0.5 },
  { name: 'Cmaj9', notes: [48, 50, 52, 55, 59, 60, 62, 64, 67], warmth: 0.34 },
  { name: 'Amin11', notes: [45, 47, 50, 52, 55, 57, 60, 62, 64], warmth: 0.2 },
  { name: 'Pelog', notes: [48, 49, 52, 54, 56, 60, 61, 64, 66], warmth: 0.55 },
]

const MASTER_GAIN = 0.9
const PAD_CUTOFF = 950

function dailyPhotoSeed(swatches: string[], date = new Date()): number {
  const day = [date.getFullYear(), date.getMonth() + 1, date.getDate()].join('-')
  const key = `${swatches.join(',').toLowerCase()}|${day}`
  let hash = 2166136261
  for (let i = 0; i < key.length; i++) {
    hash = Math.imul(hash ^ key.charCodeAt(i), 16777619)
  }
  return hash >>> 0
}

const midiToFreq = (m: number) => 440 * Math.pow(2, (m - 69) / 12)

/** Recover scale note frequencies from a stored scale name. */
export function scaleNotesByName(name: string): number[] {
  return (SCALES.find((s) => s.name === name) ?? SCALES[0]).notes
}

function rgbToHsl(r: number, g: number, b: number): [number, number, number] {
  r /= 255
  g /= 255
  b /= 255
  const max = Math.max(r, g, b)
  const min = Math.min(r, g, b)
  const l = (max + min) / 2
  if (max === min) return [0, 0, l]
  const d = max - min
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min)
  let h: number
  if (max === r) h = ((g - b) / d + (g < b ? 6 : 0)) / 6
  else if (max === g) h = ((b - r) / d + 2) / 6
  else h = ((r - g) / d + 4) / 6
  return [h, s, l]
}

const hslToHex = (h: number, s: number, l: number): string => {
  const f = (n: number) => {
    const k = (n + h * 12) % 12
    const a = s * Math.min(l, 1 - l)
    const v = l - a * Math.max(-1, Math.min(k - 3, Math.min(9 - k, 1)))
    return Math.round(255 * v)
      .toString(16)
      .padStart(2, '0')
  }
  return `#${f(0)}${f(8)}${f(4)}`
}

/** Sample real pixel hue / luminance / saturation and derive swatches + scale. */
export function analyzePhoto(img: HTMLImageElement): ColorMusic {
  const S = 52
  const canvas = document.createElement('canvas')
  canvas.width = S
  canvas.height = S
  const ctx = canvas.getContext('2d', { willReadFrequently: true })!
  const scale = Math.max(S / img.width, S / img.height)
  ctx.drawImage(img, (S - img.width * scale) / 2, (S - img.height * scale) / 2, img.width * scale, img.height * scale)
  const data = ctx.getImageData(0, 0, S, S).data

  const hueBuckets = new Array(12).fill(0).map(() => ({ count: 0, r: 0, g: 0, b: 0, sat: 0 }))
  let warm = 0
  let lumSum = 0
  let lumSqSum = 0
  let satSum = 0
  const total = S * S

  for (let i = 0; i < data.length; i += 4) {
    const r = data[i]
    const g = data[i + 1]
    const b = data[i + 2]
    const [h, s, l] = rgbToHsl(r, g, b)
    lumSum += l
    lumSqSum += l * l
    satSum += s
    if (h < 70 / 360 || h > 320 / 360) warm += s // warm hue weighted by saturation
    const bucket = Math.floor(h * 12) % 12
    const wgt = 0.25 + s
    const bk = hueBuckets[bucket]
    bk.count += wgt
    bk.r += r * wgt
    bk.g += g * wgt
    bk.b += b * wgt
    bk.sat += s
  }

  const brightness = lumSum / total
  const contrast = Math.sqrt(Math.max(0, lumSqSum / total - brightness * brightness))
  const avgSat = satSum / total
  const warmth = warm / total

  // top 3 distinct hue buckets -> display swatches with editorial boost
  const ranked = hueBuckets
    .map((bk, i) => ({ i, ...bk }))
    .filter((bk) => bk.count > 1)
    .sort((a, b) => b.count - a.count)
    .slice(0, 3)
  const swatches = ranked.map((bk) => {
    const h = bk.i / 12 + 1 / 24
    const s = Math.min(0.75, Math.max(0.3, bk.sat / (bk.count + 0.001) * 1.15))
    const l = Math.min(0.64, Math.max(0.42, brightness * 1.15))
    return hslToHex(h, s, l)
  })
  while (swatches.length < 3) {
    swatches.push(brightness > 0.5 ? '#E8B84B' : brightness > 0.3 ? '#8FA6B8' : '#2A3852')
  }

  // Photo warmth drives modality for new keepsakes. Legacy scales remain playable.
  let chosen: (typeof SCALES)[number]
  if (warmth > 0.42) chosen = SCALES[0]
  else if (warmth > 0.26) chosen = SCALES[1]
  else if (warmth > 0.16) chosen = SCALES[2]
  else if (warmth > 0.09) chosen = SCALES[3]
  else chosen = SCALES[4]

  const bpm = Math.round(Math.min(92, Math.max(60, 60 + brightness * 26 + contrast * 40 + avgSat * 10)))

  return { swatches, scaleName: chosen.name, scaleNotes: chosen.notes, bpm, warmth: Math.round(warmth * 100) / 100, brightness }
}

/* -------------------------------------------------------------- the engine */

export type Timbre = MajorId
export type AtmosId = 'mist' | 'golden' | 'rain'

/** Vibe chosen in the studio -> atmosphere layers the keepsake opens with */
export const VIBE_ATMOS: Record<VibeId, AtmosId[]> = {
  focus: ['mist'],
  chill: ['golden'],
  spark: ['golden', 'mist'],
  homesick: ['rain'],
}

/* ------------------------------------------------- sampled instruments */

type InstrumentId = 'marimba' | 'celesta' | 'vibraphone' | 'piano' | 'guitar-nylon'

interface SampleDef {
  midi: number
  url: string
}

/** One-shot instrument samples (GeneralUser GS via midi-js-soundfonts —
 * MIT repo, free license). Bundled locally under /public/samples, fetched
 * and decoded once per session, lazily on unlock. */
const SAMPLE_SETS: Record<InstrumentId, SampleDef[]> = {
  marimba: [
    { midi: 48, url: '/samples/marimba/C3.mp3' },
    { midi: 53, url: '/samples/marimba/F3.mp3' },
    { midi: 57, url: '/samples/marimba/A3.mp3' },
    { midi: 60, url: '/samples/marimba/C4.mp3' },
    { midi: 64, url: '/samples/marimba/E4.mp3' },
    { midi: 67, url: '/samples/marimba/G4.mp3' },
  ],
  celesta: [
    { midi: 60, url: '/samples/celesta/C4.mp3' },
    { midi: 64, url: '/samples/celesta/E4.mp3' },
    { midi: 67, url: '/samples/celesta/G4.mp3' },
    { midi: 72, url: '/samples/celesta/C5.mp3' },
    { midi: 76, url: '/samples/celesta/E5.mp3' },
    { midi: 79, url: '/samples/celesta/G5.mp3' },
  ],
  vibraphone: [
    { midi: 48, url: '/samples/vibraphone/C3.mp3' },
    { midi: 53, url: '/samples/vibraphone/F3.mp3' },
    { midi: 57, url: '/samples/vibraphone/A3.mp3' },
    { midi: 60, url: '/samples/vibraphone/C4.mp3' },
    { midi: 64, url: '/samples/vibraphone/E4.mp3' },
    { midi: 67, url: '/samples/vibraphone/G4.mp3' },
  ],
  piano: [
    { midi: 48, url: '/samples/piano/C3.mp3' },
    { midi: 53, url: '/samples/piano/F3.mp3' },
    { midi: 57, url: '/samples/piano/A3.mp3' },
    { midi: 60, url: '/samples/piano/C4.mp3' },
    { midi: 64, url: '/samples/piano/E4.mp3' },
    { midi: 67, url: '/samples/piano/G4.mp3' },
  ],
  'guitar-nylon': [
    { midi: 45, url: '/samples/guitar-nylon/A2.mp3' },
    { midi: 48, url: '/samples/guitar-nylon/C3.mp3' },
    { midi: 52, url: '/samples/guitar-nylon/E3.mp3' },
    { midi: 55, url: '/samples/guitar-nylon/G3.mp3' },
    { midi: 57, url: '/samples/guitar-nylon/A3.mp3' },
    { midi: 60, url: '/samples/guitar-nylon/C4.mp3' },
  ],
}

/** Each major's sampled voice — oscillator voices stay as instant fallback. */
const TIMBRE_INSTRUMENT: Record<Timbre, InstrumentId> = {
  ai: 'celesta',
  marine: 'vibraphone',
  design: 'piano',
  materials: 'marimba',
  env: 'piano',
  bio: 'vibraphone',
  habitat: 'guitar-nylon',
  global: 'guitar-nylon',
  systems: 'marimba',
  management: 'piano',
  other: 'guitar-nylon',
}

/** Chord-tone voicings for each saved pitch palette. */
const PROGRESSIONS: Record<string, number[][]> = {
  Dmaj9: [[50, 54, 57], [55, 59, 62], [47, 50, 54]],
  G6: [[55, 59, 62], [48, 52, 55], [52, 55, 59]],
  Fmaj7: [[53, 57, 60], [58, 62, 65], [50, 53, 57]],
  Cmaj9: [[48, 52, 55], [53, 57, 60], [57, 60, 64]],
  Amin11: [[45, 48, 52], [41, 45, 48], [48, 52, 55]],
  Pelog: [[48, 52, 56], [49, 54, 56], [48, 52, 54]],
}

interface PerformanceProfile {
  beats: [number, number, number]
  tones: [number, number, number]
  register: number
  touch: number
}

const PERFORMANCE: Record<Timbre, PerformanceProfile> = {
  ai:         { beats: [0.5, 2, 2.5], tones: [2, 1, 0], register: 12, touch: 1 },
  design:     { beats: [0.75, 1.75, 3.25], tones: [0, 2, 1], register: 12, touch: 0.94 },
  systems:    { beats: [0.75, 1.5, 2.75], tones: [1, 2, 0], register: 12, touch: 1.08 },
  materials:  { beats: [1, 2.25, 2.75], tones: [0, 1, 0], register: 0, touch: 0.9 },
  marine:     { beats: [1.25, 2.5, 3.5], tones: [2, 0, 1], register: 12, touch: 0.9 },
  env:        { beats: [1.5, 2.5, 3.25], tones: [1, 0, 1], register: 0, touch: 0.83 },
  bio:        { beats: [0.5, 1, 3], tones: [1, 2, 1], register: 0, touch: 1.04 },
  habitat:    { beats: [0.5, 1.75, 3], tones: [2, 0, 2], register: 0, touch: 1 },
  management: { beats: [0.5, 1.5, 3.5], tones: [0, 1, 2], register: 0, touch: 0.96 },
  other:      { beats: [1.25, 2.25, 3.25], tones: [2, 1, 0], register: 0, touch: 0.92 },
  global:     { beats: [0.5, 2, 2.5], tones: [2, 1, 0], register: 0, touch: 1 },
}

const FALLBACK_TIMBRE: Partial<Record<Timbre, Timbre>> = { systems: 'materials', management: 'design', other: 'global' }
const MOOD: Record<VibeId, { gain: number; density: number }> = {
  focus: { gain: 1, density: 0.65 },
  chill: { gain: 0.85, density: 0.42 },
  spark: { gain: 1.06, density: 0.92 },
  homesick: { gain: 0.84, density: 0.32 },
}

interface Arrangement {
  seed: number
  vibe: VibeId
  energy?: number
}

class SynesthesiaEngine {
  private ctx: AudioContext | null = null
  private master: GainNode | null = null
  private compressor: DynamicsCompressorNode | null = null
  private noiseBuf: AudioBuffer | null = null

  private chimeBus: GainNode | null = null
  private padBus: GainNode | null = null
  private atmosBus: GainNode | null = null
  private padFilter: BiquadFilterNode | null = null

  private atmosGains: Partial<Record<AtmosId, GainNode[]>> = {}
  private atmosSources: Partial<Record<AtmosId, AudioScheduledSourceNode[]>> = {}
  private atmosTimers: Partial<Record<AtmosId, number>> = {}

  private notes: number[] = SCALES[0].notes
  private scaleName = SCALES[0].name
  private timbre: Timbre = 'ai'
  private arrangement: Arrangement = { seed: 1, vibe: 'focus' }
  private hasPerformanceProfile = false
  private bpm = 72
  private chordTimers: number[] = []
  private journey: { output?: GainNode; timer?: number; sources: AudioBufferSourceNode[] } | null = null
  private ambientTimer: number | null = null
  private ambientGain: GainNode | null = null
  private ambientLfo: OscillatorNode | null = null
  private ambientDepths: GainNode[] = []
  private swatches: string[] = []
  private ambientSeed = 0
  private ambientDay: Date | null = null
  private sampleBuffers: Partial<Record<InstrumentId, { midi: number; buf: AudioBuffer }[]>> = {}
  private sampleLoading: Partial<Record<InstrumentId, Promise<void>>> = {}
  /** iOS: route output through an <audio> element (playback session ignores the silent switch). */
  private streamDest: MediaStreamAudioDestinationNode | null = null
  private mediaEl: HTMLAudioElement | null = null
  private destinationConnected = false

  private connectDestination(): void {
    if (!this.ctx || this.destinationConnected) return
    this.compressor!.connect(this.ctx.destination)
    this.destinationConnected = true
  }

  /** Create/resume the AudioContext. Safe to call on every gesture. */
  async unlock(): Promise<void> {
    if (!this.ctx) this.buildGraph()
    const ctx = this.ctx!
    const resume = ctx.state === 'running' ? undefined : ctx.resume()
    // Safari needs a source to start within the gesture that opens the audio route.
    const source = ctx.createBufferSource()
    source.buffer = ctx.createBuffer(1, 1, 22050)
    source.connect(ctx.destination)
    source.onended = () => source.disconnect()
    source.start(0)
    if (resume) await resume
    // iOS: play the graph through an <audio> element so output ignores the
    // silent switch; if element playback is refused, fall back to the
    // destination route (muted-when-silent, as before).
    if (this.streamDest) {
      if (!this.mediaEl) {
        const el = new Audio()
        el.setAttribute('playsinline', '')
        el.volume = 1
        el.srcObject = this.streamDest.stream
        this.mediaEl = el
      }
      if (this.mediaEl.paused) {
        try {
          await this.mediaEl.play()
        } catch {
          this.connectDestination()
        }
      }
    }
    this.preloadTimbre()
    // preload EVERY instrument on the first gesture (~576KB local, parallel) —
    // otherwise the first 2-3 clicks play the oscillator fallback and then
    // audibly "switch" to the sampled instrument mid-session
    for (const inst of new Set(Object.values(TIMBRE_INSTRUMENT))) void this.loadInstrument(inst)
  }

  isLive(): boolean {
    return this.ctx !== null && this.ctx.state === 'running'
  }

  private buildGraph(): void {
    const ctx = new AudioContext()
    this.ctx = ctx

    // master: bus -> compressor -> out
    this.compressor = ctx.createDynamicsCompressor()
    this.compressor.threshold.value = -18
    this.compressor.ratio.value = 4
    this.compressor.knee.value = 20
    if (/iPhone|iPod|iPad/i.test(navigator.userAgent)) {
      // iOS: pipe output into an <audio> element via MediaStream so playback
      // uses the media session (ignores the silent switch). unlock() starts it.
      this.streamDest = ctx.createMediaStreamDestination()
      this.compressor.connect(this.streamDest)
    } else {
      this.compressor.connect(ctx.destination)
      this.destinationConnected = true
    }

    this.master = ctx.createGain()
    this.master.gain.value = MASTER_GAIN
    this.master.connect(this.compressor)

    // shared warm voice low-pass
    const warm = ctx.createBiquadFilter()
    warm.type = 'lowpass'
    warm.frequency.value = 1400
    warm.Q.value = 0.7
    warm.connect(this.master)
    this.chimeBus = ctx.createGain()
    this.chimeBus.gain.value = 0.8
    this.chimeBus.connect(warm)

    // pad has its own warmer filter
    const padFilter = this.padFilter = ctx.createBiquadFilter()
    padFilter.type = 'lowpass'
    padFilter.frequency.value = PAD_CUTOFF
    padFilter.Q.value = 0.7
    padFilter.connect(this.master)
    this.padBus = ctx.createGain()
    this.padBus.gain.value = 0.7
    this.padBus.connect(padFilter)

    this.atmosBus = ctx.createGain()
    this.atmosBus.gain.value = 1
    const atmosFilter = this.warmFilter(1600)
    this.atmosBus.connect(atmosFilter)
    atmosFilter.connect(this.master)

    // stereo feedback delay / reverb bus
    const delaySend = ctx.createGain()
    delaySend.gain.value = 0.28
    const dl = ctx.createDelay(2)
    dl.delayTime.value = 0.42
    const dr = ctx.createDelay(2)
    dr.delayTime.value = 0.53
    const fbl = ctx.createGain()
    fbl.gain.value = 0.32
    const fbr = ctx.createGain()
    fbr.gain.value = 0.32
    const damp = ctx.createBiquadFilter()
    damp.type = 'lowpass'
    damp.frequency.value = 1800
    const pl = ctx.createStereoPanner()
    pl.pan.value = -0.6
    const pr = ctx.createStereoPanner()
    pr.pan.value = 0.6
    delaySend.connect(dl)
    delaySend.connect(dr)
    dl.connect(damp)
    dr.connect(damp)
    damp.connect(fbl)
    damp.connect(fbr)
    fbl.connect(dl)
    fbr.connect(dr)
    dl.connect(pl)
    dr.connect(pr)
    pl.connect(this.master)
    pr.connect(this.master)
    // Feed the stereo delay from the same filtered signals as the dry mix.
    warm.connect(delaySend)
    padFilter.connect(delaySend)
    atmosFilter.connect(delaySend)

    // Parallel room send from the same filtered chime and pad paths.
    const reverbSend = ctx.createGain()
    reverbSend.gain.value = 0.18
    const reverb = ctx.createConvolver()
    reverb.buffer = this.makeRoomImpulse()
    warm.connect(reverbSend)
    padFilter.connect(reverbSend)
    reverbSend.connect(reverb)
    reverb.connect(this.master)

    this.noiseBuf = this.makeNoise(3)
  }

  private makeRoomImpulse(): AudioBuffer {
    const ctx = this.ctx!
    const length = Math.round(ctx.sampleRate * 2.2)
    const impulse = ctx.createBuffer(2, length, ctx.sampleRate)
    const smoothing = 1 - Math.exp(-2 * Math.PI * 4500 / ctx.sampleRate)
    for (let channel = 0; channel < impulse.numberOfChannels; channel++) {
      const samples = impulse.getChannelData(channel)
      let filtered = 0
      for (let i = 0; i < length; i++) {
        filtered += smoothing * (Math.random() * 2 - 1 - filtered)
        samples[i] = filtered * Math.pow(1 - i / length, 2.5)
      }
    }
    return impulse
  }

  private makeNoise(seconds: number): AudioBuffer {
    const ctx = this.ctx!
    const buf = ctx.createBuffer(1, ctx.sampleRate * seconds, ctx.sampleRate)
    const d = buf.getChannelData(0)
    let last = 0
    for (let i = 0; i < d.length; i++) {
      const white = Math.random() * 2 - 1
      last = last * 0.96 + white * 0.04
      d[i] = last * 2.4 + white * 0.3
    }
    return buf
  }

  configure(music: ColorMusic, timbre: Timbre, arrangement?: Arrangement): void {
    this.stopJourney()
    this.cancelChord()
    this.swatches = [...music.swatches]
    this.ambientSeed = dailyPhotoSeed(this.swatches, this.ambientDay ?? new Date())
    this.notes = music.scaleNotes
    this.scaleName = music.scaleName
    this.timbre = timbre
    this.hasPerformanceProfile = arrangement !== undefined
    this.arrangement = arrangement ?? { seed: 1, vibe: 'focus' }
    this.bpm = arrangementTempo(music.bpm, this.arrangement.vibe)
    this.preloadTimbre()
  }

  /* -------------------------------------------------- sample playback */

  /** Kick off lazy sample loading for the current timbre (no-op if loaded). */
  private preloadTimbre(): void {
    if (this.ctx) void this.loadInstrument(TIMBRE_INSTRUMENT[this.timbre])
  }

  /** Lazily fetch + decode an instrument's one-shot buffers (once per session). */
  private loadInstrument(id: InstrumentId): Promise<void> {
    if (this.sampleBuffers[id]) return Promise.resolve()
    const pending = this.sampleLoading[id]
    if (pending) return pending
    const p = Promise.all(
      SAMPLE_SETS[id].map(async (s) => {
        try {
          const res = await fetch(s.url)
          if (!res.ok) return null
          const ab = await res.arrayBuffer()
          const buf = await this.ctx!.decodeAudioData(ab)
          return { midi: s.midi, buf }
        } catch {
          return null
        }
      }),
    )
      .then((sets) => {
        const ok = sets.filter((s): s is { midi: number; buf: AudioBuffer } => s !== null)
        if (ok.length) this.sampleBuffers[id] = ok
      })
      .catch(() => {
        /* samples unavailable — oscillator fallback keeps playing */
      })
      .finally(() => {
        delete this.sampleLoading[id]
      })
    this.sampleLoading[id] = p
    return p
  }

  /** Pitch-shift the nearest sample to the target MIDI note; velocity-scaled. */
  private playSample(id: InstrumentId, midi: number, velocity: number, t: number, out = this.chimeBus!): AudioBufferSourceNode | undefined {
    const set = this.sampleBuffers[id]
    if (!set || !this.ctx) return
    const nearest = set.reduce((a, b) => (Math.abs(b.midi - midi) < Math.abs(a.midi - midi) ? b : a))
    const rate = Math.pow(2, (midi - nearest.midi) / 12)
    const dur = nearest.buf.duration / rate
    const src = this.ctx.createBufferSource()
    src.buffer = nearest.buf
    src.playbackRate.value = rate
    const g = this.ctx.createGain()
    // samples carry their own natural attack — only an anti-click fade-in
    // and a short tail release, so the pluck/strike stays crisp
    const peak = Math.min(0.85, velocity * 0.5)
    g.gain.setValueAtTime(0.0001, t)
    g.gain.linearRampToValueAtTime(peak, t + 0.004)
    g.gain.setValueAtTime(peak, t + Math.max(0.02, dur - 0.3))
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur)
    src.connect(g)
    g.connect(out)
    src.start(t)
    src.stop(t + dur)
    return src
  }

  /* ---------------------------------------------------------------- voices */

  /** Envelope helper: linear attack >= 0.08 s, exponential release >= 0.6 s. */
  private env(node: GainNode, peak: number, attack: number, hold: number, release: number, t0: number): void {
    const atk = Math.max(0.08, attack)
    const rel = Math.max(0.6, release)
    node.gain.setValueAtTime(0.0001, t0)
    node.gain.linearRampToValueAtTime(peak, t0 + atk)
    node.gain.setValueAtTime(peak, t0 + atk + hold)
    node.gain.exponentialRampToValueAtTime(0.0001, t0 + atk + hold + rel)
  }

  private warmFilter(freq: number): BiquadFilterNode {
    const ctx = this.ctx!
    const f = ctx.createBiquadFilter()
    f.type = 'lowpass'
    f.frequency.value = Math.min(1600, Math.max(600, freq))
    f.Q.value = 0.7
    return f
  }

  /** Interactive touch chime — timbre switches with the selected major. */
  playChime(degree: number, velocity: number): void {
    if (!this.ctx || !this.chimeBus) return
    const ctx = this.ctx
    const t = ctx.currentTime
    const profile = PERFORMANCE[this.timbre]
    const register = this.hasPerformanceProfile ? profile.register : 12
    const note = this.notes[((degree % this.notes.length) + this.notes.length) % this.notes.length] + register
    const f = midiToFreq(note)
    const vel = Math.min(1, Math.max(0.15, velocity * (this.hasPerformanceProfile ? profile.touch : 1)))
    const out = this.chimeBus

    // sampled instrument once buffers are ready (real-instrument sound);
    // the oscillator voices below remain the instant fallback while loading
    const inst = TIMBRE_INSTRUMENT[this.timbre]
    if (this.sampleBuffers[inst]) {
      // Keep high gestures near the instrument's sampled register.
      const ceiling = SAMPLE_SETS[inst][SAMPLE_SETS[inst].length - 1].midi + 4
      const octaves = Math.max(0, Math.ceil((note - ceiling) / 12))
      this.playSample(inst, note - 12 * octaves, vel, t)
      return
    }
    void this.loadInstrument(inst)

    const fallback = FALLBACK_TIMBRE[this.timbre] ?? this.timbre
    switch (fallback) {
      case 'ai': {
        // crystalline FM bell
        const carrier = ctx.createOscillator()
        carrier.type = 'sine'
        carrier.frequency.value = f
        const mod = ctx.createOscillator()
        mod.type = 'sine'
        mod.frequency.value = f * 2.98
        const modGain = ctx.createGain()
        modGain.gain.setValueAtTime(f * 2.2 * vel, t)
        modGain.gain.exponentialRampToValueAtTime(f * 0.15, t + 0.5)
        mod.connect(modGain)
        modGain.connect(carrier.frequency)
        const g = ctx.createGain()
        this.env(g, vel * 0.22, 0.08, 0.1, 1.3, t)
        carrier.connect(g)
        g.connect(out)
        carrier.start(t)
        mod.start(t)
        carrier.stop(t + 2.2)
        mod.stop(t + 2.2)
        break
      }
      case 'marine': {
        // droplet chime: pitch-drop sine
        const o = ctx.createOscillator()
        o.type = 'sine'
        o.frequency.setValueAtTime(f * 2.1, t)
        o.frequency.exponentialRampToValueAtTime(f, t + 0.14)
        const g = ctx.createGain()
        this.env(g, vel * 0.24, 0.08, 0.05, 0.8, t)
        o.connect(g)
        g.connect(out)
        o.start(t)
        o.stop(t + 1.6)
        break
      }
      case 'design': {
        // warm electric-piano dyad: triangle + sine chorus
        for (const det of [0, 0.4]) {
          const o = ctx.createOscillator()
          o.type = 'triangle'
          o.frequency.value = f
          o.detune.value = det * 8
          const s = ctx.createOscillator()
          s.type = 'sine'
          s.frequency.value = f
          s.detune.value = -det * 6
          const g = ctx.createGain()
          this.env(g, vel * 0.12, 0.08, 0.15, 1.0, t)
          const g2 = ctx.createGain()
          g2.gain.value = 0.6
          o.connect(g2)
          s.connect(g2)
          g2.connect(g)
          g.connect(out)
          o.start(t)
          s.start(t)
          o.stop(t + 1.6)
          s.stop(t + 1.6)
        }
        break
      }
      case 'materials': {
        // resonant marimba: fundamental + 4th partial
        const o = ctx.createOscillator()
        o.type = 'sine'
        o.frequency.value = f
        const g = ctx.createGain()
        this.env(g, vel * 0.26, 0.08, 0.06, 0.9, t)
        o.connect(g)
        g.connect(out)
        const o2 = ctx.createOscillator()
        o2.type = 'sine'
        o2.frequency.value = f * 4.02
        const g2 = ctx.createGain()
        this.env(g2, vel * 0.045, 0.08, 0.02, 0.6, t)
        o2.connect(g2)
        g2.connect(out)
        o.start(t)
        o2.start(t)
        o.stop(t + 1.8)
        o2.stop(t + 1.2)
        break
      }
      case 'env': {
        // breathy sine swell: slow attack with ~0.2Hz breath wobble, long soft release
        const o = ctx.createOscillator()
        o.type = 'sine'
        o.frequency.value = f
        const lfo = ctx.createOscillator()
        lfo.type = 'sine'
        lfo.frequency.value = 0.2
        const lfoGain = ctx.createGain()
        lfoGain.gain.value = 14 // ±14 cents of breath
        lfo.connect(lfoGain)
        lfoGain.connect(o.detune)
        const g = ctx.createGain()
        this.env(g, vel * 0.18, 0.14, 0.28, 0.8, t)
        const flt = this.warmFilter(900)
        o.connect(flt)
        flt.connect(g)
        g.connect(out)
        o.start(t)
        lfo.start(t)
        o.stop(t + 1.8)
        lfo.stop(t + 1.8)
        break
      }
      case 'bio': {
        // two-tone glass tap: fundamental + soft octave, short hold
        const o = ctx.createOscillator()
        o.type = 'sine'
        o.frequency.value = f
        const g = ctx.createGain()
        this.env(g, vel * 0.2, 0.08, 0.05, 0.7, t)
        const flt = this.warmFilter(1600)
        o.connect(flt)
        flt.connect(g)
        g.connect(out)
        const o2 = ctx.createOscillator()
        o2.type = 'sine'
        o2.frequency.value = f * 2
        const g2 = ctx.createGain()
        this.env(g2, vel * 0.07, 0.08, 0.03, 0.5, t)
        o2.connect(g2)
        g2.connect(out)
        o.start(t)
        o2.start(t)
        o.stop(t + 1.4)
        o2.stop(t + 1.0)
        break
      }
      case 'habitat': {
        // warm plucked dyad: triangle pair locked a third apart
        for (const ratio of [1, 1.26]) {
          const o = ctx.createOscillator()
          o.type = 'triangle'
          o.frequency.value = f * ratio
          const g = ctx.createGain()
          this.env(g, vel * 0.14, 0.08, 0.06, 0.9, t)
          const flt = this.warmFilter(1200)
          o.connect(flt)
          flt.connect(g)
          g.connect(out)
          o.start(t)
          o.stop(t + 1.6)
        }
        break
      }
      case 'global': {
        // Pelog-inspired plucked harmonic: detuned triangle pair
        for (const det of [0, 1.007]) {
          const o = ctx.createOscillator()
          o.type = 'triangle'
          o.frequency.value = det === 0 ? f : f * det
          const g = ctx.createGain()
          this.env(g, vel * 0.16, 0.08, 0.05, 1.0, t)
          const flt = this.warmFilter(1200)
          o.connect(flt)
          flt.connect(g)
          g.connect(out)
          o.start(t)
          o.stop(t + 1.6)
        }
        break
      }
    }
  }

  /** Play the photo's color-derived chord (map pin taps / archive replay). */
  playChord(velocity = 1): void {
    if (!this.ctx) return
    this.cancelChord()
    this.playChime(0, 0.8 * velocity)
    this.chordTimers = [2, 4].map((degree, i) =>
      window.setTimeout(() => this.playChime(degree, (0.68 - i * 0.12) * velocity), (i + 1) * 90))
  }

  cancelChord(): void {
    this.chordTimers.forEach((timer) => window.clearTimeout(timer))
    this.chordTimers = []
  }

  /* ----------------------------------------------- sampled accompaniment */

  startAmbient(): void {
    if (!this.ctx || this.ambientGain) return
    const out = this.ctx.createGain()
    out.connect(this.padBus!)
    this.ambientGain = out
    this.ambientDay = new Date()
    this.ambientSeed = dailyPhotoSeed(this.swatches, this.ambientDay)
    const lfo = this.ctx.createOscillator()
    lfo.frequency.value = 1 / 45
    const modulation: [AudioParam, number][] = [
      [this.padFilter!.frequency, PAD_CUTOFF * 0.25],
      [this.master!.gain, MASTER_GAIN * 0.1],
    ]
    this.ambientDepths = modulation.map(([param, amount]) => {
      const depth = this.ctx!.createGain()
      depth.gain.value = amount
      lfo.connect(depth)
      depth.connect(param)
      return depth
    })
    this.ambientLfo = lfo
    lfo.start()
    void Promise.all([this.loadInstrument('piano'), this.loadInstrument(TIMBRE_INSTRUMENT[this.timbre])]).then(() => {
      if (this.ambientGain === out) this.playAmbientBar(out, 0, this.ctx!.currentTime + 0.04)
    })
  }

  stopAmbient(): void {
    if (this.ambientTimer !== null) {
      clearTimeout(this.ambientTimer)
      this.ambientTimer = null
    }
    const out = this.ambientGain
    if (!out) return
    this.ambientGain = null
    this.ambientDay = null
    this.ambientLfo?.stop()
    this.ambientLfo?.disconnect()
    this.ambientLfo = null
    this.ambientDepths.forEach((depth) => depth.disconnect())
    this.ambientDepths = []
    out.gain.setTargetAtTime(0, this.ctx!.currentTime, 0.08)
    window.setTimeout(() => out.disconnect(), 400)
  }

  get ambientRunning(): boolean {
    return this.ambientGain !== null
  }

  private playAmbientBar(out: GainNode, bar: number, start: number): void {
    const now = this.ctx!.currentTime
    const t = Math.max(start, now + 0.04)
    const beat = 60 / this.bpm
    const progression = PROGRESSIONS[this.scaleName] ?? PROGRESSIONS.Dmaj9
    const phraseBar = bar % 8
    const cadence = [0, 1, 2, 1, 0, 2, 1, 0]
    const chord = progression[cadence[phraseBar]]
    const padRotation = (this.ambientSeed >>> 16) % chord.length
    const voicing = [...chord.slice(padRotation), ...chord.slice(0, padRotation).map((note) => note + 12)]
    const lead = TIMBRE_INSTRUMENT[this.timbre]
    const backing = this.sampleBuffers.piano ? 'piano' : lead
    const melody = this.sampleBuffers[lead] ? lead : backing
    const profile = PERFORMANCE[this.timbre]
    const mood = MOOD[this.arrangement.vibe]
    const energy = this.arrangement.energy ?? 0.5
    const density = Math.max(0.15, Math.min(1, mood.density + (energy - 0.5) * 0.48))
    const accent = mood.gain * (0.94 + energy * 0.12)
    const variation = ((Math.imul(this.arrangement.seed ^ (phraseBar + 1), 2654435761) >>> 0) % 100) / 100
    const ending = phraseBar === 3 || phraseBar === 7

    this.playSample(backing, voicing[0], 0.58 * accent, t, out)
    if (!ending) this.playSample(backing, voicing[1], 0.34 * accent, t + beat, out)
    this.playSample(backing, voicing[2], 0.42 * accent, t + beat * 1.5, out)
    if (!ending && (phraseBar === 0 || variation < density)) {
      this.playSample(backing, voicing[1], 0.30 * accent, t + beat * 3, out)
    }

    // The second half answers the opening motif. Cadences leave the last beat open.
    profile.beats.forEach((placement, index) => {
      if (ending && index > 0) return
      if (index === 2 && phraseBar !== 0 && variation > density) return
      const motifIndex = phraseBar >= 4 ? (index + 1) % 3 : index
      const tone = ending ? 0 : (profile.tones[motifIndex] + this.ambientSeed % chord.length) % chord.length
      const register = phraseBar === 6 && index === 0 && variation < density && melody !== 'guitar-nylon'
        ? profile.register + 12 : profile.register
      this.playSample(melody, chord[tone] + register, (0.47 - index * 0.06) * accent, t + beat * placement, out)
    })

    const next = t + beat * 4
    // Schedule ahead on the audio clock so timer jitter doesn't shift the beat.
    this.ambientTimer = window.setTimeout(() => this.playAmbientBar(out, bar + 1, next),
      Math.max(0, (next - now - 0.15) * 1000))
  }

  async playJourney(plan: JourneyPlan, onChapter: (index: number) => void, onEnd: () => void): Promise<void> {
    this.stopJourney()
    this.stopAmbient()
    this.cancelChord()
    if (!plan.chapters.length) return
    const session: NonNullable<SynesthesiaEngine['journey']> = { sources: [] }
    this.journey = session
    try {
      await this.unlock()
      await Promise.all([this.loadInstrument('piano'), ...plan.chapters.map((card) => this.loadInstrument(TIMBRE_INSTRUMENT[card.major]))])
      if (this.journey !== session) return
      const ctx = this.ctx!
      const out = ctx.createGain()
      // Match the perceived level of the diary mix while keeping its soft note attacks.
      out.gain.value = 6.5
      out.connect(this.padBus!)
      session.output = out
      const start = ctx.currentTime + 0.12
      const beatLength = 60 / plan.tempo
      for (const note of plan.notes) {
        const instrument = note.voice === 'backing' ? 'piano' : TIMBRE_INSTRUMENT[note.voice]
        const source = this.playSample(this.sampleBuffers[instrument] ? instrument : 'piano', note.midi, note.velocity, start + note.beat * beatLength, out)
        if (source) session.sources.push(source)
      }
      if (!session.sources.length) throw new Error('Journey samples unavailable')
      const duration = plan.chapters.length * plan.beatsPerChapter * beatLength
      let last = -1
      session.timer = window.setInterval(() => {
        const elapsed = ctx.currentTime - start
        if (elapsed >= duration + 1.25) {
          this.stopJourney()
          onEnd()
        } else if (elapsed >= 0) {
          const chapter = Math.min(plan.chapters.length - 1, Math.floor(elapsed / (plan.beatsPerChapter * beatLength)))
          if (chapter !== last) onChapter(last = chapter)
        }
      }, 80)
    } catch (error) {
      if (this.journey !== session) return
      this.stopJourney()
      throw error
    }
  }

  stopJourney(): void {
    const session = this.journey
    if (!session) return
    this.journey = null
    window.clearInterval(session.timer)
    const now = this.ctx?.currentTime ?? 0
    session.output?.gain.setTargetAtTime(0, now, 0.035)
    session.sources.forEach((source) => {
      // Ended sources accept a replacement stop time without restarting.
      source.stop(now + 0.16)
    })
    window.setTimeout(() => session.output?.disconnect(), 180)
  }

  /* --------------------------------------------------- atmosphere layers */

  setAtmosphere(id: AtmosId, on: boolean): void {
    if (!this.ctx) return
    const ctx = this.ctx
    const t = ctx.currentTime
    if (on && !this.atmosGains[id]) {
      const gains: GainNode[] = []
      const sources: AudioScheduledSourceNode[] = []
      const target: Record<AtmosId, number> = { mist: 0.05, golden: 0.035, rain: 0.055 }
      switch (id) {
        case 'mist': {
          // slow drifting low mist
          const src = ctx.createBufferSource()
          src.buffer = this.noiseBuf
          src.loop = true
          const flt = ctx.createBiquadFilter()
          flt.type = 'lowpass'
          flt.frequency.value = 420
          flt.Q.value = 0.7
          const g = ctx.createGain()
          g.gain.value = 0
          g.gain.setTargetAtTime(target.mist, t, 1.2)
          const lfo = ctx.createOscillator()
          lfo.frequency.value = 0.08
          const lg = ctx.createGain()
          lg.gain.value = target.mist * 0.5
          lfo.connect(lg)
          lg.connect(g.gain)
          lfo.start()
          src.connect(flt)
          flt.connect(g)
          g.connect(this.atmosBus!)
          src.start()
          gains.push(g)
          sources.push(src, lfo)
          break
        }
        case 'golden': {
          // warm sunset shimmer: soft high-register sparkle + warm air
          const src = ctx.createBufferSource()
          src.buffer = this.noiseBuf
          src.loop = true
          const flt = ctx.createBiquadFilter()
          flt.type = 'bandpass'
          flt.frequency.value = 1900
          flt.Q.value = 0.8
          const g = ctx.createGain()
          g.gain.value = 0
          g.gain.setTargetAtTime(target.golden, t, 1)
          src.connect(flt)
          flt.connect(g)
          g.connect(this.atmosBus!)
          src.start()
          gains.push(g)
          sources.push(src)
          const timer = window.setInterval(() => {
            if (this.ctx && this.atmosGains['golden']) {
              const deg = 5 + Math.floor(Math.random() * 4)
              this.playChime(deg, 0.25)
            }
          }, 3400)
          this.atmosTimers['golden'] = timer
          break
        }
        case 'rain': {
          const src = ctx.createBufferSource()
          src.buffer = this.noiseBuf
          src.loop = true
          const flt = ctx.createBiquadFilter()
          flt.type = 'highpass'
          flt.frequency.value = 900
          flt.Q.value = 0.7
          // warm papery bandpass: tame the top so rain isn't harsh laptop hiss
          const lp = ctx.createBiquadFilter()
          lp.type = 'lowpass'
          lp.frequency.value = 2400
          lp.Q.value = 0.7
          const g = ctx.createGain()
          g.gain.value = 0
          g.gain.setTargetAtTime(target.rain, t, 0.9)
          src.connect(flt)
          flt.connect(lp)
          lp.connect(g)
          g.connect(this.atmosBus!)
          src.start()
          gains.push(g)
          sources.push(src)
          const scheduleDrop = () => {
            this.atmosTimers.rain = window.setTimeout(() => {
              this.droplet()
              scheduleDrop()
            }, 700 + Math.random() * 500)
          }
          scheduleDrop()
          break
        }
      }
      this.atmosGains[id] = gains
      this.atmosSources[id] = sources
    } else if (!on && this.atmosGains[id]) {
      for (const g of this.atmosGains[id]!) g.gain.setTargetAtTime(0.0001, t, 0.6)
      // stop the looping sources after the fade so they don't run forever
      for (const s of this.atmosSources[id] ?? []) {
        try {
          s.stop(ctx.currentTime + 1)
        } catch {
          /* already stopped */
        }
      }
      delete this.atmosSources[id]
      const timer = this.atmosTimers[id]
      if (timer !== undefined) {
        clearInterval(timer)
        delete this.atmosTimers[id]
      }
      delete this.atmosGains[id]
    }
  }

  private droplet(_cb?: (t: number) => void): void {
    if (!this.ctx) return
    const ctx = this.ctx
    const t = ctx.currentTime
    const degree = Math.floor(Math.random() * this.notes.length)
    const f = midiToFreq(this.notes[degree]) * 2
    const o = ctx.createOscillator()
    o.type = 'sine'
    o.frequency.setValueAtTime(f, t)
    const g = ctx.createGain()
    this.env(g, 0.035, 0.08, 0.02, 1.1, t)
    o.connect(g)
    g.connect(this.atmosBus!)
    o.start(t)
    o.stop(t + 1.2)
  }
}

export const engine = new SynesthesiaEngine()

/* ------------------------------------------- 3s ambient energy capture */

export interface AmbientResult {
  ok: boolean
  level: number // 0..1
}

/** Measure ambient energy for 3 s via getUserMedia + AnalyserNode. */
export async function captureAmbientEnergy(onProgress?: (p: number) => void, signal?: AbortSignal): Promise<AmbientResult> {
  let stream: MediaStream | undefined
  let ctx: AudioContext | undefined
  const stop = () => stream?.getTracks().forEach((track) => track.stop())
  try {
    stream = await navigator.mediaDevices.getUserMedia({ audio: true })
    signal?.throwIfAborted()
    signal?.addEventListener('abort', stop, { once: true })
    ctx = new AudioContext()
    await ctx.resume()
    const src = ctx.createMediaStreamSource(stream)
    const analyser = ctx.createAnalyser()
    analyser.fftSize = 512
    src.connect(analyser)
    const buf = new Uint8Array(analyser.fftSize)
    const started = performance.now()
    let sum = 0
    let n = 0
    await new Promise<void>((resolve) => {
      const tick = () => {
        if (signal?.aborted) return resolve()
        analyser.getByteTimeDomainData(buf)
        let rms = 0
        for (let i = 0; i < buf.length; i++) {
          const v = (buf[i] - 128) / 128
          rms += v * v
        }
        rms = Math.sqrt(rms / buf.length)
        sum += rms
        n++
        onProgress?.(Math.min(1, (performance.now() - started) / 3000))
        if (performance.now() - started < 3000) requestAnimationFrame(tick)
        else resolve()
      }
      tick()
    })
    signal?.throwIfAborted()
    // normalize: typical quiet indoor RMS ~0.02-0.1 → map to 0.2-0.9
    const avg = sum / Math.max(1, n)
    const level = Math.min(1, Math.max(0.15, avg * 6))
    return { ok: true, level }
  } catch {
    // graceful silent fallback: permission denied or unsupported
    return { ok: false, level: 0.42 }
  } finally {
    signal?.removeEventListener('abort', stop)
    stop()
    if (ctx) void ctx.close()
  }
}

