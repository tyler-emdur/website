'use client'
import { useEffect, useRef, useState, useCallback } from 'react'
import dynamic from 'next/dynamic'
import HomeButton from './HomeButton'
import { useWorldStore } from '@/lib/world-store'
import { useEnvironment } from '@/lib/environment'
import { HINT_COLOR } from '@/lib/legibility'
import { LiveRadio, stationsOnHeading, countryTag, type RadioStatus } from './garage/live-radio'
import type { RadioStation } from '@/app/api/radio/route'

const GarageScene = dynamic(() => import('./garage/GarageScene'), { ssr: false })
const NightDrive = dynamic(() => import('./garage/NightDrive'), { ssr: false })

// The dial runs the whole compass. There is no band, because there was never
// a band: what the needle picks is a direction out of the garage, and the
// signals sit where their cities really are. See app/api/radio/route.ts for
// why the frequency had to go.
const SWEEP = 360

const CARDINALS: Record<number, string> = {
  0: 'N', 45: 'NE', 90: 'E', 135: 'SE',
  180: 'S', 225: 'SW', 270: 'W', 315: 'NW', 360: 'N',
}

/** Wrap any heading into 0–360 so the needle can be swept past either end. */
const wrap = (b: number) => ((b % 360) + 360) % 360

// ── the bearing dial ─────────────────────────────────────────────────────────
function TuningDial({
  freq, stations, onTune, onGesture,
}: {
  freq: number
  stations: RadioStation[]
  onTune: (f: number) => void
  onGesture: () => void
}) {
  const ref = useRef<HTMLDivElement>(null)
  const dragging = useRef(false)

  const setFromClientX = useCallback((clientX: number) => {
    const el = ref.current
    if (!el) return
    const r = el.getBoundingClientRect()
    const t = Math.max(0, Math.min(1, (clientX - r.left) / r.width))
    onTune(Math.round(SWEEP * t * 10) / 10)
  }, [onTune])

  const pct = (b: number) => (wrap(b) / SWEEP) * 100

  return (
    <div
      ref={ref}
      onPointerDown={e => {
        e.preventDefault(); onGesture(); dragging.current = true
        e.currentTarget.setPointerCapture(e.pointerId); setFromClientX(e.clientX)
      }}
      onPointerMove={e => { if (dragging.current) setFromClientX(e.clientX) }}
      onPointerUp={e => { dragging.current = false; e.currentTarget.releasePointerCapture(e.pointerId) }}
      onWheel={e => { onGesture(); onTune(wrap(freq + (e.deltaY > 0 ? 1 : -1))) }}
      style={{
        position: 'relative', height: 58, cursor: 'ew-resize',
        background: 'linear-gradient(180deg, #0c1a12 0%, #071009 100%)',
        border: '1px solid rgba(120,255,170,0.14)', borderRadius: 4, overflow: 'hidden',
        boxShadow: 'inset 0 0 20px rgba(0,0,0,0.8)', touchAction: 'none', userSelect: 'none',
      }}
    >
      {/* a compass rose, unrolled flat — ticks every 10°, cardinals named */}
      {Array.from({ length: 37 }).map((_, i) => {
        const b = i * 10
        const major = b % 45 === 0
        return (
          <div key={i} style={{
            position: 'absolute', left: `${(i / 36) * 100}%`, top: 4,
            width: 1, height: major ? 12 : 7, background: 'rgba(120,255,170,0.35)',
          }}>
            {major && (
              <div style={{ position: 'absolute', top: 13, left: -10, width: 20, textAlign: 'center',
                fontFamily: '"Space Mono", monospace', fontSize: 6.5, color: 'rgba(120,255,170,0.4)' }}>
                {CARDINALS[b]}
              </div>
            )}
          </div>
        )
      })}
      {/* station call-marks on the dial */}
      {stations.map(s => (
        <div key={s.id} title={`${s.city} · ${Math.round(s.bearing)}° · ${s.distanceMi.toLocaleString()} mi`} style={{
          position: 'absolute', left: `${pct(s.bearing)}%`, bottom: 5, transform: 'translateX(-50%)',
          display: 'flex', flexDirection: 'column', alignItems: 'center', pointerEvents: 'none',
        }}>
          <div style={{
            fontSize: 6, lineHeight: 1, letterSpacing: '0.08em',
            color: 'rgba(255,214,150,0.75)', fontFamily: '"Space Mono", monospace',
          }}>{countryTag(s.country)}</div>
          <div style={{ width: 2, height: 9, background: 'rgba(255,179,71,0.7)', marginTop: 1 }} />
        </div>
      ))}
      {/* the needle */}
      <div style={{
        position: 'absolute', left: `${pct(freq)}%`, top: 0, bottom: 0, width: 2,
        transform: 'translateX(-50%)', background: 'linear-gradient(180deg, #ff5a4a, #b81f10)',
        boxShadow: '0 0 8px rgba(255,80,60,0.9)', pointerEvents: 'none',
      }} />
    </div>
  )
}

