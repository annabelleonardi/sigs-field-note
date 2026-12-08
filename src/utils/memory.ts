import { MAJORS, VIBES, ZONES, type MemoryCard } from '../data/echoes'
import { PRESETS, loadImageFromSrc } from './presets'

export async function loadMemoryPhoto(card: MemoryCard): Promise<HTMLImageElement | null> {
  for (const src of new Set([card.photoSrc, card.thumb])) {
    if (!src) continue
    const image = await loadImageFromSrc(src).catch(() => null)
    if (image) return image
  }
  return null
}

export type SharedMemory = MemoryCard | 'invalid' | null
const SCALES = ['Dmaj9', 'G6', 'Fmaj7', 'Cmaj9', 'Amin11', 'Pelog']
const LAYERS = ['mist', 'golden', 'rain'] as const

export function sharedMemoryUrl(card: MemoryCard): string | null {
  if (card.legacyPreview || !MAJORS.some(({ id }) => id === card.major)) return null
  const preset = PRESETS.find(({ src }) => card.photoSrc === src || card.photoSrc === new URL(src, location.origin).href)
  if (!preset) return null

  const url = new URL(location.pathname, location.origin)
  const data = [
    1, preset.id, card.zone, card.major, card.vibe, card.seed.toString(36), card.scaleName,
    card.bpm, Math.round(card.warmth * 100), card.palette.map((color) => color.replace('#', '')).join(''),
    card.atmospheres ? LAYERS.reduce((mask, layer, i) => mask | (card.atmospheres?.includes(layer) ? 1 << i : 0), 0) : '-',
  ]
  url.hash = new URLSearchParams({ memory: data.join('.') }).toString()
  return url.href
}

export function readSharedMemory(): SharedMemory {
  const token = new URLSearchParams(location.hash.slice(1)).get('memory')
  if (token === null) return null
  if (token.length > 180) return 'invalid'
  const parts = token.split('.')
  const [version, presetId, zoneId, majorId, vibeId, seedText, scaleName, tempoText, warmthText, colors, mask] = parts
  const preset = PRESETS.find(({ id }) => id === presetId)
  const zone = ZONES.find(({ id }) => id === zoneId)
  const major = MAJORS.find(({ id }) => id === majorId)
  const vibe = VIBES.find(({ id }) => id === vibeId)
  const bpm = Number(tempoText)
  const warmth = Number(warmthText)
  const seed = parseInt(seedText, 36)
  if (parts.length !== 11 || version !== '1' || !preset || !zone || !major || !vibe || !SCALES.includes(scaleName)
    || !/^[a-z0-9]{1,7}$/.test(seedText) || seed > 2147483647
    || !/^\d{2,3}$/.test(tempoText) || bpm < 45 || bpm > 120
    || !/^\d{1,3}$/.test(warmthText) || warmth > 100
    || !/^(?:[0-9a-f]{6}){1,3}$/i.test(colors) || !/^[-0-7]$/.test(mask)) return 'invalid'
  return {
    id: `shared-${token}`, createdAt: Date.now(), zone: zone.id, major: major.id, vibe: vibe.id,
    note: '', hometown: '', photoSrc: preset.src, thumb: preset.src, seed, scaleName, bpm, warmth: warmth / 100,
    palette: (colors.match(/.{6}/g) ?? []).map((color) => `#${color}`),
    atmospheres: mask === '-' ? undefined : LAYERS.filter((_, i) => (Number(mask) & (1 << i)) !== 0),
    ambient: 0, ambientRecorded: false,
  }
}
