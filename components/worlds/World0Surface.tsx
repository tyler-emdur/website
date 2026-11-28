'use client'
import { useState, useEffect, useRef, useCallback } from 'react'
import { useWorldStore, WorldId } from '@/lib/world-store'
import { WORLD_ROUTES } from '@/lib/worlds'
import { IDENTITY, MAILTO } from '@/lib/identity'
import { useSiteCommits } from '@/hooks/use-site-commits'
import { useEnvironment } from '@/lib/environment'

/* ── Authentic early internet palette ── */
const NAVY = '#000066'
const P = '#7700bb'
const P2 = '#5500aa'
const YELLOW = '#ffff00'
const YELLOW_DIM = '#b8a038'
const BORDER = '#3333aa'
const BORDER_LIGHT = '#5a5a9a'
const BEIGE = '#eeeeee'
const LINK = '#3366cc'
const GREEN = '#00ff00'

const img = (name: string) => `/retro/${name}.svg`

// `short` is what fits on a 84px tile at 7px Press Start 2P — roughly 12
// characters including the "W#: " prefix. Without it the long names either cut
// mid-word or wrap onto a second line and cover the thumbnail.
interface WorldItem { id: number; name: string; short: string; bg: string; ac: string }

// Which worlds exist is not Surface's business to know — `lib/worlds.ts` owns
// that, the same way `lib/identity.ts` owns who runs the place. This file used
// to keep its own copy of the list, and the copy drifted: World 10 was never
// added to it, so the front door advertised "10 worlds" in four places while
// the rest of the site said eleven, and the Directory had no tile at all.
// Surface still owns its *palette* — the background and accent are this world's
// dialect for the others, not a fact about them.
const SKIN: Record<number, { short: string; bg: string; ac: string }> = {
  0:  { short: 'Surface',  bg: '#000022', ac: '#00ff88' },
  1:  { short: 'Universe', bg: '#0d001a', ac: '#ff00aa' },
  2:  { short: 'Boulder',  bg: '#03040d', ac: '#5ecbe0' },
  3:  { short: 'KWND',     bg: '#220022', ac: '#ff55ff' },
  5:  { short: 'Machine',  bg: '#0a0e14', ac: '#5ecbe0' },
  6:  { short: 'Garage',   bg: '#0a0e14', ac: '#ffb347' },
  7:  { short: 'Contact',  bg: '#220044', ac: '#aa55ff' },
  8:  { short: 'Depart',   bg: '#0a0906', ac: '#ffd666' },
  9:  { short: 'Tape',     bg: '#0c0805', ac: '#ff4433' },
  10: { short: 'Built',    bg: '#0a0a09', ac: '#c9be9e' },
  14: { short: 'Costco',   bg: '#0b0b10', ac: '#F472B6' },
}

const ALL_WORLDS: WorldItem[] = WORLD_ROUTES.map(w => ({
  id: w.id,
  name: w.title,
  ...SKIN[w.id],
}))

function PanelHeader({ label, style }: { label: string; style?: React.CSSProperties }) {
  return (
    <div style={{
      background: `linear-gradient(90deg, ${P} 0%, ${P2} 100%)`,
      padding: '3px 7px', color: YELLOW, fontSize: 10, fontWeight: 900,
      letterSpacing: 1, borderBottom: `1px solid ${P}`,
      fontFamily: '"Arial Black", Arial, sans-serif', ...style
    }}>
      {label}
    </div>
  )
}

function MiniPanel({ label, children, style, headerStyle, noPad }: {
  label: string; children: React.ReactNode; style?: React.CSSProperties; headerStyle?: React.CSSProperties; noPad?: boolean
}) {
  return (
    <div style={{ border: `2px solid ${BORDER}`, margin: 4, background: '#000033', overflow: 'hidden', ...style }}>
      <PanelHeader label={label} style={headerStyle} />
      <div style={noPad ? undefined : { padding: '6px 8px' }}>{children}</div>
    </div>
  )
}

