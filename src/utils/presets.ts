/**
 * Preset photography & same-origin canvas safety.
 *
 * Presets try to load authentic local campus photos from /presets/*.jpg.
 * If a file is missing, a high-resolution atmospheric photographic scene
 * (gradient sky + optical bokeh + film grain, generated offscreen) is
 * returned instead — so canvas.toDataURL() NEVER fails or CORS-taints.
 */

export interface ScenePreset {
  id: string
  cn: string
  en: string
  zone: import('../data/echoes').ZoneId
  src: string
  /** photographic sky gradient stops, top -> bottom */
  grad: string[]
  /** dominant light source color (radial glow) */
  glow: string
  glowPos: [number, number] // 0..1 normalized
  bokeh: string[]
  mood: 'warm' | 'cool' | 'dusk' | 'night'
  /** flagged: current photo reads stock/AI — desaturate toward the warm palette
      until a real campus photo replaces it before the demo video */
  softTone?: boolean
}

export const PRESETS: ScenePreset[] = [
  {
    id: 'dasha', cn: '大沙河畔 · 晨光黑天鹅', en: 'Dasha River Dawn', zone: 'dasha',
    src: '/presets/dasha-river.jpg',
    grad: ['#F8E8D0', '#F3C98B', '#A9C6D6', '#5C88A3'],
    glow: '#FFE9C4', glowPos: [0.28, 0.3],
    bokeh: ['#FFE9C4', '#F3C98B', '#D9EAF2'], mood: 'warm',
  },
  {
    id: 'info', cn: '信息大楼 · 凌晨一点灵感', en: 'Info Building 1 AM', zone: 'info',
    src: '/presets/info-building.jpg',
    grad: ['#10141F', '#1F2940', '#31405F', '#46587E'],
    glow: '#F0B25C', glowPos: [0.62, 0.42],
    bokeh: ['#F0B25C', '#7A93B8', '#2A3852'], mood: 'night',
  },
  {
    id: 'lychee', cn: '荔枝林道 · 午后微风', en: 'Lychee Grove Afternoon', zone: 'lychee', softTone: true,
    src: '/presets/lychee-grove.jpg',
    grad: ['#F2F7E8', '#DFF0DC', '#BFE0BC', '#7FA97C'],
    glow: '#FFF3D6', glowPos: [0.7, 0.22],
    bokeh: ['#FFF3D6', '#E8B84B', '#8FBE8F'], mood: 'warm',
  },
  {
    id: 'rooftop', cn: '国际一期 · 黄昏天台', en: 'Dorm Rooftop Sunset', zone: 'dorms', softTone: true,
    src: '/presets/dorm-rooftop.jpg',
    grad: ['#FBE3C2', '#F2A65E', '#E05A2B', '#5A4C7D'],
    glow: '#FFD9A0', glowPos: [0.5, 0.55],
    bokeh: ['#FFD9A0', '#F2A65E', '#C97BA0'], mood: 'dusk',
  },
]

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image()
    img.onload = () => resolve(img)
    img.onerror = reject
    img.src = src
  })
}

/**
 * High-resolution atmospheric photographic gradient + optical bokeh + film
 * grain offscreen generator. Purely procedural sky/light — no fake buildings.
 */
