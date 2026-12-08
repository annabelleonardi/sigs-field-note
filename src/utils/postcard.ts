/**
 * postcard.ts — 1080×1440 editorial keepsake PNG compositor.
 * Uses strictly same-origin pixel data (dataURL / local preset images),
 * so canvas.toDataURL() never taints.
 */

import type { MemoryCard } from '../data/echoes'
import { arrangementTempo, scaleLabel, zoneById } from '../data/echoes'

const W = 1080
const H = 1440

/** deterministic pseudo-random from seed for reproducible paper texture */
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

  const ink = '#25201F'
  const muted = '#695F59'
  const purple = '#60246C'
  const rule = '#D9CCC2'
  const margin = 76
  const contentWidth = W - margin * 2

  ctx.fillStyle = '#FAF8F4'
  ctx.fillRect(0, 0, W, H)
  ctx.fillStyle = 'rgba(37,32,31,0.04)'
  for (let i = 0; i < 2800; i++) ctx.fillRect(rnd() * W, rnd() * H, 1.2, 1.2)

  ctx.fillStyle = ink
  ctx.font = '700 68px "Noto Serif SC", Georgia, serif'
  ctx.fillText('清深拾光', margin, 115)
  ctx.textAlign = 'right'
  ctx.fillStyle = purple
  ctx.font = '600 25px "Noto Sans SC", sans-serif'
  ctx.fillText('TSINGHUA SIGS', W - margin, 81)
  ctx.fillStyle = muted
  ctx.font = '500 18px "JetBrains Mono", monospace'
  ctx.fillText('CAMPUS FIELD NOTES', W - margin, 113)
  ctx.fillStyle = rule
  ctx.fillRect(margin, 157, contentWidth, 2)

  const hasPhoto = photo?.complete && photo.naturalWidth > 0 && photo.naturalHeight > 0
  const scale = hasPhoto ? Math.min(contentWidth / photo.naturalWidth, 900 / photo.naturalHeight) : 1
  const photoWidth = hasPhoto ? Math.max(1, Math.round(photo.naturalWidth * scale)) : 0
  const photoHeight = hasPhoto ? Math.max(1, Math.round(photo.naturalHeight * scale)) : 0
  const photoY = 187 + Math.round((900 - photoHeight) * 0.39)
  if (hasPhoto) {
    ctx.drawImage(photo, Math.round((W - photoWidth) / 2), photoY, photoWidth, photoHeight)
  }

  const zone = zoneById(card.zone)
  const date = new Date(card.createdAt).toLocaleDateString(lang === 'zh' ? 'zh-CN' : 'en-GB', {
    year: 'numeric', month: 'long', day: 'numeric',
  })
  const captionY = photoY + photoHeight + (hasPhoto ? 44 : 0)
  ctx.textAlign = 'center'
  ctx.fillStyle = muted
  ctx.font = '500 24px "Noto Sans SC", sans-serif'
  ctx.fillText(`${lang === 'zh' ? zone.cn : zone.en}  ·  ${date}`, W / 2, captionY)

  const note = card.note?.trim()
  ctx.fillStyle = ink
  const reflectionSize = photoHeight < 620 ? 48 : 42
  const reflectionY = captionY + 66 + Math.max(0, 620 - photoHeight) * 0.28
  ctx.font = `500 ${reflectionSize}px "Noto Serif SC", Georgia, serif`
  const reflection = note
    ? (lang === 'zh' ? `「${note}」` : `“${note}”`)
    : (lang === 'zh' ? '清深的一刻，留在这里。' : 'A moment at SIGS, kept here.')
  for (const [index, line] of wrapNoteText(ctx, reflection, contentWidth - 28, 2).entries()) {
    ctx.fillText(line, W / 2, reflectionY + index * (reflectionSize + 10))
  }

  ctx.fillStyle = rule
  ctx.fillRect(margin, 1339, contentWidth, 2)
  ctx.textAlign = 'left'
  ctx.fillStyle = muted
  ctx.font = '500 21px "Noto Sans SC", sans-serif'
  const hometown = card.hometown?.trim()
  if (hometown) ctx.fillText(fitText(ctx, hometown, 475), margin, 1384)
  else ctx.fillText(lang === 'zh' ? '清深拾光' : 'SIGS Field-Note', margin, 1384)

  ctx.textAlign = 'right'
  ctx.fillStyle = purple
  ctx.font = '500 21px "JetBrains Mono", monospace'
  const bpm = card.ambientRecorded === undefined ? card.bpm : arrangementTempo(card.bpm, card.vibe)
  const signature = fitText(ctx, `${scaleLabel(card.scaleName)} · ${bpm} BPM`, 325)
  ctx.fillText(signature, W - margin, 1384)
  const signatureLeft = W - margin - ctx.measureText(signature).width
  card.palette.slice(0, 3).forEach((color, index) => {
    ctx.fillStyle = color
    ctx.beginPath()
    ctx.arc(signatureLeft - 70 + index * 18, 1377, 6, 0, Math.PI * 2)
    ctx.fill()
  })

  return canvas.toDataURL('image/png')
}

export function downloadPostcard(dataURL: string, filename: string): void {
  const a = document.createElement('a')
  a.href = dataURL
  a.download = filename
  a.click()
}