// Each world's thumbnail is a tiny looping animation of the thing itself —
// a strip of live previews, like a wall of small TVs.
function WorldThumbnail({ world, onClick }: { world: WorldItem; onClick: () => void }) {
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const cv = canvasRef.current
    if (!cv) return
    const cx = cv.getContext('2d')
    if (!cx) return
    let raf = 0
    let t = 0
    const W = 80, H = 60
    const ac = world.ac

    const draw = () => {
      t += 0.016
      cx.globalAlpha = 1
      cx.fillStyle = world.bg
      cx.fillRect(0, 0, W, H)

      switch (world.id) {
        case 0: { // surface: drifting starfield
          for (let i = 0; i < 16; i++) {
            const x = ((i * 37 + 80) - t * (6 + (i % 3) * 5)) % W
            const y = (i * 23 + 7) % H
            cx.globalAlpha = 0.3 + 0.6 * Math.abs(Math.sin(t * 2 + i))
            cx.fillStyle = i % 4 === 0 ? '#ffffff' : ac
            cx.fillRect((x + W) % W, y, i % 5 === 0 ? 2 : 1, i % 5 === 0 ? 2 : 1)
          }
          break
        }
        case 1: { // universe: bodies in orbit
          cx.globalAlpha = 0.9
          cx.fillStyle = '#ffffff'
          cx.beginPath(); cx.arc(40, 30, 2.5, 0, Math.PI * 2); cx.fill()
          ;[9, 15, 22].forEach((r, k) => {
            cx.globalAlpha = 0.25
            cx.strokeStyle = ac
            cx.beginPath(); cx.ellipse(40, 30, r, r * 0.62, 0, 0, Math.PI * 2); cx.stroke()
            const a = t * (1.2 - k * 0.3) + k * 2.1
            cx.globalAlpha = 0.95
            cx.fillStyle = ac
            cx.beginPath(); cx.arc(40 + Math.cos(a) * r, 30 + Math.sin(a) * r * 0.62, 1.6, 0, Math.PI * 2); cx.fill()
          })
          break
        }
        case 2: { // explorer: ridgeline + a run tracing across it
          cx.globalAlpha = 0.5
          cx.strokeStyle = ac
          cx.beginPath()
          for (let x = 0; x <= W; x += 4) {
            const y = 38 - Math.sin(x / 9) * 6 - Math.sin(x / 4 + 2) * 3
            x === 0 ? cx.moveTo(x, y) : cx.lineTo(x, y)
          }
          cx.stroke()
          const px = (t * 18) % (W + 20) - 10
          cx.globalAlpha = 1
          cx.fillStyle = '#FC4C02'
          for (let k = 0; k < 8; k++) {
            const x = px - k * 3
            if (x < 0 || x > W) continue
            cx.globalAlpha = 1 - k / 9
            cx.fillRect(x, 44 + Math.sin(x / 7) * 5, 2, 2)
          }
          break
        }
        case 3: { // broadcast: TV static, sometimes the channel number
          for (let i = 0; i < 220; i++) {
            const v = Math.random()
            cx.globalAlpha = v * 0.5
            cx.fillStyle = '#ffffff'
            cx.fillRect(Math.random() * W, Math.random() * H, 1.5, 1.5)
          }
          const sl = (t * 26) % (H + 10)
          cx.globalAlpha = 0.22
          cx.fillStyle = '#ffffff'
          cx.fillRect(0, sl, W, 2)
          if (Math.sin(t * 0.7) > 0.86) {
            cx.globalAlpha = 0.9
            cx.fillStyle = ac
            cx.font = 'bold 16px monospace'
            cx.textAlign = 'center'
            cx.fillText('CH 88', 40, 34)
          }
          break
        }
        case 5: { // machine: terminal typing itself
          cx.globalAlpha = 1
          cx.fillStyle = ac
          const lines = 5
          for (let i = 0; i < lines; i++) {
            const prog = Math.max(0, Math.min(1, (t * 0.5 - i * 0.55) % (lines * 0.55 + 1.4)))
            cx.globalAlpha = 0.75
            cx.fillRect(6, 8 + i * 9, prog * (46 + (i * 17) % 20), 3)
          }
          if (Math.sin(t * 6) > 0) {
            cx.globalAlpha = 1
            cx.fillRect(6, 8 + lines * 9, 5, 6)
          }
          break
        }
        case 6: { // garage: the night road, dashes coming at you
          cx.globalAlpha = 0.55
          cx.strokeStyle = 'rgba(220,220,190,0.8)'
          cx.beginPath()
          cx.moveTo(40 - 3, 22); cx.lineTo(6, H)
          cx.moveTo(40 + 3, 22); cx.lineTo(74, H)
          cx.stroke()
          for (let k = 0; k < 4; k++) {
            const p = ((t * 0.5 + k / 4) % 1)
            const y = 22 + p * p * (H - 22)
            const w = 1 + p * 3
            cx.globalAlpha = 0.2 + p * 0.8
            cx.fillStyle = ac
            cx.fillRect(40 - w / 2, y, w, 2 + p * 5)
          }
          cx.globalAlpha = 0.8
          cx.fillStyle = '#ff3b30'
          if (Math.sin(t * 2.4) > 0.2) cx.fillRect(62, 14, 2, 2)
          break
        }
        case 7: { // endpoint: a signal pulsing out
          for (let k = 0; k < 3; k++) {
            const r = ((t * 14 + k * 11) % 32)
            cx.globalAlpha = Math.max(0, 0.8 - r / 32)
            cx.strokeStyle = ac
            cx.beginPath(); cx.arc(40, 30, r, 0, Math.PI * 2); cx.stroke()
          }
          cx.globalAlpha = 1
          cx.fillStyle = ac
          cx.beginPath(); cx.arc(40, 30, 2, 0, Math.PI * 2); cx.fill()
          break
        }
        case 8: { // departures: rows of flip-board text resolving left to right
          cx.fillStyle = ac
          for (let r = 0; r < 7; r++) {
            const phase = (t * 0.55 + r * 0.32) % 1.6
            const settled = Math.min(1, phase / 0.9)
            const w = settled * 60
            cx.globalAlpha = 0.28 + settled * 0.5
            cx.fillRect(6, 6 + r * 7, w, 3)
            if (settled < 1) { // the frontier still flipping
              cx.globalAlpha = 0.9
              cx.fillRect(6 + w, 6 + r * 7, 3 + (r % 3) * 2, 3)
            }
          }
          break
        }
        case 9: { // answering machine: a message playing back
          cx.fillStyle = ac
          for (let i = 0; i < 13; i++) {
            const h = 4 + Math.abs(Math.sin(t * 3.2 + i * 1.7)) * Math.abs(Math.sin(t * 0.9 + i)) * 20
            cx.globalAlpha = 0.85
            cx.fillRect(8 + i * 5, 30 - h / 2, 3, h)
          }
          cx.globalAlpha = Math.sin(t * 4) > 0 ? 1 : 0.15
          cx.beginPath(); cx.arc(70, 8, 2.5, 0, Math.PI * 2); cx.fill()
          break
        }
        case 10: { // the directory: a specimen mark draws itself, then gets struck
          // 6s loop — 0..0.55 draw the seal, 0.55..0.75 hold, 0.75..1 strike it
          const L = (t % 6) / 6
          const sides = 5
          const pts: [number, number][] = []
          for (let i = 0; i < sides; i++) {
            const a = -Math.PI / 2 + (i / sides) * Math.PI * 2
            pts.push([40 + Math.cos(a) * 15, 30 + Math.sin(a) * 15])
          }
          const drawn = Math.min(1, L / 0.55) * sides
          cx.globalAlpha = 0.85
          cx.strokeStyle = ac
          cx.lineWidth = 1
          cx.beginPath()
          cx.moveTo(pts[0][0], pts[0][1])
          for (let i = 1; i <= Math.floor(drawn); i++) cx.lineTo(pts[i % sides][0], pts[i % sides][1])
          const f = drawn % 1
          if (f > 0 && Math.floor(drawn) < sides) {
            const a = pts[Math.floor(drawn) % sides], b = pts[(Math.floor(drawn) + 1) % sides]
            cx.lineTo(a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f)
          }
          cx.stroke()
          cx.globalAlpha = 0.5
          cx.beginPath(); cx.arc(40, 30, 21, 0, Math.PI * 2 * Math.min(1, L / 0.55)); cx.stroke()
          cx.globalAlpha = 0.9
          cx.fillStyle = ac
          cx.beginPath(); cx.arc(40, 30, 1.4, 0, Math.PI * 2); cx.fill()
          if (L > 0.75) { // never shipped
            const s = (L - 0.75) / 0.25
            cx.globalAlpha = 0.95
            cx.strokeStyle = '#b4342a'
            cx.lineWidth = 1.5
            cx.beginPath()
            cx.moveTo(14, 12)
            cx.lineTo(14 + 52 * s, 12 + 36 * s)
            cx.stroke()
          }
          cx.lineWidth = 1
          break
        }
        case 14: { // aisle: the corridor, receding, lights failing
          const flick = Math.sin(t * 19) * Math.sin(t * 7.3) < -0.88 ? 0.3 : 1
          for (let k = 5; k >= 0; k--) {
            const s = k / 5
            const x = 8 + s * 26, y = 5 + s * 19
            cx.globalAlpha = (0.14 + (1 - s) * 0.32) * flick
            cx.strokeStyle = k === 0 ? ac : '#c9c4b6'
            cx.strokeRect(x, y, W - x * 2, H - y * 2)
          }
          cx.globalAlpha = 0.9 * flick
          cx.fillStyle = '#ff2a1a'
          cx.font = '6px monospace'
          cx.textAlign = 'center'
          cx.fillText('EXIT', 40, 30)
          break
        }
      }
      cx.globalAlpha = 1
      raf = requestAnimationFrame(draw)
    }
    draw()
    return () => cancelAnimationFrame(raf)
  }, [world])

  return (
    <button onClick={onClick} className="wt" title={`World ${world.id}: ${world.name}`} style={{
      flexShrink: 0, width: 84, height: 64, border: `2px groove ${BORDER_LIGHT}`,
      cursor: 'pointer', background: world.bg, display: 'block', position: 'relative', padding: 0
    }}>
      <canvas ref={canvasRef} width={80} height={60} style={{ display: 'block', width: '100%', height: '100%' }} />
      <div className="wlbl" style={{
        position: 'absolute', bottom: 0, left: 0, right: 0,
        background: 'rgba(0,0,0,.8)', color: '#00ccff', fontSize: 7,
        fontFamily: '"Press Start 2P", monospace', textAlign: 'center', padding: '1px 0',
        whiteSpace: 'nowrap', overflow: 'hidden'
      }}>
        W{world.id}: {world.short}
      </div>
    </button>
  )
}