const STATUS_LABEL: Record<RadioStatus, string> = {
  off: 'OFF', static: 'STATIC', tuning: 'TUNING…', live: 'ON AIR',
}

export default function World6Garage() {
  const findSecret = useWorldStore(s => s.findSecret)
  const env = useEnvironment()

  const [headlightsOn, setHeadlightsOn] = useState(false)
  const [freq, setFreq] = useState(96.1)
  const [stations, setStations] = useState<RadioStation[]>([])
  const [loadingStations, setLoadingStations] = useState(true)
  const [status, setStatus] = useState<RadioStatus>('static')
  const [liveStation, setLiveStation] = useState<RadioStation | null>(null)
  const [volume, setVolume] = useState(0.75)
  const [muted, setMuted] = useState(false)
  const [showIntro, setShowIntro] = useState(true)
  const [driving, setDriving] = useState(false)
  const [igniting, setIgniting] = useState(false)
  const [showGlobe, setShowGlobe] = useState(false)
  // Which station on the current heading is selected. Reset whenever the
  // heading changes to a different set of transmitters.
  const [pickIdx, setPickIdx] = useState(0)
  const radioRef = useRef<LiveRadio | null>(null)

  // nearest station + how well it's tuned (for the display, independent of buffering)
  // Everything in the antenna's lobe at this heading, loudest first, plus
  // which of them the presets have settled on.
  const heard = stationsOnHeading(freq, stations)
  const pick = heard.list[Math.min(pickIdx, Math.max(0, heard.list.length - 1))] ?? null
  const near = { station: pick, strength: heard.strength }

  const ensureRadio = useCallback(() => {
    if (!radioRef.current) {
      const r = new LiveRadio()
      r.onStatus = (s, st) => { setStatus(s); setLiveStation(st) }
      r.start()
      r.setStations(stations)
      r.setMasterVolume(volume)
      radioRef.current = r
    }
    radioRef.current.resume()
    return radioRef.current
  }, [stations, volume])

  // fetch the live station pool
  useEffect(() => {
    let cancelled = false
    fetch('/api/radio')
      .then(r => r.json())
      .then(d => {
        if (cancelled) return
        const list: RadioStation[] = Array.isArray(d?.stations) ? d.stations : []
        setStations(list)
        setLoadingStations(false)
        radioRef.current?.setStations(list)
        // park the needle on the first station so there's something to catch immediately
        if (list.length) setFreq(list[Math.floor(list.length / 2)].bearing)
      })
      .catch(() => setLoadingStations(false))
    return () => { cancelled = true }
  }, [])

  useEffect(() => () => { radioRef.current?.stop() }, [])
  useEffect(() => { const t = setTimeout(() => setShowIntro(false), 6000); return () => clearTimeout(t) }, [])

  // radio follows the dial, and the preset the dial's heading allows
  useEffect(() => { radioRef.current?.tune(freq, pick) }, [freq, stations, pick])
  // The key is the set of transmitters, not the bearing: nudging the needle a
  // degree inside the Bay Area's lobe should not throw you off the channel you
  // chose, but swinging round to London should.
  const headingKey = heard.list.map(s => s.id).join('|')
  useEffect(() => { setPickIdx(0) }, [headingKey])

  useEffect(() => { radioRef.current?.setMasterVolume(volume) }, [volume])
  useEffect(() => { radioRef.current?.setMuted(muted) }, [muted])

  // A compass has no ends: sweeping past north comes round to north again,
  // where the old band stopped dead at 108.0.
  const tuneTo = useCallback((b: number) => setFreq(wrap(b)), [])

  const seekStation = useCallback((dir: number) => {
    ensureRadio()
    if (!stations.length) return
    // Walk the compass to the next city that has something on the air. The
    // wrap is the point: seek west from Seattle and you come round through
    // north to London rather than hitting the end of a band.
    const sorted = [...stations].sort((a, b) => a.bearing - b.bearing)
    const next = dir > 0
      ? sorted.find(s => s.bearing > freq + 0.5) ?? sorted[0]
      : [...sorted].reverse().find(s => s.bearing < freq - 0.5) ?? sorted[sorted.length - 1]
    setFreq(next.bearing)
    findSecret('garage-tuned-the-world')
  }, [stations, freq, ensureRadio, findSecret])

  const selectFromGlobe = useCallback((s: RadioStation) => {
    ensureRadio()
    setFreq(s.bearing)
    // Land on the station that was clicked, not merely on its heading — five
    // SomaFM channels share one.
    const onHeading = stationsOnHeading(s.bearing, stations).list
    setPickIdx(Math.max(0, onHeading.findIndex(x => x.id === s.id)))
    setShowGlobe(false)
    findSecret('garage-radio-garden')
  }, [ensureRadio, findSecret, stations])

  // keyboard: seek with ← →, volume with ↑ ↓ (parked only), Esc closes the globe
  useEffect(() => {
    if (driving) return
    const onKey = (e: KeyboardEvent) => {
      if (showGlobe) { if (e.key === 'Escape') setShowGlobe(false); return }
      if (e.key === 'ArrowLeft') { e.preventDefault(); seekStation(-1) }
      else if (e.key === 'ArrowRight') { e.preventDefault(); seekStation(1) }
      else if (e.key === 'ArrowUp') { e.preventDefault(); ensureRadio(); setVolume(v => Math.min(1, v + 0.08)) }
      else if (e.key === 'ArrowDown') { e.preventDefault(); ensureRadio(); setVolume(v => Math.max(0, v - 0.08)) }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [driving, showGlobe, seekStation, ensureRadio])

  const turnKey = useCallback(() => {
    if (driving || igniting) return
    const radio = ensureRadio()
    setIgniting(true)
    radio.engineStart()
    setHeadlightsOn(true)
    setTimeout(() => {
      setIgniting(false)
      setDriving(true)
      findSecret('garage-took-the-drive')
    }, 1600)
  }, [driving, igniting, ensureRadio, findSecret])

  const stationObj = liveStation ?? (near.station && near.strength > 0.2 ? near.station : null)
  const stationName = stationObj?.name ?? null
  const stationCountry = stationObj?.country
  const stationCity = stationObj?.city ?? null
  const stationGenre = stationObj?.tags ?? null

  return (
    <div style={{ position: 'fixed', inset: 0, width: '100vw', height: '100vh', background: '#050608', overflow: 'hidden' }}>
      <style>{`
        @keyframes garage-fade { from { opacity: 0 } to { opacity: 1 } }
        @keyframes vfd-flicker { 0%,97%,100%{opacity:1} 98%{opacity:0.85} }
      `}</style>

      {/* the windshield — 3D garage, driver's seat POV. Also hosts the radio globe
          (swapped in via globeMode) so the world only ever holds one live WebGL
          context, instead of opening a second canvas on top of it. */}
      <GarageScene
        headlightsOn={headlightsOn}
        engineOn={driving}
        globeMode={showGlobe}
        stations={stations}
        activeStationId={stationObj?.id ?? null}
        onSelectStation={selectFromGlobe}
      />

      {/* windshield frame: A-pillars + roofline (decorative, let drags reach canvas) */}
      <div style={{ position: 'fixed', inset: 0, pointerEvents: 'none', zIndex: 20 }}>
        <div style={{ position: 'absolute', top: 0, left: 0, width: '9%', height: '62%',
          background: 'linear-gradient(115deg, rgba(4,5,7,0.96) 40%, transparent)' }} />
        <div style={{ position: 'absolute', top: 0, right: 0, width: '9%', height: '62%',
          background: 'linear-gradient(245deg, rgba(4,5,7,0.96) 40%, transparent)' }} />
        <div style={{ position: 'absolute', top: 0, left: 0, right: 0, height: '7%',
          background: 'linear-gradient(180deg, rgba(4,5,7,0.98), transparent)' }} />
        {/* rear-view mirror */}
        <div style={{
          position: 'absolute', top: '4%', left: '50%', transform: 'translateX(-50%)',
          width: 132, height: 34, borderRadius: 17,
          background: 'linear-gradient(180deg, #0b0d11, #05070a)',
          border: '2px solid #16181d', boxShadow: '0 6px 18px rgba(0,0,0,0.7)',
          display: 'flex', alignItems: 'center', justifyContent: 'center', overflow: 'hidden',
        }}>
          <div style={{ width: '92%', height: '68%', borderRadius: 12,
            background: 'radial-gradient(ellipse at 70% 40%, rgba(255,180,120,0.16), rgba(6,7,10,0.9) 70%)' }} />
          <div style={{ position: 'absolute', right: 12, width: 4, height: 4, borderRadius: '50%',
            background: '#ff3b30', boxShadow: '0 0 6px #ff3b30' }} />
        </div>
      </div>

      {/* title / intro */}
      {!showGlobe && (
        <div style={{ position: 'fixed', top: 20, left: 24, zIndex: 30,
          fontFamily: '"Space Mono", monospace', color: 'rgba(255,223,140,0.85)', animation: 'garage-fade 0.8s ease' }}>
          <div style={{ fontSize: 13, letterSpacing: '0.25em', textTransform: 'uppercase' }}>Midnight Garage</div>
          {/* The name is the place's name, the way a diner called Midnight is
              still called that at noon. The clock, though, tells the truth —
              it is the same Boulder hour the surface and the hub are showing. */}
          <div style={{ fontSize: 9, color: 'rgba(255,255,255,0.35)', marginTop: 4 }}>
            {env.clock} {env.meridiem} · engine off
          </div>
          {showIntro && (
            <div style={{ fontSize: 10, color: HINT_COLOR, marginTop: 8, maxWidth: 250, lineHeight: 1.7 }}>
              drag the windshield to look around · the dial is a compass — sweep it to hear what is on the air in that direction · turn the key to drive
            </div>
          )}
        </div>
      )}

      <HomeButton />

      {/* ── THE DASHBOARD ────────────────────────────────────────────────── */}
      {!driving && !showGlobe && (
        <div style={{
          position: 'fixed', left: 0, right: 0, bottom: 0, zIndex: 40,
          height: 'clamp(200px, 34vh, 250px)',
          background: 'linear-gradient(180deg, rgba(10,10,12,0) 0%, rgba(12,11,10,0.82) 16%, #0c0b0a 46%, #060505 100%)',
          display: 'flex', alignItems: 'flex-end', justifyContent: 'center',
          gap: 'clamp(10px, 2.4vw, 34px)', padding: '0 clamp(12px,3vw,40px) clamp(14px,3vh,26px)',
          fontFamily: '"Space Mono", monospace',
        }}>
          {/* left: steering wheel + clock */}
          <div style={{ display: 'flex', alignItems: 'flex-end', gap: 14, flexShrink: 0 }}>
            {/* wheel */}
            <div style={{ position: 'relative', width: 128, height: 78, overflow: 'hidden' }}>
              <div style={{ position: 'absolute', top: 8, left: '50%', transform: 'translateX(-50%)',
                width: 150, height: 150, borderRadius: '50%',
                border: '13px solid #17181c', boxShadow: 'inset 0 0 24px rgba(0,0,0,0.9), 0 -2px 10px rgba(0,0,0,0.6)' }} />
              <div style={{ position: 'absolute', top: 66, left: '50%', transform: 'translateX(-50%)',
                width: 46, height: 30, borderRadius: 8, background: '#17181c',
                display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <span style={{ fontSize: 8, color: 'rgba(255,223,140,0.5)', letterSpacing: '0.1em' }}>EMDUR</span>
              </div>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4, paddingBottom: 6 }}>
              <div style={{ fontFamily: '"Space Mono", monospace', fontSize: 15, color: 'rgba(120,255,170,0.85)',
                textShadow: '0 0 8px rgba(120,255,170,0.4)' }}>{env.clock}</div>
              <div style={{ fontSize: 6, letterSpacing: '0.2em', color: 'rgba(255,255,255,0.3)' }}>{env.meridiem} · CLOCK</div>
            </div>
          </div>

          {/* center: the radio head unit */}
          <div style={{
            flex: '1 1 340px', maxWidth: 440, minWidth: 260,
            background: 'linear-gradient(180deg, #1a1712, #0e0c09)',
            border: '1px solid rgba(255,179,71,0.18)', borderRadius: 8,
            padding: '12px 14px 14px', boxShadow: '0 10px 30px rgba(0,0,0,0.7), inset 0 1px 0 rgba(255,220,150,0.06)',
          }}>
            {/* VFD readout */}
            <div style={{
              display: 'flex', justifyContent: 'space-between', alignItems: 'center',
              background: '#050805', border: '1px solid rgba(120,255,170,0.12)', borderRadius: 4,
              padding: '7px 10px', marginBottom: 10, animation: 'vfd-flicker 5s infinite',
            }}>
              <div>
                <div style={{ display: 'flex', alignItems: 'baseline', gap: 8 }}>
                  <span style={{ fontSize: 22, color: '#7dffb0', textShadow: '0 0 10px rgba(120,255,170,0.5)', letterSpacing: '0.02em' }}>
                    {String(Math.round(freq)).padStart(3, '0')}°
                  </span>
                  <span style={{ fontSize: 9, color: 'rgba(120,255,170,0.5)' }}>
                    {CARDINALS[Math.round(freq / 45) * 45 % 360] ?? 'BRG'}
                  </span>
                  <span style={{
                    fontSize: 8, letterSpacing: '0.14em', padding: '1px 6px', borderRadius: 2,
                    color: status === 'live' ? '#0a0a0a' : 'rgba(255,179,71,0.85)',
                    background: status === 'live' ? '#7dffb0' : 'rgba(255,179,71,0.12)',
                  }}>{muted ? 'MUTED' : STATUS_LABEL[status]}</span>
                </div>
                <div style={{ fontSize: 9, color: 'rgba(255,236,205,0.7)', marginTop: 3, minHeight: 12,
                  whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', maxWidth: 260 }}>
                  {loadingStations ? 'acquiring stations…'
                    : stationName
                      ? [countryTag(stationCountry), stationName, stationCity,
                         stationObj ? `${stationObj.distanceMi.toLocaleString()} mi out` : null,
                         stationGenre].filter(Boolean).join(' · ')
                      : '— nothing on this heading —'}
                </div>
              </div>
              {/* signal strength */}
              <div style={{ display: 'flex', gap: 2, alignItems: 'flex-end', height: 20 }}>
                {Array.from({ length: 5 }).map((_, i) => (
                  <div key={i} style={{
                    width: 3, height: 4 + i * 4,
                    background: near.strength * 5 > i ? '#7dffb0' : 'rgba(255,255,255,0.12)',
                    boxShadow: near.strength * 5 > i ? '0 0 4px rgba(120,255,170,0.6)' : 'none',
                  }} />
                ))}
              </div>
            </div>

            {/* the dial */}
            <TuningDial freq={freq} stations={stations} onTune={tuneTo} onGesture={ensureRadio} />

            {/* Presets — what else is transmitting from this direction. A car
                head unit has exactly this row, and here it is doing the job
                the hardware implies: the dial steers, the buttons choose. It
                only appears when the heading actually holds more than one. */}
            {heard.list.length > 1 && (
              <div style={{ display: 'flex', alignItems: 'center', gap: 5, marginTop: 8, flexWrap: 'wrap' }}>
                <span style={{ fontSize: 7, letterSpacing: '0.18em', color: 'rgba(255,179,71,0.5)', marginRight: 2 }}>
                  {heard.list.length} ON THIS HEADING
                </span>
                {heard.list.map((s, i) => (
                  <button
                    key={s.id}
                    onClick={() => { ensureRadio(); setPickIdx(i); findSecret('garage-tuned-the-world') }}
                    title={`${s.name} · ${s.city}`}
                    style={{
                      width: 20, height: 18, cursor: 'pointer',
                      fontFamily: '"Space Mono", monospace', fontSize: 9,
                      background: i === pickIdx ? 'rgba(255,179,71,0.85)' : 'rgba(255,255,255,0.05)',
                      color: i === pickIdx ? '#120d06' : 'rgba(255,236,205,0.6)',
                      border: '1px solid rgba(255,179,71,0.3)', borderRadius: 2,
                    }}
                  >{i + 1}</button>
                ))}
              </div>
            )}

            {/* controls row */}
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 10 }}>
              <button onClick={() => seekStation(-1)} style={radioBtn}>◀ SEEK</button>
              <button onClick={() => seekStation(1)} style={radioBtn}>SEEK ▶</button>
              <button onClick={() => { ensureRadio(); setMuted(m => !m) }} style={{ ...radioBtn, color: muted ? '#ff5a4a' : radioBtn.color }}>
                {muted ? 'MUTED' : 'MUTE'}
              </button>
              <button
                onClick={() => { ensureRadio(); setShowGlobe(true) }}
                disabled={!stations.length}
                style={{ ...radioBtn, opacity: stations.length ? 1 : 0.35 }}
                title="tune by place instead of frequency"
              >◉ WORLD</button>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6, flex: 1 }}>
                <span style={{ fontSize: 7, color: 'rgba(255,255,255,0.3)' }}>VOL</span>
                <input type="range" min={0} max={1} step={0.01} value={volume}
                  onChange={e => { ensureRadio(); setVolume(parseFloat(e.target.value)) }}
                  style={{ flex: 1, accentColor: '#ffb347', minWidth: 40 }} />
              </div>
            </div>

          </div>

          {/* right: ignition + headlights */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8, flexShrink: 0, paddingBottom: 4 }}>
            <button onClick={turnKey} disabled={igniting} style={{
              ...dashCtl, borderColor: 'rgba(255,223,140,0.4)',
              color: 'rgba(255,223,140,0.9)', cursor: igniting ? 'wait' : 'pointer',
            }}>
              <span style={{ display: 'inline-block', marginRight: 6, transition: 'transform 0.5s',
                transform: igniting ? 'rotate(90deg)' : 'none' }}>⚿</span>
              {igniting ? 'STARTING…' : 'TURN KEY · DRIVE'}
            </button>
            <button onClick={() => { setHeadlightsOn(v => !v) }} style={{
              ...dashCtl, color: headlightsOn ? '#fff2d0' : 'rgba(255,255,255,0.5)',
              borderColor: headlightsOn ? 'rgba(255,240,190,0.5)' : 'rgba(255,255,255,0.15)' }}>
              ☀ HEADLIGHTS {headlightsOn ? 'ON' : 'OFF'}
            </button>
          </div>
        </div>
      )}

      {/* the radio garden — tune by place instead of frequency. The globe itself
          renders in GarageScene's canvas underneath; this layer is just the
          label + close control, with a vignette that leaves the globe visible. */}
      {showGlobe && (
        <div style={{
          position: 'fixed', inset: 0, zIndex: 60, pointerEvents: 'none',
          background: 'radial-gradient(ellipse 70% 60% at 50% 50%, transparent 35%, rgba(2,3,3,0.75) 100%)',
          fontFamily: '"Space Mono", monospace',
        }}>
          <div style={{ position: 'absolute', top: 22, left: 0, right: 0, textAlign: 'center' }}>
            <div style={{ fontSize: 11, letterSpacing: '0.25em', color: 'rgba(120,255,170,0.6)' }}>THE WORLD, INSTEAD OF THE DIAL</div>
            <div style={{ fontSize: 9, color: 'rgba(255,255,255,0.3)', marginTop: 6 }}>drag to spin · click a light to tune there</div>
          </div>
          <button
            onClick={() => setShowGlobe(false)}
            style={{
              position: 'absolute', top: 20, right: 22, pointerEvents: 'auto',
              background: 'none', border: '1px solid rgba(255,255,255,0.2)', borderRadius: 4,
              color: 'rgba(255,255,255,0.5)', fontFamily: 'inherit', fontSize: 9, letterSpacing: '0.15em',
              padding: '7px 12px', cursor: 'pointer',
            }}
          >✕ CLOSE</button>
        </div>
      )}

      {/* the drive */}
      {driving && (
        <NightDrive
          freq={freq}
          station={liveStation ?? (near.strength > 0.3 ? near.station : null)}
          status={status}
          onSeek={seekStation}
          onExit={() => setDriving(false)}
          onLongDrive={() => findSecret('garage-every-mile-marker')}
        />
      )}
    </div>
  )
}

const radioBtn: React.CSSProperties = {
  fontFamily: '"Space Mono", monospace', fontSize: 8, letterSpacing: '0.1em', padding: '5px 8px',
  background: 'rgba(255,179,71,0.06)', border: '1px solid rgba(255,179,71,0.25)', borderRadius: 3,
  color: 'rgba(255,179,71,0.85)', cursor: 'pointer', whiteSpace: 'nowrap',
}
const dashCtl: React.CSSProperties = {
  fontFamily: '"Space Mono", monospace', fontSize: 9, letterSpacing: '0.1em', padding: '9px 12px',
  background: 'rgba(20,18,14,0.9)', border: '1px solid rgba(255,255,255,0.15)', borderRadius: 4,
  color: 'rgba(255,255,255,0.7)', cursor: 'pointer', textAlign: 'left', whiteSpace: 'nowrap',
}

