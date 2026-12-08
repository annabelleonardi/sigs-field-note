import { useEffect, useRef } from 'react'
import type { ParticleStyle } from '../data/echoes'
import type { ColorMusic } from '../utils/synesthesia'

interface AtmosState {
  mist: boolean
  golden: boolean
  rain: boolean
}

interface CanvasProps {
  img: HTMLImageElement | null
  major: ParticleStyle
  music: ColorMusic
  colors: string[]
  atmos: AtmosState
  onPluck: (degree: number, velocity: number) => void
}

type Particle =
  | { kind: 'node'; x: number; y: number; vx: number; vy: number; life: number; color: string }
  | { kind: 'ripple'; x: number; y: number; r: number; life: number; color: string }
  | { kind: 'shard'; x: number; y: number; vx: number; vy: number; rot: number; vr: number; size: number; life: number; color: string }
  | { kind: 'mote'; x: number; y: number; vy: number; sway: number; phase: number; size: number; life: number; color: string }
  | { kind: 'spore'; x: number; y: number; vy: number; sway: number; phase: number; size: number; life: number; color: string }
  | { kind: 'cell'; x: number; y: number; vx: number; vy: number; r: number; life: number; color: string; split: boolean }
  | { kind: 'frame'; x: number; y: number; vy: number; w: number; h: number; life: number; color: string }

interface TrailPoint {
  x: number
  y: number
  age: number
}

const MAX_PARTICLES = 220