export function generateAtmosphericFallback(preset: ScenePreset, w = 960, h = 1280): string {
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  const ctx = canvas.getContext('2d')!

  // photographic vertical sky gradient
  const sky = ctx.createLinearGradient(0, 0, 0, h)
  preset.grad.forEach((c, i) => sky.addColorStop(i / (preset.grad.length - 1), c))
  ctx.fillStyle = sky
  ctx.fillRect(0, 0, w, h)

  // dominant light-source radial glow
  const gx = preset.glowPos[0] * w
  const gy = preset.glowPos[1] * h
  const glow = ctx.createRadialGradient(gx, gy, 0, gx, gy, h * 0.55)
  glow.addColorStop(0, hexA(preset.glow, 0.85))
  glow.addColorStop(0.35, hexA(preset.glow, 0.3))
  glow.addColorStop(1, hexA(preset.glow, 0))
  ctx.fillStyle = glow
  ctx.fillRect(0, 0, w, h)

  // atmospheric haze band near the light source
  const haze = ctx.createRadialGradient(gx, gy * 1.2, 0, gx, gy * 1.2, w * 0.8)
  haze.addColorStop(0, hexA('#FFFFFF', 0.18))
  haze.addColorStop(1, hexA('#FFFFFF', 0))
  ctx.fillStyle = haze
  ctx.fillRect(0, 0, w, h)

  // optical bokeh discs (soft depth-of-field light orbs)
  for (let i = 0; i < 26; i++) {
    const bx = Math.random() * w
    const by = Math.random() * h * 0.75
    const r = 18 + Math.random() * 90
    const color = preset.bokeh[Math.floor(Math.random() * preset.bokeh.length)]
    const orb = ctx.createRadialGradient(bx, by, 0, bx, by, r)
    orb.addColorStop(0.4, hexA(color, 0.16 + Math.random() * 0.14))
    orb.addColorStop(1, hexA(color, 0))
    ctx.fillStyle = orb
    ctx.beginPath()
    ctx.arc(bx, by, r, 0, Math.PI * 2)
    ctx.fill()
  }

  // subtle horizon band (photographic depth, not a building)
  const hy = h * (0.68 + Math.random() * 0.08)
  const band = ctx.createLinearGradient(0, hy - 40, 0, hy + 90)
  band.addColorStop(0, hexA(preset.grad[3], 0))
  band.addColorStop(0.5, hexA(preset.grad[3], 0.35))
  band.addColorStop(1, hexA(preset.grad[3], 0.15))
  ctx.fillStyle = band
  ctx.fillRect(0, hy - 40, w, 130)

  // vignette
  const vig = ctx.createRadialGradient(w / 2, h / 2, h * 0.3, w / 2, h / 2, h * 0.75)
  vig.addColorStop(0, 'rgba(0,0,0,0)')
  vig.addColorStop(1, 'rgba(0,0,0,0.18)')
  ctx.fillStyle = vig
  ctx.fillRect(0, 0, w, h)

  // film grain
  const grainData = ctx.createImageData(w, h)
  for (let i = 0; i < grainData.data.length; i += 4) {
    const v = Math.random() * 255
    grainData.data[i] = v
    grainData.data[i + 1] = v
    grainData.data[i + 2] = v
    grainData.data[i + 3] = 14
  }
  ctx.putImageData(blendGrain(ctx, grainData, w, h), 0, 0)

  return canvas.toDataURL('image/jpeg', 0.9)
}

/** multiply-blend grain over the current canvas without destroying it */
function blendGrain(ctx: CanvasRenderingContext2D, grain: ImageData, w: number, h: number): ImageData {
  const base = ctx.getImageData(0, 0, w, h)
  for (let i = 0; i < base.data.length; i += 4) {
    const g = grain.data[i] / 255
    base.data[i] = base.data[i] * (1 - g * 0.06) + 255 * g * 0.06
    base.data[i + 1] = base.data[i + 1] * (1 - g * 0.06) + 255 * g * 0.06
    base.data[i + 2] = base.data[i + 2] * (1 - g * 0.06) + 255 * g * 0.06
  }
  return base
}

function hexA(hex: string, alpha: number): string {
  const n = hex.replace('#', '')
  const r = parseInt(n.slice(0, 2), 16)
  const g = parseInt(n.slice(2, 4), 16)
  const b = parseInt(n.slice(4, 6), 16)
  return `rgba(${r},${g},${b},${alpha})`
}

/**
 * Resolve a preset into a same-origin HTMLImageElement.
 * Falls back to the atmospheric generator when /presets/*.jpg is missing.
 */
export async function resolvePresetImage(preset: ScenePreset): Promise<HTMLImageElement> {
  try {
    const img = await loadImage(preset.src)
    return img
  } catch {
    const dataURL = generateAtmosphericFallback(preset)
    return loadImage(dataURL)
  }
}

export function loadImageFromSrc(src: string): Promise<HTMLImageElement> {
  return loadImage(src)
}