// The one artifact every page like this used to have: a mechanical hit counter
// ticking at the bottom of the page. This one doesn't lie — it counts *your*
// visits from this browser and remembers the day you first wandered in. Come
// back and it knows you.
function HitCounter() {
  const [visits, setVisits] = useState<number | null>(null)
  const [since, setSince] = useState<string>('')
  const ran = useRef(false)

  useEffect(() => {
    if (ran.current) return
    ran.current = true
    try {
      const prev = parseInt(localStorage.getItem('w0_visits') || '0', 10) || 0
      const next = prev + 1
      localStorage.setItem('w0_visits', String(next))
      let first = localStorage.getItem('w0_first_visit')
      if (!first) {
        first = new Date().toISOString()
        localStorage.setItem('w0_first_visit', first)
      }
      setSince(new Date(first).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }))
      setVisits(next)
    } catch {
      setVisits(1)
    }
  }, [])

  const digits = String(visits ?? 0).padStart(6, '0').split('')
  const returning = (visits ?? 0) > 1

  return (
    <div style={{ textAlign: 'center', padding: '2px 0 4px' }}>
      <div style={{
        fontFamily: '"Press Start 2P", monospace', fontSize: 7, letterSpacing: 1,
        color: returning ? '#00ffaa' : '#ffcc33', marginBottom: 6, lineHeight: 1.6,
        textShadow: returning ? '0 0 5px rgba(0,255,170,0.5)' : '0 0 5px rgba(255,204,51,0.4)',
      }}>
        {returning ? 'WELCOME BACK' : 'YOU ARE VISITOR'}
      </div>
      <div style={{ display: 'inline-flex', gap: 2, background: '#000', padding: 3, border: '2px inset #333366' }}>
        {digits.map((d, i) => (
          <span key={i} style={{
            display: 'inline-block', width: 15, height: 22, lineHeight: '22px',
            fontFamily: 'VT323, "Courier New", monospace', fontSize: 20, fontWeight: 700,
            color: '#00ff33', textShadow: '0 0 5px rgba(0,255,51,0.7)', textAlign: 'center',
            background: 'linear-gradient(180deg,#020a02,#001200 50%,#020a02)',
            border: '1px solid #0a2a0a',
            boxShadow: 'inset 0 3px 5px rgba(0,0,0,0.8), inset 0 -2px 3px rgba(0,60,0,0.4)',
          }}>{visits === null ? '0' : d}</span>
        ))}
      </div>
      <div style={{ fontSize: 8, color: '#555568', marginTop: 6, fontFamily: '"Courier New", monospace' }}>
        {since ? <>member since {since}</> : 'counting…'}
        <span style={{ color: '#333355', display: 'block', marginTop: 2 }}>(this terminal)</span>
      </div>
    </div>
  )
}

const NAV = [
  { icon: 'rocket', label: 'Enter Universe', action: 'enter' as const },
  { icon: 'icon-download', label: 'Source Code', href: IDENTITY.repo },
  { icon: 'icon-gear', label: 'Contact', href: MAILTO },
]