export default function LivingPostcardCanvas({ img, major, music, colors, atmos, onPluck }: CanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const stateRef = useRef({
    img,
    major,
    colors,
    atmos,
    onPluck,
    particles: [] as Particle[],
    trail: [] as TrailPoint[],
    lastPluck: { x: 0, y: 0, t: 0 },
    pointer: { x: 0, y: 0 },
  })
  const grainRef = useRef<HTMLCanvasElement | null>(null)

  // keep refs fresh without restarting the rAF loop
  stateRef.current.img = img
  stateRef.current.major = major
  stateRef.current.colors = colors
  stateRef.current.atmos = atmos
  stateRef.current.onPluck = onPluck

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')!
    let raf = 0

    // one-time film grain pattern
    const grain = document.createElement('canvas')
    grain.width = 128
    grain.height = 128
    const gctx = grain.getContext('2d')!
    const gd = gctx.createImageData(128, 128)
    for (let i = 0; i < gd.data.length; i += 4) {
      const v = Math.random() * 255
      gd.data[i] = gd.data[i + 1] = gd.data[i + 2] = v
      gd.data[i + 3] = 26
    }
    gctx.putImageData(gd, 0, 0)
    grainRef.current = grain

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      const rect = canvas.getBoundingClientRect()
      canvas.width = Math.max(1, Math.floor(rect.width * dpr))
      canvas.height = Math.max(1, Math.floor(rect.height * dpr))
    }
    resize()
    const ro = new ResizeObserver(resize)
    ro.observe(canvas)

    const spawnAt = (x: number, y: number, vel: number) => {
      const st = stateRef.current
      const color = st.colors[Math.floor(Math.random() * st.colors.length)] ?? '#E05A2B'
      const accent = '#E05A2B'
      switch (st.major) {
        case 'ai': {
          for (let i = 0; i < 2; i++) {
            st.particles.push({
              kind: 'node',
              x: x + (Math.random() - 0.5) * 30,
              y: y + (Math.random() - 0.5) * 30,
              vx: (Math.random() - 0.5) * 0.4,
              vy: (Math.random() - 0.5) * 0.4,
              life: 1,
              color: i === 0 ? accent : color,
            })
          }
          break
        }
        case 'marine': {
          st.particles.push({ kind: 'ripple', x, y, r: 4, life: 1, color })
          if (st.particles.filter((p) => p.kind === 'ripple').length < 4) {
            st.particles.push({ kind: 'ripple', x, y, r: 12, life: 0.7, color })
          }
          break
        }
        case 'design': {
          st.trail.push({ x, y, age: 1 })
          break
        }
        case 'materials': {
          for (let i = 0; i < 2; i++) {
            st.particles.push({
              kind: 'shard',
              x,
              y,
              vx: (Math.random() - 0.5) * 2.4 * vel,
              vy: (Math.random() - 0.5) * 2.4 * vel - 0.6,
              rot: Math.random() * Math.PI,
              vr: (Math.random() - 0.5) * 0.16,
              size: 5 + Math.random() * 9,
              life: 1,
              color: i === 0 ? color : accent,
            })
          }
          break
        }
        case 'global': {
          st.particles.push({
            kind: 'mote',
            x: x + (Math.random() - 0.5) * 24,
            y,
            vy: -(0.35 + Math.random() * 0.6),
            sway: 14 + Math.random() * 20,
            phase: Math.random() * Math.PI * 2,
            size: 2.5 + Math.random() * 4,
            life: 1,
            color,
          })
          break
        }
        case 'env': {
          // moss-green spores: mote-like but slower, drifting on a green palette
          const greens = ['#7A9B6E', '#5E7F55', '#A4C08F', '#93B884']
          st.particles.push({
            kind: 'spore',
            x: x + (Math.random() - 0.5) * 28,
            y: y + (Math.random() - 0.5) * 14,
            vy: -(0.14 + Math.random() * 0.3),
            sway: 10 + Math.random() * 16,
            phase: Math.random() * Math.PI * 2,
            size: 2 + Math.random() * 3.5,
            life: 1,
            color: greens[Math.floor(Math.random() * greens.length)],
          })
          break
        }
        case 'bio': {
          // soft pulsing cell orbs that split into two smaller orbs at mid-life
          st.particles.push({
            kind: 'cell',
            x: x + (Math.random() - 0.5) * 16,
            y: y + (Math.random() - 0.5) * 16,
            vx: (Math.random() - 0.5) * 0.5,
            vy: (Math.random() - 0.5) * 0.5,
            r: 7 + Math.random() * 7,
            life: 1,
            color,
            split: false,
          })
          break
        }
        case 'habitat': {
          // thin wireframe rectangles rising like building outlines
          st.particles.push({
            kind: 'frame',
            x: x + (Math.random() - 0.5) * 22,
            y,
            vy: -(0.5 + Math.random() * 0.7),
            w: 9 + Math.random() * 18,
            h: 13 + Math.random() * 24,
            life: 1,
            color: Math.random() < 0.3 ? accent : color,
          })
          break
        }
      }
      if (st.particles.length > MAX_PARTICLES) st.particles.splice(0, st.particles.length - MAX_PARTICLES)
    }

    const render = () => {
      const st = stateRef.current
      const t = performance.now() / 1000
      const w = canvas.width
      const h = canvas.height

      ctx.clearRect(0, 0, w, h)
      ctx.fillStyle = '#1A1917'
      ctx.fillRect(0, 0, w, h)

      // photo cover
      const im = st.img
      if (im && im.complete && im.naturalWidth > 0) {
        const s = Math.max(w / im.naturalWidth, h / im.naturalHeight)
        ctx.drawImage(im, (w - im.naturalWidth * s) / 2, (h - im.naturalHeight * s) / 2, im.naturalWidth * s, im.naturalHeight * s)
      }

      // ------ major-specific physics ------
      const alive: Particle[] = []
      if (st.major === 'ai') {
        // draw lattice connections first
        const nodes = st.particles.filter((p) => p.kind === 'node')
        ctx.lineWidth = 1
        for (let i = 0; i < nodes.length; i++) {
          const a = nodes[i] as Extract<Particle, { kind: 'node' }>
          for (let j = i + 1; j < nodes.length; j++) {
            const b = nodes[j] as Extract<Particle, { kind: 'node' }>
            const dx = a.x - b.x
            const dy = a.y - b.y
            const d = Math.sqrt(dx * dx + dy * dy)
            if (d < 120 * (w / 440)) {
              ctx.strokeStyle = hexA('#4A90D9', 0.35 * Math.min(a.life, b.life))
              ctx.beginPath()
              ctx.moveTo(a.x, a.y)
              ctx.lineTo(b.x, b.y)
              ctx.stroke()
            }
          }
        }
      }
      for (const p of st.particles) {
        p.life -= p.kind === 'ripple' ? 0.012 : p.kind === 'spore' ? 0.005 : 0.008
        if (p.life <= 0) continue
        switch (p.kind) {
          case 'node': {
            p.x += p.vx
            p.y += p.vy
            const s = 3.4 * (w / 440)
            ctx.fillStyle = hexA(p.color, p.life)
            ctx.fillRect(p.x - s / 2, p.y - s / 2, s, s)
            ctx.strokeStyle = hexA(p.color, p.life * 0.5)
            ctx.strokeRect(p.x - s, p.y - s, s * 2, s * 2)
            alive.push(p)
            break
          }
          case 'ripple': {
            p.r += 1.6
            ctx.lineWidth = 2
            for (let k = 0; k < 3; k++) {
              const rr = p.r + k * 10 * (w / 440)
              ctx.strokeStyle = hexA(p.color, (p.life * (0.5 - k * 0.13)).toFixed(3))
              ctx.beginPath()
              ctx.ellipse(p.x, p.y, rr, rr * 0.62, 0, 0, Math.PI * 2)
              ctx.stroke()
            }
            alive.push(p)
            break
          }
          case 'shard': {
            p.x += p.vx
            p.y += p.vy
            p.vy += 0.05
            p.rot += p.vr
            ctx.save()
            ctx.translate(p.x, p.y)
            ctx.rotate(p.rot)
            ctx.strokeStyle = hexA(p.color, p.life * 0.9)
            ctx.lineWidth = 1.4
            ctx.beginPath()
            ctx.moveTo(0, -p.size)
            ctx.lineTo(p.size * 0.7, p.size * 0.5)
            ctx.lineTo(-p.size * 0.7, p.size * 0.5)
            ctx.closePath()
            ctx.stroke()
            ctx.fillStyle = hexA(p.color, p.life * 0.2)
            ctx.fill()
            ctx.restore()
            alive.push(p)
            break
          }
          case 'mote': {
            p.y += p.vy
            const mx = p.x + Math.sin(t * 1.2 + p.phase) * p.sway
            const glow = ctx.createRadialGradient(mx, p.y, 0, mx, p.y, p.size * 4)
            glow.addColorStop(0, hexA(p.color, p.life * 0.8))
            glow.addColorStop(1, hexA(p.color, 0))
            ctx.fillStyle = glow
            ctx.beginPath()
            ctx.arc(mx, p.y, p.size * 4, 0, Math.PI * 2)
            ctx.fill()
            ctx.fillStyle = hexA('#FFE9C4', p.life)
            ctx.beginPath()
            ctx.arc(mx, p.y, p.size * 0.7, 0, Math.PI * 2)
            ctx.fill()
            alive.push(p)
            break
          }
          case 'spore': {
            p.y += p.vy
            const sx = p.x + Math.sin(t * 0.8 + p.phase) * p.sway
            const sglow = ctx.createRadialGradient(sx, p.y, 0, sx, p.y, p.size * 3)
            sglow.addColorStop(0, hexA(p.color, p.life * 0.7))
            sglow.addColorStop(1, hexA(p.color, 0))
            ctx.fillStyle = sglow
            ctx.beginPath()
            ctx.arc(sx, p.y, p.size * 3, 0, Math.PI * 2)
            ctx.fill()
            ctx.fillStyle = hexA(p.color, p.life * 0.9)
            ctx.beginPath()
            ctx.arc(sx, p.y, p.size * 0.8, 0, Math.PI * 2)
            ctx.fill()
            alive.push(p)
            break
          }
          case 'cell': {
            // pulse, drift, then split into two smaller orbs at mid-life
            p.x += p.vx
            p.y += p.vy
            if (!p.split && p.life < 0.5) {
              p.split = true
              for (const dv of [-1, 1]) {
                alive.push({
                  kind: 'cell',
                  x: p.x + dv * p.r * 0.7,
                  y: p.y,
                  vx: p.vx + dv * 0.35,
                  vy: p.vy - 0.1,
                  r: p.r * 0.55,
                  life: Math.max(0.2, p.life),
                  color: p.color,
                  split: true,
                })
              }
              break
            }
            const pulse = p.r * (1 + Math.sin(t * 3 + p.x * 0.05) * 0.16)
            ctx.strokeStyle = hexA(p.color, p.life * 0.85)
            ctx.lineWidth = 1.6
            ctx.beginPath()
            ctx.arc(p.x, p.y, pulse, 0, Math.PI * 2)
            ctx.stroke()
            const cg = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, pulse)
            cg.addColorStop(0, hexA(p.color, p.life * 0.28))
            cg.addColorStop(1, hexA(p.color, 0))
            ctx.fillStyle = cg
            ctx.beginPath()
            ctx.arc(p.x, p.y, pulse, 0, Math.PI * 2)
            ctx.fill()
            // nucleus
            ctx.fillStyle = hexA(p.color, p.life * 0.6)
            ctx.beginPath()
            ctx.arc(p.x, p.y, pulse * 0.3, 0, Math.PI * 2)
            ctx.fill()
            alive.push(p)
            break
          }
          case 'frame': {
            p.y += p.vy
            ctx.strokeStyle = hexA(p.color, p.life * 0.75)
            ctx.lineWidth = 1
            ctx.strokeRect(p.x - p.w / 2, p.y - p.h / 2, p.w, p.h)
            // faint floor line gives the outline its "building" read
            ctx.strokeStyle = hexA(p.color, p.life * 0.3)
            ctx.beginPath()
            ctx.moveTo(p.x - p.w, p.y + p.h / 2)
            ctx.lineTo(p.x + p.w, p.y + p.h / 2)
            ctx.stroke()
            alive.push(p)
            break
          }
        }
      }
      st.particles = alive

      // painterly ribbons (design)
      if (st.major === 'design') {
        for (const pt of st.trail) pt.age -= 0.014
        st.trail = st.trail.filter((p) => p.age > 0)
        if (st.trail.length > 2) {
          for (let layer = 0; layer < 2; layer++) {
            ctx.strokeStyle = hexA(layer === 0 ? st.colors[0] ?? '#E05A2B' : '#FFE9C4', 0.4 * (st.trail[0]?.age ?? 0))
            ctx.lineWidth = (layer === 0 ? 5 : 2) * (w / 440)
            ctx.lineJoin = 'round'
            ctx.beginPath()
            st.trail.forEach((p, i) => {
              const ox = Math.sin(t * 2 + i) * 4
              if (i === 0) ctx.moveTo(p.x + ox, p.y)
              else ctx.lineTo(p.x + ox, p.y)
            })
            ctx.stroke()
          }
        }
      }

      // ------ atmosphere visual layers ------
      if (st.atmos.mist) {
        for (let i = 0; i < 3; i++) {
          const my = h * (0.25 + i * 0.22) + Math.sin(t * 0.3 + i * 2) * 14
          const mg = ctx.createLinearGradient(0, my - 30, 0, my + 30)
          mg.addColorStop(0, 'rgba(255,255,255,0)')
          mg.addColorStop(0.5, `rgba(255,255,255,${0.1 - i * 0.02})`)
          mg.addColorStop(1, 'rgba(255,255,255,0)')
          ctx.fillStyle = mg
          ctx.fillRect(0, my - 30, w, 60)
        }
      }
      if (st.atmos.golden) {
        const gg = ctx.createRadialGradient(w * 0.5, h * 0.15, 0, w * 0.5, h * 0.15, h * 0.7)
        gg.addColorStop(0, 'rgba(255,217,160,0.22)')
        gg.addColorStop(1, 'rgba(255,217,160,0)')
        ctx.fillStyle = gg
        ctx.fillRect(0, 0, w, h)
      }
      if (st.atmos.rain) {
        ctx.fillStyle = 'rgba(20,30,52,0.22)'
        ctx.fillRect(0, 0, w, h)
        ctx.strokeStyle = 'rgba(200,220,255,0.3)'
        ctx.lineWidth = 1
        for (let i = 0; i < 36; i++) {
          const rx = ((i * 97.3 + t * 260) % (w + 40)) - 20
          const ry = ((i * 61.7 + t * 420) % (h + 40)) - 20
          ctx.beginPath()
          ctx.moveTo(rx, ry)
          ctx.lineTo(rx - 3, ry + 14)
          ctx.stroke()
        }
      }

      // ------ film grain ------
      if (grainRef.current) {
        const pattern = ctx.createPattern(grainRef.current, 'repeat')
        if (pattern) {
          ctx.save()
          ctx.globalAlpha = 0.5
          ctx.translate(Math.random() * 128, Math.random() * 128)
          ctx.fillStyle = pattern
          ctx.fillRect(-128, -128, w + 256, h + 256)
          ctx.restore()
        }
      }

      // scale hint cursor glow
      const pt = st.pointer
      if (pt.x > 0) {
        const cg = ctx.createRadialGradient(pt.x, pt.y, 0, pt.x, pt.y, 46 * (w / 440))
        cg.addColorStop(0, hexA('#FFFFFF', 0.14))
        cg.addColorStop(1, 'rgba(255,255,255,0)')
        ctx.fillStyle = cg
        ctx.fillRect(pt.x - 46, pt.y - 46, 92, 92)
      }

      raf = requestAnimationFrame(render)
    }
    raf = requestAnimationFrame(render)

    const pos = (e: PointerEvent) => {
      const rect = canvas.getBoundingClientRect()
      return { x: ((e.clientX - rect.left) / rect.width) * canvas.width, y: ((e.clientY - rect.top) / rect.height) * canvas.height }
    }

    let activePointer: number | null = null
    const pluckAt = (x: number, y: number, velocity: number, now: number) => {
      const st = stateRef.current
      spawnAt(x, y, velocity)
      if ('vibrate' in navigator) navigator.vibrate?.(8)
      const count = music.scaleNotes.length
      const degree = Math.max(0, Math.min(count - 1, Math.floor((x / canvas.width) * count)))
      const height = Math.max(0, Math.min(1, y / canvas.height))
      st.onPluck(degree, 0.4 + (1 - height) * 0.6)
      st.lastPluck = { x, y, t: now }
    }

    const handleMove = (e: PointerEvent) => {
      const st = stateRef.current
      const { x, y } = pos(e)
      st.pointer = { x, y }
      if (activePointer !== e.pointerId) return
      const now = performance.now()
      const lp = st.lastPluck
      const dist = Math.hypot(x - lp.x, y - lp.y)
      if (dist > 46 * (canvas.width / 440) && now - lp.t > 130) {
        pluckAt(x, y, Math.min(1, dist / 200), now)
      } else if (st.major === 'design' && dist > 8) {
        st.trail.push({ x, y, age: 1 })
        if (st.trail.length > 40) st.trail.shift()
      }
    }

    const handleDown = (e: PointerEvent) => {
      if (!e.isPrimary || e.button !== 0 || activePointer !== null) return
      const { x, y } = pos(e)
      stateRef.current.pointer = { x, y }
      activePointer = e.pointerId
      canvas.setPointerCapture(e.pointerId)
      pluckAt(x, y, 0.55, performance.now())
    }

    const handleEnd = (e: PointerEvent) => {
      if (activePointer === e.pointerId) activePointer = null
      if (e.type === 'pointerleave' || e.pointerType !== 'mouse') stateRef.current.pointer = { x: 0, y: 0 }
    }

    canvas.addEventListener('pointermove', handleMove)
    canvas.addEventListener('pointerdown', handleDown)
    canvas.addEventListener('pointerup', handleEnd)
    canvas.addEventListener('pointercancel', handleEnd)
    canvas.addEventListener('lostpointercapture', handleEnd)
    canvas.addEventListener('pointerleave', handleEnd)

    return () => {
      cancelAnimationFrame(raf)
      ro.disconnect()
      canvas.removeEventListener('pointermove', handleMove)
      canvas.removeEventListener('pointerdown', handleDown)
      canvas.removeEventListener('pointerup', handleEnd)
      canvas.removeEventListener('pointercancel', handleEnd)
      canvas.removeEventListener('lostpointercapture', handleEnd)
      canvas.removeEventListener('pointerleave', handleEnd)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  return <canvas ref={canvasRef} className="h-full w-full touch-none cursor-crosshair" />
}

function hexA(hex: string, alpha: number | string): string {
  const n = hex.replace('#', '')
  const r = parseInt(n.slice(0, 2), 16)
  const g = parseInt(n.slice(2, 4), 16)
  const b = parseInt(n.slice(4, 6), 16)
  return `rgba(${r},${g},${b},${alpha})`
}
