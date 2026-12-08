/**
 * postcard.ts — 1080×1440 editorial keepsake PNG compositor.
 * Uses strictly same-origin pixel data (dataURL / local preset images),
 * so canvas.toDataURL() never taints.
 */

import type { MemoryCard } from '../data/echoes'
import { majorById, vibeById, zoneById } from '../data/echoes'

const W = 1080
const H = 1440

/** deterministic pseudo-random from seed for reproducible waveform bars */
function seeded(seed: number): () => number {
  let s = seed || 1
  return () => {
    s = (s * 16807) % 2147483647
    return (s - 1) / 2147483646
  }
}

function fitText(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string {
  if (ctx.measureText(text).width <= maxWidth) return text
  if (ctx.measureText('…').width > maxWidth) return ''
  const chars = Array.from(text)
  while (chars.length && ctx.measureText(chars.join('') + '…').width > maxWidth) chars.pop()
  return chars.join('').trimEnd() + '…'
}

/**
 * Greedy measureText-based line breaking. Latin words stay unbroken;
 * CJK text may break between any characters. Renders at most maxLines —
 * any overflow is indicated with an ellipsis instead of silent truncation.
 */
function wrapNoteText(ctx: CanvasRenderingContext2D, text: string, maxWidth: number, maxLines: number): string[] {
  // tokenize: CJK/fullwidth chars are individual tokens; latin runs stay whole words
  const tokens: string[] = []
  let latin = ''
  const isCJK = (ch: string) => /[\u2E80-\u9FFF\uF900-\uFAFF\u3000-\u303F\uFF00-\uFFEF“”‘’]/.test(ch)
  for (const ch of text) {
    if (isCJK(ch)) {
      if (latin) tokens.push(latin)
      latin = ''
      tokens.push(ch)
    } else if (ch === ' ') {
      if (latin) tokens.push(latin)
      latin = ''
      tokens.push(' ')
    } else {
      latin += ch
    }
  }
  if (latin) tokens.push(latin)

  const lines: string[] = []
  let line = ''
  let overflow = false
  for (const tok of tokens) {
    const candidate = line + tok
    if (line && ctx.measureText(candidate).width > maxWidth) {
      lines.push(line)
      if (lines.length === maxLines) {
        overflow = true
        break
      }
      line = tok.trimStart()
    } else {
      line = candidate
    }
  }
  if (overflow) {
    lines[lines.length - 1] = lines[lines.length - 1].trimEnd().replace(/[”.…]?$/, '…')
  } else if (line) {
    lines.push(line)
  }
  return lines.map((line) => fitText(ctx, line, maxWidth))
}

/** small same-origin jpeg thumb for archive persistence */
export function makeThumb(img: HTMLImageElement, w = 360): string {
  const h = Math.round((w * img.height) / img.width) || 480
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  const ctx = canvas.getContext('2d')!
  ctx.drawImage(img, 0, 0, w, h)
  return canvas.toDataURL('image/jpeg', 0.72)
}

export function renderPostcard(card: MemoryCard, photo: HTMLImageElement | null, lang: 'zh' | 'en' = 'zh'): string {
  const canvas = document.createElement('canvas')
  canvas.width = W
  canvas.height = H
  const ctx = canvas.getContext('2d')!
  const rnd = seeded(card.seed)

  // archival paper
  ctx.fillStyle = '#FAF8F4'
  ctx.fillRect(0, 0, W, H)
  ctx.fillStyle = 'rgba(28,27,24,0.03)'
  for (let i = 0; i < 1400; i++) ctx.fillRect(rnd() * W, rnd() * H, 1.4, 1.4)

  // editorial header
  ctx.fillStyle = '#1C1B18'
  ctx.font = '700 52px "Noto Serif SC", Georgia, serif'
  const title = '清深拾光'
  const subtitleX = 80 + ctx.measureText(title).width + 18
  ctx.fillText(title, 80, 120)
  ctx.font = '600 22px "JetBrains Mono", monospace'
  ctx.fillStyle = '#E05A2B'
  ctx.fillText('SIGS FIELD-NOTE', subtitleX, 112)
  ctx.fillStyle = '#6E6A61'
  ctx.fillText('CAMPUS SOUND & SCENE ALCHEMIST', subtitleX, 140)
  ctx.fillStyle = '#E05A2B'
  ctx.fillRect(80, 158, W - 160, 3)

  // photo (cover) with film grain + editorial border
  const px = 80
  const py = 200
  const pw = W - 160
  const ph = 640
  const img = photo
  ctx.fillStyle = '#14161a'
  ctx.fillRect(px, py, pw, ph)
  ctx.save()
  ctx.beginPath()
  ctx.rect(px, py, pw, ph)
  ctx.clip()
  if (img && img.complete && img.naturalWidth > 0) {
    const scale = Math.max(pw / img.naturalWidth, ph / img.naturalHeight)
    const width = img.naturalWidth * scale
    const height = img.naturalHeight * scale
    ctx.drawImage(img, px + (pw - width) / 2, py + (ph - height) / 2, width, height)
  }
  // grain over photo
  ctx.fillStyle = 'rgba(244,243,239,0.12)'
  for (let i = 0; i < 900; i++) ctx.fillRect(px + rnd() * pw, py + rnd() * ph, 1.6, 1.6)
  ctx.restore()
  ctx.strokeStyle = '#E5E0D6'
  ctx.lineWidth = 2
  ctx.strokeRect(px - 1, py - 1, pw + 2, ph + 2)

  // swatches + telemetry — palette dots only, no printed hex codes
  let sx = px
  for (const hex of card.palette.slice(0, 3)) {
    ctx.fillStyle = hex
    ctx.beginPath()
    ctx.arc(sx + 36, py + ph + 68, 34, 0, Math.PI * 2)
    ctx.fill()
    ctx.strokeStyle = '#E5E0D6'
    ctx.stroke()
    sx += 110
  }
  const zone = zoneById(card.zone)
  const major = majorById(card.major)
  ctx.fillStyle = '#1C1B18'
  ctx.font = '700 30px "JetBrains Mono", monospace'
  ctx.fillText(`${card.scaleName} · ${card.bpm} BPM`, 480, py + ph + 57)
  ctx.fillStyle = '#6E6A61'
  ctx.font = '500 20px "JetBrains Mono", monospace'
  ctx.fillText(`WARMTH ${Math.round(card.warmth * 100)}% · ${lang === 'zh' ? zone.cn : zone.en.toUpperCase()}`, 480, py + ph + 88)
  if (card.ambientRecorded) ctx.fillText(`AMBIENT ${Math.round(card.ambient * 100)}% ENERGY`, 480, py + ph + 115)

  // major / hometown heritage stamps
  let tx = px
  const tag = (text: string, fill: string) => {
    ctx.font = '600 24px "Noto Sans SC", sans-serif'
    const label = fitText(ctx, text, W - px - tx - 40)
    if (!label) return
    const wTxt = ctx.measureText(label).width
    ctx.fillStyle = fill
    ctx.beginPath()
    ctx.roundRect(tx, 977, wTxt + 40, 46, 23)
    ctx.fill()
    ctx.fillStyle = '#FFFFFF'
    ctx.fillText(label, tx + 20, 1008)
    tx += wTxt + 58
  }
  tag(`${lang === 'zh' ? major.cn : major.en}`, '#660874')
  if (card.hometown) tag(card.hometown, '#1C1B18')

  // waveform bars (seeded, deterministic fingerprint)
  const wy = 1040
  const bars = 64
  const bw = (W - 160) / bars
  for (let i = 0; i < bars; i++) {
    const t = i / bars
    const amp = (0.25 + 0.75 * Math.abs(Math.sin(t * Math.PI * 3 + card.seed % 7))) * (0.5 + rnd() * 0.5)
    const bh = amp * 90
    ctx.fillStyle = i % 5 === 0 ? '#E05A2B' : '#1C1B18'
    ctx.globalAlpha = 0.85
    ctx.fillRect(px + i * bw, wy + 45 - bh / 2, bw * 0.55, bh)
    ctx.globalAlpha = 1
  }
  ctx.fillStyle = '#6E6A61'
  ctx.font = '500 16px "JetBrains Mono", monospace'
  ctx.fillText(lang === 'zh' ? 'WAVEFORM FINGERPRINT · 声景波形' : 'WAVEFORM FINGERPRINT', px, wy + 116)

  // note in serif — measureText-based wrapping (no mid-word breaks, nothing dropped)
  ctx.fillStyle = '#1C1B18'
  ctx.font = '500 40px "Noto Serif SC", Georgia, serif'
  const note = card.note || (lang === 'zh' ? '此刻的清深，被炼成了一段频率。' : 'This SIGS moment, alchemized into a frequency.')
  const lines = wrapNoteText(ctx, `“${note}”`, W - 160, 2)
  ctx.fillText(lines[0], px, 1230)
  if (lines[1]) ctx.fillText(lines[1], px, 1276)

  // vibe + date footer
  const vibe = vibeById(card.vibe)
  const date = new Date(card.createdAt).toLocaleDateString('zh-CN', { year: 'numeric', month: '2-digit', day: '2-digit' })
  ctx.fillStyle = '#6E6A61'
  ctx.font = '500 22px "JetBrains Mono", monospace'
  ctx.fillText(`${date} · ${vibe.cn} ${vibe.en} · 22.593°N`, px, 1377)
  // Tsinghua motto seal — heritage purple, right-aligned above the footer
  ctx.save()
  ctx.globalAlpha = 0.85
  ctx.fillStyle = '#660874'
  ctx.font = '600 24px "Noto Serif SC", Georgia, serif'
  ctx.textAlign = 'right'
  ctx.fillText('自强不息 · 厚德载物', W - px, 1329)
  ctx.restore()
  ctx.textAlign = 'right'
  ctx.fillStyle = '#E05A2B'
  ctx.fillText('TSINGHUA SIGS · UNIVERSITY TOWN', W - px, 1406)
  ctx.textAlign = 'left'

  return canvas.toDataURL('image/png')
}

export function downloadPostcard(dataURL: string, filename: string): void {
  const a = document.createElement('a')
  a.href = dataURL
  a.download = filename
  a.click()
}