export default function World0Surface() {
  const navigateTo = useWorldStore(s => s.navigateTo)
  // The clock and the temperature are the same Boulder clock and temperature
  // every other world is reading — see lib/environment.ts. This world just
  // happens to render them as a 1998 status bar.
  const env = useEnvironment()
  const time = `${env.clock.padStart(5, '0')} ${env.meridiem}`
  const weather = env.weather
  // The "last updated" stamp is a literal claim, so it reads from the repo's
  // live commit feed rather than a date frozen into the bundle at build time.
  // `lastUpdatedLabel` is null until something real is known — every place it
  // renders hides itself rather than printing a date the site can't back up.
  const { commits: ghCommits, lastUpdated: lastUpdatedLabel } = useSiteCommits(5)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const heroRef = useRef<HTMLDivElement>(null)
  const trafficRef = useRef<HTMLDivElement>(null)
  const ipRef = useRef<HTMLDivElement>(null)
  const lastSparkleRef = useRef<number>(0)

  const go = useCallback(() => navigateTo(1, { type: 'door' }), [navigateTo])
  const goMachine = useCallback(() => navigateTo(5, { type: 'door' }), [navigateTo])

  useEffect(() => {
    const container = trafficRef.current
    if (!container) return
    const script = document.createElement('script')
    script.type = 'text/javascript'
    script.src = '//cdn.livetrafficfeed.com/static/v6/live.js?bc=000011&tc=00ff88&brd1=006633&lnk=00ccff&hc=003322&hfc=00ff88&nc=ffff00&vv=255&tft=10&ro=0&res=0'
    container.appendChild(script)
    return () => { if (container.contains(script)) container.removeChild(script) }
  }, [])

  useEffect(() => {
    const container = ipRef.current
    if (!container) return
    const script = document.createElement('script')
    script.type = 'text/javascript'
    script.src = '//cdn.livetrafficfeed.com/static/ip-widget/live.v3.js?ro=0&un=0&type=1'
    container.appendChild(script)
    return () => { if (container.contains(script)) container.removeChild(script) }
  }, [])

  useEffect(() => {
    const chars = ['★', '✦', '✺', '·', '*', '♦', '✧']
    const colors = ['#ffff00', '#ff00ff', '#00ffff', '#ff8800', '#00ff00', '#ffffff', '#ff00aa']
    const onMove = (e: MouseEvent) => {
      const now = performance.now()
      if (now - lastSparkleRef.current < 35) return
      lastSparkleRef.current = now
      const el = document.createElement('span')
      el.textContent = chars[Math.floor(Math.random() * chars.length)]
      const sz = Math.floor(Math.random() * 10) + 8
      el.style.cssText = `position:fixed;pointer-events:none;z-index:99999;left:${e.clientX - sz / 2}px;top:${e.clientY - sz / 2}px;font-size:${sz}px;color:${colors[Math.floor(Math.random() * colors.length)]};animation:w0-sparkle-fade 0.75s ease-out forwards;user-select:none;line-height:1`
      document.body.appendChild(el)
      setTimeout(() => el.remove(), 800)
    }
    window.addEventListener('mousemove', onMove)
    return () => window.removeEventListener('mousemove', onMove)
  }, [])

  useEffect(() => {
    const cv = canvasRef.current
    const hero = heroRef.current
    if (!cv || !hero) return
    const cx = cv.getContext('2d')
    if (!cx) return

    let stars: { x: number; y: number; r: number; spd: number; tw: number; col: string; isCross: boolean }[] = []
    let raf = 0
    let lastTime = performance.now()

    const comet = { x: -100, y: -100, vx: 0, vy: 0, active: false, timer: 3.0 }
    const uconSatellite = { x: -150, y: 70, active: false, timer: 12.0 }

    const planets = [
      { xPct: 0.16, yPct: 0.38, r: 8, col: '#ff5533', ring: true, ringCol: '#ffaa66' },
      { xPct: 0.74, yPct: 0.22, r: 12, col: '#33aaff', ring: false, ringCol: '' },
      { xPct: 0.88, yPct: 0.75, r: 5, col: '#ffcc33', ring: true, ringCol: '#eeee55' },
    ]

    const resize = () => {
      cv.width = hero.offsetWidth
      cv.height = hero.offsetHeight
      stars = Array.from({ length: 180 }, () => ({
        x: Math.random() * cv.width,
        y: Math.random() * cv.height,
        r: Math.random() * 1.5 + 0.12,
        spd: Math.random() * 0.12 + 0.02,
        tw: Math.random() * Math.PI * 2,
        col: ['#ccccdd', '#aaaacc', '#bbaabb', '#aabbcc', '#cccaaa'][Math.floor(Math.random() * 5)],
        isCross: Math.random() < 0.08,
      }))
    }

    const frame = () => {
      const now = performance.now()
      const dt = (now - lastTime) / 1000
      lastTime = now
      cx.clearRect(0, 0, cv.width, cv.height)

      stars.forEach(s => {
        s.tw += 0.012
        s.x -= s.spd
        if (s.x < 0) s.x = cv.width
        cx.beginPath()
        if (s.isCross) {
          cx.strokeStyle = s.col
          cx.lineWidth = 0.8
          cx.globalAlpha = 0.3 + 0.6 * Math.abs(Math.sin(s.tw))
          cx.moveTo(s.x - 3, s.y); cx.lineTo(s.x + 3, s.y)
          cx.moveTo(s.x, s.y - 3); cx.lineTo(s.x, s.y + 3)
          cx.stroke()
        } else {
          cx.arc(s.x, s.y, s.r, 0, Math.PI * 2)
          cx.fillStyle = s.col
          cx.globalAlpha = 0.25 + 0.55 * Math.abs(Math.sin(s.tw))
          cx.fill()
        }
      })
      cx.globalAlpha = 1

      planets.forEach(p => {
        const px = p.xPct * cv.width
        const py = p.yPct * cv.height
        cx.beginPath()
        cx.arc(px, py, p.r, 0, Math.PI * 2)
        cx.fillStyle = p.col
        cx.fill()
        const grad = cx.createRadialGradient(px - p.r * 0.3, py - p.r * 0.3, 0, px, py, p.r)
        grad.addColorStop(0, 'rgba(255,255,255,0.25)')
        grad.addColorStop(0.5, 'transparent')
        grad.addColorStop(1, 'rgba(0,0,0,0.55)')
        cx.beginPath()
        cx.arc(px, py, p.r, 0, Math.PI * 2)
        cx.fillStyle = grad
        cx.fill()
        if (p.ring) {
          cx.strokeStyle = p.ringCol
          cx.lineWidth = 1.5
          cx.beginPath()
          cx.ellipse(px, py, p.r * 1.6, p.r * 0.45, -Math.PI / 8, 0, Math.PI * 2)
          cx.stroke()
        }
      })

      if (!comet.active) {
        comet.timer -= dt
        if (comet.timer <= 0) {
          comet.active = true
          comet.x = Math.random() * cv.width * 0.6
          comet.y = 0
          comet.vx = Math.random() * 120 + 100
          comet.vy = Math.random() * 70 + 60
        }
      } else {
        const tailGrad = cx.createLinearGradient(comet.x, comet.y, comet.x - comet.vx * 0.12, comet.y - comet.vy * 0.12)
        tailGrad.addColorStop(0, 'rgba(255,255,255,0.7)')
        tailGrad.addColorStop(1, 'transparent')
        cx.strokeStyle = tailGrad
        cx.lineWidth = 1.5
        cx.beginPath()
        cx.moveTo(comet.x, comet.y)
        cx.lineTo(comet.x - comet.vx * 0.12, comet.y - comet.vy * 0.12)
        cx.stroke()
        comet.x += comet.vx * dt
        comet.y += comet.vy * dt
        if (comet.x > cv.width || comet.y > cv.height) {
          comet.active = false
          comet.timer = Math.random() * 12 + 8
        }
      }

      if (!uconSatellite.active) {
        uconSatellite.timer -= dt
        if (uconSatellite.timer <= 0) {
          uconSatellite.active = true
          uconSatellite.x = -100
          uconSatellite.y = Math.random() * (cv.height - 80) + 40
        }
      } else {
        uconSatellite.x += 35 * dt
        const sx = uconSatellite.x
        const sy = uconSatellite.y
        cx.fillStyle = '#33aaff'
        cx.fillRect(sx - 15, sy - 3, 6, 6)
        cx.fillRect(sx + 9, sy - 3, 6, 6)
        cx.strokeStyle = '#888'
        cx.lineWidth = 1
        cx.beginPath()
        cx.moveTo(sx - 9, sy); cx.lineTo(sx + 9, sy)
        cx.stroke()
        cx.fillStyle = '#bbbbbb'
        cx.beginPath()
        cx.arc(sx, sy, 4, 0, Math.PI * 2)
        cx.fill()
        cx.fillStyle = '#ffcc00'
        cx.fillRect(sx - 20, sy + 8, 40, 7)
        cx.strokeStyle = '#000'
        cx.lineWidth = 0.5
        cx.strokeRect(sx - 20, sy + 8, 40, 7)
        cx.fillStyle = '#000'
        cx.font = '5px monospace'
        cx.textAlign = 'center'
        cx.fillText('UNDER CONST', sx, sy + 13)
        if (uconSatellite.x > cv.width + 30) {
          uconSatellite.active = false
          uconSatellite.timer = 30.0
        }
      }

      raf = requestAnimationFrame(frame)
    }

    resize()
    frame()
    const ro = new ResizeObserver(resize)
    ro.observe(hero)
    return () => { cancelAnimationFrame(raf); ro.disconnect() }
  }, [])

  const linkStyle: React.CSSProperties = { color: LINK, textDecoration: 'underline', cursor: 'pointer' }

  return (
    <div className="w0-root" style={{
      position: 'fixed', inset: 0, display: 'flex', flexDirection: 'column',
      background: NAVY, fontFamily: 'Arial, Helvetica, sans-serif', fontSize: 12,
      userSelect: 'none', border: '3px ridge #3333aa',
      backgroundImage: `radial-gradient(ellipse at 50% 0%, #110033 0%, transparent 60%), radial-gradient(ellipse at 0% 100%, #110022 0%, transparent 50%)`
    }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Press+Start+2P&family=VT323&display=swap');
        .w0-link { color:${LINK}; text-decoration:underline; cursor:pointer; background:none; border:none; font:inherit; padding:0 }
        .w0-link:hover { color:${YELLOW} }
        .w0-link:visited { color:#8866aa }
        .w0-pixel { font-family:"Press Start 2P","Courier New",monospace }
        .w0-mono { font-family:"Courier New",monospace }
        .w0-img { image-rendering:pixelated; display:block }
        .w0-scroll::-webkit-scrollbar { width:10px; height:8px; background:#000033 }
        .w0-scroll::-webkit-scrollbar-thumb { background:#440088 }
        .w0-scroll::-webkit-scrollbar-button { background:#330066; height:12px }

        .w0-ibtn {
          display:block; background:linear-gradient(180deg,#ffff55,#cccc00);
          color:#000033; font-family:"Arial Black",Arial,sans-serif;
          font-size:11px; font-weight:900; text-align:center; text-decoration:none;
          padding:5px 8px; border:2px outset #ffff99; margin:3px; letter-spacing:1px; cursor:pointer;
          box-shadow: 1px 1px 0px #000;
        }
        .w0-ibtn:hover { filter:brightness(1.12) }
        .w0-ibtn:active { border-style:inset; transform:translate(1px,1px); box-shadow:none; }

        .w0-ebtn {
          display:inline-block; padding:10px 24px;
          font-family:"Arial Black",Arial,sans-serif; font-size:15px; font-weight:900;
          text-transform:uppercase; border:3px outset #ffffff; cursor:pointer;
          letter-spacing:1px; text-align:center; line-height:1.1;
          box-shadow: 2px 2px 0px #000, inset 1px 1px 0px rgba(255,255,255,0.4);
          text-shadow: 1px 1px 0px #000;
        }
        .w0-ebtn:hover {
          filter:brightness(1.18);
          box-shadow: 0 0 6px rgba(0,255,0,0.6), inset 1px 1px 0px rgba(255,255,255,0.4);
        }
        .w0-ebtn:active { border-style:inset; transform:translate(1.5px,1.5px); box-shadow:none; }

        @keyframes w0-pulse { 0%,100%{opacity:1;box-shadow:0 0 6px #00ff00} 50%{opacity:.3;box-shadow:0 0 2px #00ff00} }
        .w0-led { animation:w0-pulse 2s ease-in-out infinite }

        @keyframes w0-spin { to { transform:rotate(360deg) } }
        .w0-spin { animation:w0-spin 9s linear infinite }

        @keyframes w0-blink { 50% { opacity:0 } }
        .w0-blink { animation:w0-blink 1.2s step-end infinite }

        @keyframes w0-construct {
          0% { background-position:0 0 }
          100% { background-position:40px 0 }
        }
        .w0-construct {
          height:14px;
          background:repeating-linear-gradient(-45deg,#c8a030,#c8a030 8px,#1a1028 8px,#1a1028 16px);
          background-size:40px 40px;
          animation:w0-construct 1s linear infinite;
          border-bottom:1px solid ${BORDER};
        }

        .w0-ticker-wrap { overflow:hidden; white-space:nowrap; }
        .w0-ticker { display:inline-block; animation:w0-scroll 32s linear infinite; color:#00ff00; font-family:"Courier New",monospace; font-size:11px; padding-left:100% }
        @keyframes w0-scroll { 0%{transform:translateX(0)} 100%{transform:translateX(-100%)} }

        .w0-welcome {
          background-color:${BEIGE};
          border-right:2px solid ${BORDER};
          font-family:Arial,Helvetica,sans-serif;
          position:relative; overflow:hidden;
        }
        .w0-welcome::after {
          content:" "; display:block; position:absolute; top:0; left:0; bottom:0; right:0;
          background:repeating-linear-gradient(0deg,rgba(0,0,0,0.05),rgba(0,0,0,0.05) 1px,transparent 1px,transparent 2px);
          pointer-events:none; z-index:10;
        }
        .w0-welcome hr { border:none; border-top:1px solid #aaaaaa; margin:6px 0; position:relative; z-index:11; }
        .w0-wobble { display:inline-block; transform:rotate(-0.5deg) }

        .wt {
          flex-shrink:0; width:84px; height:64px; border:2px groove ${BORDER_LIGHT};
          cursor:pointer; position:relative; overflow:hidden;
          text-decoration:none; display:block;
          transition:transform 0.2s ease, border-color 0.2s ease, box-shadow 0.2s ease;
        }
        .wt:hover { transform:scale(1.06); border-color:${YELLOW} !important; box-shadow:0 0 8px ${YELLOW}; z-index:20; }
        .wlbl {
          position:absolute; bottom:0; left:0; right:0;
          background:rgba(0,0,0,.85); color:#00ccff; font-size:7px;
          font-family:'Courier New',monospace; text-align:center; padding:2px;
        }

        .w0-title-crt {
          font-family:"Press Start 2P","Courier New",monospace;
          font-size:clamp(15px,2.5vw,26px); color:#ffffff;
          text-shadow:0 0 4px rgba(0,255,0,0.6),3px 0 0 rgba(255,0,0,0.75),-3px 0 0 rgba(0,255,255,0.75),4px 4px 0px #060012;
          letter-spacing:1px; line-height:1.45; filter:blur(0.3px);
        }

        @keyframes w0-flash-ad {
          0%,49% { background-color:#ff0000; color:#ffffff; border-color:#ffff00; }
          50%,100% { background-color:#ffff00; color:#ff0000; border-color:#ff0000; }
        }
        .w0-flash-ad {
          animation:w0-flash-ad 0.6s step-end infinite;
          border:2px solid #ffff00; font-family:"Press Start 2P",sans-serif;
          font-size:8px !important; padding:2px 6px; font-weight:bold;
          display:inline-block; text-shadow:none; position:relative; z-index:11;
        }

        @keyframes w0-rocket-drift {
          0%,100% { transform:translateY(0) rotate(-18deg); }
          50% { transform:translateY(-7px) rotate(-16deg); }
        }
        .w0-rocket { animation:w0-rocket-drift 5.5s ease-in-out infinite; }

        @keyframes w0-mail-bounce {
          0%,100% { transform:translateY(0) rotate(0deg); }
          30% { transform:translateY(-6px) rotate(-8deg); }
          60% { transform:translateY(-2px) rotate(4deg); }
        }
        .w0-gif-mail { animation:w0-mail-bounce 1.2s ease-in-out infinite; display:inline-block; }

        @keyframes w0-rainbow {
          0%{color:#ff0000} 17%{color:#ff8800} 33%{color:#ffff00}
          50%{color:#00ff00} 67%{color:#0088ff} 83%{color:#cc00ff} 100%{color:#ff0000}
        }
        .w0-rainbow { animation:w0-rainbow 2.2s linear infinite; }

        @keyframes w0-cursor-blink { 0%,49%{opacity:1} 50%,100%{opacity:0} }
        .w0-cursor { animation:w0-cursor-blink 0.9s step-end infinite; font-weight:900; }

        /* ===  More GIF-like retro decorations === */
        @keyframes w0-bounce {
          0%,100% { transform: translateY(0) rotate(0deg); }
          30% { transform: translateY(-11px) rotate(-6deg); }
          60% { transform: translateY(-5px) rotate(4deg); }
        }
        .w0-bounce { animation: w0-bounce 0.85s ease-in-out infinite; display: inline-block; }

        @keyframes w0-wiggle-gif {
          0%,100% { transform: rotate(-8deg) scale(1); }
          50% { transform: rotate(8deg) scale(1.1); }
        }
        .w0-wiggle-gif { animation: w0-wiggle-gif 0.38s ease-in-out infinite; display: inline-block; }

        @keyframes w0-twinkle {
          0%,100% { opacity:1; transform:scale(1) rotate(0deg); color:#ffff00; }
          25% { opacity:0.25; transform:scale(0.75) rotate(20deg); color:#ff00ff; }
          50% { opacity:1; transform:scale(1.25) rotate(0deg); color:#00ffff; }
          75% { opacity:0.5; transform:scale(0.85) rotate(-20deg); color:#ff8800; }
        }
        .w0-twinkle   { animation: w0-twinkle 1.1s ease-in-out infinite; display:inline-block; }
        .w0-twinkle-b { animation: w0-twinkle 1.1s ease-in-out infinite 0.37s; display:inline-block; }
        .w0-twinkle-c { animation: w0-twinkle 1.1s ease-in-out infinite 0.74s; display:inline-block; }

        @keyframes w0-rainbow-hr {
          0%   { background-position: 0% 50%; }
          100% { background-position: 200% 50%; }
        }
        .w0-hr-rainbow {
          height: 5px; border: none; margin: 7px 0;
          background: linear-gradient(90deg,#ff0000,#ff8800,#ffff00,#00ff00,#00ffff,#0066ff,#cc00ff,#ff0000);
          background-size: 200% auto;
          animation: w0-rainbow-hr 1.4s linear infinite;
        }

        @keyframes w0-click-pulse {
          0%,100% { transform:scale(1); box-shadow:0 0 4px #ff0; }
          50% { transform:scale(1.04); box-shadow:0 0 14px #ff0, 0 0 28px #f80; }
        }
        .w0-click-here {
          animation: w0-click-pulse 0.9s ease-in-out infinite;
          display:inline-block; background:linear-gradient(180deg,#ff4400,#cc0000);
          color:#fff; font-family:"Press Start 2P",monospace; font-size:8px;
          padding:6px 16px; border:3px outset #ff8800; cursor:pointer;
          text-shadow:1px 1px 0 #000; letter-spacing:1px;
        }

        @keyframes w0-pixel-float {
          0%,100% { transform: translateY(0px) rotate(0deg); }
          33% { transform: translateY(-8px) rotate(5deg); }
          66% { transform: translateY(-4px) rotate(-3deg); }
        }
        .w0-pixel-float { animation: w0-pixel-float 3s ease-in-out infinite; display:inline-block; }

        @keyframes w0-sparkle-fade {
          0% { opacity: 1; transform: translateY(0) scale(1); }
          100% { opacity: 0; transform: translateY(-22px) scale(0.2); }
        }

        @keyframes w0-award-glow {
          0%,100% { color: #ffff00; text-shadow: 0 0 5px #ffff00; }
          33% { color: #ff00ff; text-shadow: 0 0 5px #ff00ff; }
          66% { color: #00ffff; text-shadow: 0 0 5px #00ffff; }
        }
        .w0-award-text { animation: w0-award-glow 1.8s step-end infinite; }

        @keyframes w0-note-dance {
          0%,100% { transform: rotate(-14deg) translateY(0); }
          50% { transform: rotate(14deg) translateY(-4px); }
        }
        .w0-note { animation: w0-note-dance 0.5s ease-in-out infinite; display: inline-block; }

        /* === Phones ===
           The desktop layout is three columns pinned inside one non-scrolling
           screen — 800x600 thinking, on purpose. On a phone the two fixed
           sidebars eat the whole width and the middle column, which is the
           entire point of the page, gets squeezed to nothing. So on narrow
           screens the columns unstack into one scrolling strip, and the
           middle one goes first: hero, ENTER, then the junk drawer. */
        @media (max-width: 760px) {
          .w0-root { overflow-y: auto; overflow-x: hidden; -webkit-overflow-scrolling: touch; }
          .w0-body { flex-direction: column; flex: 0 0 auto !important; overflow: visible !important; }
          .w0-col-left, .w0-col-right, .w0-col-center {
            width: 100% !important; flex: 0 0 auto !important; overflow: visible !important;
          }
          .w0-col-center { order: -1; }
          /* the starfield needs a real height once nothing is stretching it */
          .w0-hero { flex: 0 0 auto !important; height: 320px; }
          /* side by side at 190px wide, these two are unreadable */
          .w0-split { grid-template-columns: 1fr !important; flex: 0 0 auto !important; }
          .w0-split > * { min-height: 260px; }
          /* touch has no hover, so the thumbnail scale-up never un-scales */
          .wt:hover { transform: none; }
        }

        .w0-marquee-band {
          display:inline-block; animation:w0-scroll 30s linear infinite;
          font-family:"Comic Sans MS",cursive; font-size:11px; font-weight:bold;
          letter-spacing:1px; padding-left:100%; color:#ffff00; white-space:nowrap;
        }
      `}</style>

      {/* Browser chrome */}
      <div style={{
        height: 40, background: 'linear-gradient(#ddd,#999)', display: 'flex',
        alignItems: 'center', gap: 5, padding: '0 8px', borderBottom: '3px ridge #666', flexShrink: 0,
      }}>
        {['◀', '▶', '↻', 'HOME'].map((b, i) => (
          <button key={i} className="w0-pixel" style={{
            width: i > 1 ? 36 : 28, height: 26, background: '#c0c0c0',
            border: '2px outset #ddd', color: '#444', fontSize: i > 1 ? 7 : 11,
            cursor: 'pointer', padding: 0, lineHeight: 1,
          }}>{b}</button>
        ))}
        <div style={{
          flex: 1, maxWidth: '55%', height: 24, background: '#fff',
          border: '2px inset #aaa', padding: '0 8px', display: 'flex', alignItems: 'center',
          fontSize: 13, color: '#000',
        }}>
          http://www.{IDENTITY.domain}/index.html
        </div>
        <img className="w0-img" src={img('browser-globe')} alt="" style={{ width: 22, height: 22, marginLeft: 'auto' }} />
        <span style={{ fontSize: 10, color: '#222' }}>Viewable With Any Browser</span>
      </div>

      {/* Ticker */}
      <div style={{ background: '#000033', borderBottom: `1px solid ${BORDER}`, padding: '2px 0', flexShrink: 0 }} className="w0-ticker-wrap">
        <div className="w0-ticker">
          * WELCOME TO {IDENTITY.name.toUpperCase()}&apos;S MULTIVERSE * {ALL_WORLDS.length} WORLDS INSIDE * {IDENTITY.location.toUpperCase()} *
          {lastUpdatedLabel ? ` LAST UPDATED ${lastUpdatedLabel.toUpperCase()} *` : ''}
          {weather ? ` ${IDENTITY.city.toUpperCase()}: ${weather.tempF}F ${weather.label.toUpperCase()} *` : ' LOADING WEATHER... *'}
        </div>
      </div>

      {/* 3-column body */}
      <div className="w0-body" style={{ flex: 1, display: 'flex', overflow: 'hidden', minHeight: 0 }}>

        {/* LEFT */}
        <div className="w0-col-left" style={{ width: 170, flexShrink: 0, overflow: 'hidden', background: '#000033' }}>

          <div style={{
            background: '#000080', padding: '10px 10px 12px', margin: '4px 6px 4px 2px',
            border: `2px groove ${BORDER}`,
            backgroundImage: 'radial-gradient(1px 1px at 30px 20px,rgba(255,255,255,.4),transparent),radial-gradient(1px 1px at 90px 40px,rgba(255,255,255,.3),transparent)',
          }}>
            <div className="w0-pixel" style={{ fontSize: 10, color: YELLOW, lineHeight: 1.6, textShadow: '1px 1px 0px #ff0000' }}>
              TYLER&apos;S WEB ZONE
            </div>
            <div style={{ fontSize: 10, color: '#00ccff', marginTop: 4, fontFamily: 'Comic Sans MS, cursive' }}>on the World Wide Web!!!</div>
          </div>

          <MiniPanel label="NAVIGATION">
            <ul style={{ listStyle: 'none', margin: '-6px -8px' }}>
              {NAV.map(({ icon, label, action, href }) => (
                <li key={label} style={{ borderBottom: `1px solid #111155` }}>
                  {href ? (
                    <a href={href} target={href.startsWith('http') ? '_blank' : undefined} rel="noopener noreferrer"
                      style={{ display: 'flex', alignItems: 'center', gap: 5, padding: '5px 6px', ...linkStyle, textDecoration: 'none', fontSize: 11 }}>
                      <img className="w0-img" src={img(icon)} alt="" style={{ width: 16, height: 16 }} />
                      {label}
                    </a>
                  ) : (
                    <button className="w0-link" style={{ display: 'flex', alignItems: 'center', gap: 5, padding: '5px 6px', width: '100%', textAlign: 'left', fontSize: 11 }}
                      onClick={go}>
                      <img className="w0-img" src={img(icon)} alt="" style={{ width: 16, height: 16 }} />
                      {label}
                    </button>
                  )}
                </li>
              ))}
            </ul>
          </MiniPanel>

          <MiniPanel label="> ABOUT TYLER">
            <div style={{ display: 'flex', gap: 8, marginBottom: 6 }}>
              <img className="w0-img" src={img('profile')} alt="" style={{ width: 52, height: 52, border: `2px groove ${BORDER}`, flexShrink: 0 }} />
              <div style={{ fontSize: 10, lineHeight: 1.65, color: '#CCCCCC' }}>
                {IDENTITY.role}.<br />{IDENTITY.doing}.<br />{IDENTITY.location}.
              </div>
            </div>
            {lastUpdatedLabel && (
              <div style={{ fontSize: 9, color: '#555568', borderTop: `1px solid #111155`, paddingTop: 5 }}>
                Updated {lastUpdatedLabel}
              </div>
            )}
          </MiniPanel>

          <MiniPanel label="> STATUS">
            <div style={{ display: 'flex', alignItems: 'center', gap: 5, marginBottom: 4 }}>
              <span className="w0-led" style={{ width: 11, height: 11, borderRadius: '50%', background: GREEN, display: 'inline-block', flexShrink: 0, boxShadow: '0 0 6px #00ff00' }} />
              <span className="w0-mono" style={{ fontSize: 10, color: GREEN }}>Online</span>
            </div>
            <div className="w0-mono" style={{ fontSize: 9, color: '#00ff77' }}>
              Last updated: <b>{lastUpdatedLabel ?? 'checking…'}</b>
              {ghCommits?.[0]?.message && (
                <><br />&quot;{ghCommits[0].message}&quot;</>
              )}
            </div>
            <div style={{ fontSize: 9, marginTop: 4 }}>
              <a href={IDENTITY.repo} target="_blank" rel="noopener noreferrer" style={{ color: LINK }}>
                view on github &rarr;
              </a>
            </div>
          </MiniPanel>

          <MiniPanel label="> INCOMING CONNECTION" headerStyle={{ background: 'linear-gradient(90deg, #004400 0%, #002200 100%)', borderBottom: '1px solid #006600' }} noPad>
            <div ref={ipRef} style={{ width: '100%', overflow: 'hidden' }} />
          </MiniPanel>

          {/* GeoCities decoration strip */}
          <div style={{ padding: '6px 4px', textAlign: 'center', borderTop: `2px groove ${BORDER}`, background: '#000044' }}>
            <div style={{ fontSize: 18, lineHeight: 1.4, letterSpacing: 4 }}>
              <span className="w0-twinkle">★</span>
              <span className="w0-bounce" style={{ fontSize: 16 }}>✦</span>
              <span className="w0-twinkle-b">✺</span>
              <span className="w0-wiggle-gif" style={{ fontSize: 14 }}>♦</span>
              <span className="w0-twinkle-c">★</span>
            </div>
            <div style={{ fontSize: 18, lineHeight: 1.4, letterSpacing: 4, marginTop: 6 }}>
              <span className="w0-twinkle-c">★</span>
              <span className="w0-wiggle-gif" style={{ fontSize: 14 }}>♦</span>
              <span className="w0-twinkle-b">✺</span>
              <span className="w0-bounce" style={{ fontSize: 16 }}>✦</span>
              <span className="w0-twinkle">★</span>
            </div>
          </div>

        </div>

        {/* CENTER */}
        <div className="w0-col-center" style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden', minHeight: 0 }}>

          <div style={{
            background: 'linear-gradient(90deg, #330077, #110055)',
            color: '#FFFFFF', fontSize: 11, fontWeight: 'bold', padding: '3px 8px',
            margin: '4px 4px 0', border: `2px solid ${BORDER}`, borderBottom: 'none'
          }}>
            {IDENTITY.name}&apos;s Multiverse World!
          </div>

          {/* Hero / starfield */}
          <div id="hero" ref={heroRef} className="w0-hero" style={{
            position: 'relative', flex: '1 1 42%', minHeight: 200,
            background: '#000005', overflow: 'hidden', textAlign: 'center',
            border: `2px solid ${BORDER}`, borderTop: 'none', margin: '0 4px',
          }}>
            <canvas ref={canvasRef} style={{ position: 'absolute', inset: 0, width: '100%', height: '100%' }} />
            <div style={{ position: 'relative', zIndex: 5, padding: '10px 20px 6px' }}>
              <div style={{ fontSize: 13, letterSpacing: 4, color: '#00ff00', textShadow: '0 0 10px #00ff00', fontFamily: 'VT323, monospace', marginBottom: 1 }}>
                WELCOME TO
              </div>
              <div className="w0-title-crt" style={{ marginBottom: 4, fontSize: 'clamp(14px,2.2vw,23px)' }}>
                TYLER EMDUR&apos;S<br />MULTIVERSE
              </div>
              <div style={{ fontFamily: 'VT323, monospace', fontSize: 16, color: '#00ff00', textShadow: '0 0 8px #00ff00', marginBottom: 1 }}>
                {ALL_WORLDS.length} worlds. Infinite possibilities.
              </div>
              <div style={{ fontSize: 10, color: '#aaaacc', marginBottom: 6 }}>
                Choose your destination<span className="w0-cursor">_</span>
              </div>
              <div>
                <span className="w0-twinkle" style={{ fontSize: 18 }}>✦ </span>
                <button className="w0-click-here" onClick={go} style={{ fontSize: 14, padding: '10px 36px', letterSpacing: 2 }}>
                  CLICK TO ENTER
                </button>
                <span className="w0-twinkle-b" style={{ fontSize: 18 }}> ✦</span>
              </div>
            </div>
            <img className="w0-img w0-spin" src={img('globe')} alt="" style={{ position: 'absolute', bottom: 12, left: 20, width: 48, height: 48, zIndex: 4, opacity: 0.75, animationDuration: '14s' }} />
            <img className="w0-img w0-rocket" src={img('rocket')} alt="" style={{ position: 'absolute', top: '36%', right: '5%', width: 68, height: 42, transform: 'rotate(-18deg)', zIndex: 4, opacity: 0.85 }} />
            {/* Floating decorative GIF-like elements */}
            <span className="w0-pixel-float" style={{ position: 'absolute', top: '12%', left: '8%', fontSize: 22, zIndex: 4 }}>
              <span className="w0-twinkle">✺</span>
            </span>
            <span className="w0-pixel-float" style={{ position: 'absolute', top: '20%', right: '18%', fontSize: 18, zIndex: 4, animationDelay: '1s' }}>
              <span className="w0-twinkle-b">★</span>
            </span>
            <span className="w0-pixel-float" style={{ position: 'absolute', bottom: '25%', right: '22%', fontSize: 20, zIndex: 4, animationDelay: '2s' }}>
              <span className="w0-twinkle-c">✦</span>
            </span>
            <span className="w0-pixel-float" style={{ position: 'absolute', bottom: '18%', left: '30%', fontSize: 16, zIndex: 4, animationDelay: '0.5s' }}>
              <span className="w0-twinkle">♦</span>
            </span>
          </div>

          {/* Divider */}
          <div style={{ height: 10, background: 'linear-gradient(90deg,#ff0000,#ff8800,#ffff00,#00ff00,#00ffff,#0066ff,#cc00ff,#ff0000)', flexShrink: 0 }} />

          {/* Welcome + Log */}
          <div className="w0-split" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', border: `2px solid ${BORDER}`, borderTop: 'none', margin: '0 4px', background: '#000033', flex: '1 1 50%', minHeight: 0 }}>
            <div className="w0-welcome w0-scroll" style={{ padding: 0, minHeight: 0, overflowY: 'auto' }}>
              <div className="w0-construct" title="under construction" />
              <div style={{ padding: '8px 10px 10px', position: 'relative', zIndex: 12 }}>
                <div style={{ textAlign: 'center', marginBottom: 6 }}>
                  <span className="w0-twinkle" style={{ fontSize: 16, marginRight: 4 }}>★</span>
                  <span className="w0-flash-ad">LIVE</span>
                  {' '}
                  <span className="w0-rainbow w0-wobble" style={{ fontSize: 12, fontWeight: 'bold', fontFamily: '"Comic Sans MS",cursive' }}>
                    MISSION CONTROL
                  </span>
                  {' '}
                  <span className="w0-twinkle-b" style={{ fontSize: 16, marginLeft: 4 }}>★</span>
                </div>
                <div className="w0-hr-rainbow" />
                <div style={{
                  background: '#001100', border: '2px inset #003300', padding: '8px 9px', margin: '2px 0 7px',
                  position: 'relative', zIndex: 12, fontFamily: '"Courier New",monospace', fontSize: 10,
                  lineHeight: 1.6, color: '#33ff66', textAlign: 'left',
                }}>
                  <div style={{ marginBottom: 1 }}>
                    <span className="w0-led" style={{ width: 7, height: 7, borderRadius: '50%', background: '#33ff66', display: 'inline-block', marginRight: 5, boxShadow: '0 0 4px #33ff66' }} />
                    {/* This said "Building World 14" for as long as World 14
                        has been finished. A mission-control panel reporting a
                        build that ended is the same class of thing as invented
                        telemetry — it just happened to be true once. The
                        replacement counts the worlds that are actually on the
                        disk, out of the same list the strip below is built
                        from, so it cannot drift again. */}
                    STATUS: <b style={{ color: '#fff' }}>All {ALL_WORLDS.length} worlds online</b>
                  </div>
                  <div style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                    {/* The fallback here was the literal string 'Weather
                        System', so an unreachable GitHub produced a confident
                        claim about work that may not have been the latest
                        thing — the same reason `lastUpdated` would rather be
                        null than be today's date. */}
                    LATEST ADDITION: <b style={{ color: '#fff' }}>{ghCommits?.[0]?.message ?? 'awaiting the mission log'}</b>
                  </div>
                  <div style={{ marginBottom: 6 }}>NEXT PLANNED WORLD: <b style={{ color: '#fff' }}>????</b></div>
                  <div style={{ color: '#88ffaa', borderTop: '1px dotted #115522', paddingTop: 5, marginBottom: 3 }}>RECENT TRANSMISSIONS:</div>
                  {ghCommits ? ghCommits.slice(0, 3).map((c, i) => (
                    <div key={i} style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                      <span style={{ color: '#117733' }}>{c.shortDate}</span> &mdash; {c.message}
                    </div>
                  )) : (
                    <div style={{ color: '#117733' }}>connecting to mission log&hellip;</div>
                  )}
                </div>
                <div className="w0-hr-rainbow" />
                <p style={{ fontSize: 11, lineHeight: 1.6, color: '#222', marginBottom: 5, position: 'relative', zIndex: 12 }}>
                  {IDENTITY.locationShort} &bull; <span className="w0-gif-mail" style={{ fontSize: 13 }}>✉</span>{' '}
                  <a href={MAILTO} style={{ color: '#0000cc' }}>{IDENTITY.email}</a><br />
                  github: <a href={IDENTITY.repo} target="_blank" rel="noopener noreferrer" style={{ color: '#0000cc' }}>{IDENTITY.repoSlug}</a>
                </p>
                <div style={{ fontSize: 9, color: '#666', borderTop: `1px dotted ${BORDER}`, paddingTop: 5, textAlign: 'center', position: 'relative', zIndex: 12 }}>
                  {lastUpdatedLabel && <>Site updated <b>{lastUpdatedLabel}</b> &bull; </>}Best viewed at 800&times;600
                </div>
              </div>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', minHeight: 0 }}>
              <PanelHeader label="ABOUT THIS SITE" />
              <div className="w0-scroll w0-mono" style={{
                flex: 1, overflowY: 'auto', padding: '7px 8px',
                fontSize: 10, lineHeight: 1.85, background: '#000022', color: '#9999cc',
              }}>
                <div style={{ color: '#00ccff', fontWeight: 'bold', marginBottom: 6 }}>Welcome to my digital multiverse.</div>
                <div>
                  This website is made up of <span style={{ color: '#ffffff' }}>{ALL_WORLDS.length} different &quot;worlds&quot;</span>,
                  each one being its own mini website with a unique design, purpose, and personality.
                  Every world is a different place to end up in, and a different set of rules once you&apos;re there.<br /><br />
                  Some worlds are serious and functional. Some are experimental. Some are just for fun.<br /><br />
                  The multiverse is still a work in progress, and many of these worlds are actively being
                  built and expanded. Think of it as a living project that grows over time as I create
                  new things and explore new ideas.<br /><br />
                  <span style={{ color: '#00ff77' }}>Built by {IDENTITY.name}</span><br />
                  {IDENTITY.location}.
                </div>
              </div>
            </div>
          </div>

          {/* Worlds strip */}
          <div style={{ border: `2px solid ${BORDER}`, borderTop: 'none', margin: '0 4px 4px', background: '#000022', flex: '0 0 auto' }}>
            <PanelHeader label={`${ALL_WORLDS.length} WORLDS INSIDE`} />
            <div className="w0-scroll" style={{ display: 'flex', alignItems: 'center', overflowX: 'auto', gap: 3, padding: 4, background: '#000' }}>
              {ALL_WORLDS.map((w) => (
                <WorldThumbnail key={w.id} world={w} onClick={() => navigateTo(w.id as WorldId, { type: 'door' })} />
              ))}
              <button onClick={go} style={{
                flexShrink: 0, width: 62, height: 62, background: '#110033', border: '2px solid #440088',
                color: YELLOW, fontFamily: '"Arial Black",Arial,sans-serif', fontSize: 9,
                cursor: 'pointer', lineHeight: 1.3,
              }}>
                &amp; MORE
              </button>
            </div>
          </div>
        </div>

        {/* RIGHT */}
        <div className="w0-col-right" style={{ width: 210, flexShrink: 0, overflow: 'hidden', background: '#000033' }}>

          <MiniPanel label="INDEX">
            <div style={{ margin: '-6px -8px', padding: 4 }}>
              <button className="w0-ibtn" onClick={go} style={{ width: '100%' }}>WORLDS</button>
              <button className="w0-ibtn" onClick={goMachine} style={{ width: '100%' }}>THE MACHINE</button>
              <a href={MAILTO} className="w0-ibtn">CONTACT</a>
              <a href={IDENTITY.repo} target="_blank" rel="noopener noreferrer" className="w0-ibtn">SOURCE CODE</a>
            </div>
          </MiniPanel>

          <MiniPanel label="BOULDER WEATHER">
            <div className="w0-mono" style={{ fontSize: 10, color: '#888899', lineHeight: 1.6 }}>
              {weather ? (
                <>
                  <span style={{ fontSize: 18, color: YELLOW }}>{weather.tempF}&deg;F</span>{' '}
                  <span style={{ fontSize: 9 }}>{weather.label}</span><br />
                  <span style={{ fontSize: 8, color: '#555568' }}>40.01&deg;N 105.27&deg;W &bull; 5,430 ft</span>
                </>
              ) : (
                <span style={{ fontSize: 9, color: '#555568' }}>connecting...</span>
              )}
            </div>
          </MiniPanel>

          <MiniPanel label="> VISITOR COUNT">
            <HitCounter />
          </MiniPanel>

          <MiniPanel label="> WHO'S WATCHING" style={{ border: '2px dashed #006633' }} headerStyle={{ background: 'linear-gradient(90deg, #003322 0%, #001111 100%)', borderBottom: '1px solid #006633' }} noPad>
            <div ref={trafficRef} style={{ width: '100%', overflow: 'hidden' }} />
          </MiniPanel>

        </div>
      </div>

      {/* Footer */}
      <div style={{
        background: '#000022', borderTop: `2px solid ${BORDER}`, padding: '5px 12px',
        display: 'flex', justifyContent: 'space-between', alignItems: 'center',
        fontSize: 10, color: '#777799', flexWrap: 'wrap', gap: 6, flexShrink: 0,
      }}>
        <span>
          <button className="w0-link" onClick={go} style={{ color: YELLOW_DIM, fontWeight: 'bold' }}>{IDENTITY.name.toUpperCase()} MULTIVERSE</button>
          {lastUpdatedLabel && <>{' '}| updated {lastUpdatedLabel}</>}
        </span>
        <span>
          [ <button className="w0-link" onClick={go} style={{ color: '#66aaff' }}>Enter</button> ]
          &nbsp;[{' '}<a href={IDENTITY.repo} target="_blank" rel="noopener noreferrer" style={{ color: '#66aaff' }}>Source</a>{' '}]
          &nbsp;[ <a href={MAILTO} style={{ color: '#66aaff' }}>Contact</a> ]
        </span>
        <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <span style={{
            border: '2px outset #cccccc', background: 'linear-gradient(90deg,#003399,#000066)',
            color: '#ffffff', fontSize: 7, fontFamily: '"Press Start 2P",monospace',
            padding: '2px 5px', letterSpacing: 1, lineHeight: 1.5, display: 'inline-block',
          }}>NETSCAPE<br />NOW!</span>
          <span style={{
            border: '2px outset #999966', background: 'linear-gradient(90deg,#333300,#111100)',
            color: '#ffff00', fontSize: 7, fontFamily: '"Press Start 2P",monospace',
            padding: '2px 5px', letterSpacing: 1, lineHeight: 1.5, display: 'inline-block',
          }}>BEST AT<br />800x600</span>
        </span>
        <span className="w0-mono" style={{ color: '#00ff00' }}>{time}</span>
      </div>
    </div>
  )
}
