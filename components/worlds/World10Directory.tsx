'use client'
import { useState, useEffect, useCallback, useMemo, useRef } from 'react'
import HomeButton from './HomeButton'
import { CATALOGUE } from './catalogue-data'
import { generateSigil } from '@/lib/sigil'

// ── The Directory ────────────────────────────────────────────────────────────
// A catalogue, not a portfolio. Twelve real repositories, most of them stalled
// mid-build, presented one at a time — the mechanic borrowed from a gallery
// site whose whole trick is that geography-of-attention IS the interface: one
// object in focus, its neighbors peeking, everything else gone. The honest
// read on each project is included. Nothing here has been cleaned up.

// Two typefaces, both this world's own. The typewriter is what the cards were
// filled in with; IM Fell is what the catalogue was printed with, and it was
// loaded in the root layout for months with no world using it.
const FONT = '"JetBrains Mono", monospace'
const SERIF = '"IM Fell English", Georgia, serif'
const N = CATALOGUE.length

// ── The room ────────────────────────────────────────────────────────────────
// This world used to be a sigil and a column of centred text on #050505 —
// which is the exact shape CLAUDE.md names as the tell: one well-drawn object
// in a black void. The writing was the best on the site and it was being read
// off nothing.
//
// So: a desk at night, one lamp, and the catalogue open on it. Everything
// below anchors off the desk horizon and the lamp's origin rather than a
// viewport percentage, which is the part of worlds 7 and 9 worth copying —
// move the lamp and the whole room moves with it, correctly.
const LAMP = { x: 34, y: -6 }   // % across, % down — up and to the left, off-frame
const HORIZON = 62              // % down the viewport where the desk starts

function Room() {
  return (
    <div style={{ position: 'fixed', inset: 0, zIndex: 0, pointerEvents: 'none' }}>
      {/* back wall, falling off to nothing at the edges */}
      <div style={{
        position: 'absolute', inset: 0,
        background: `radial-gradient(120% 90% at ${LAMP.x}% ${LAMP.y}%, #221d16 0%, #14110d 34%, #0a0908 62%, #050505 100%)`,
      }} />

      {/* the desk — a warmer plane, lit hardest where the lamp faces it */}
      <div style={{
        position: 'absolute', left: 0, right: 0, top: `${HORIZON}%`, bottom: 0,
        background: `radial-gradient(90% 150% at ${LAMP.x}% -40%, #4a3f30 0%, #2c251c 38%, #15120e 72%, #080706 100%)`,
        // the plane turns into the wall rather than butting against it
        maskImage: 'linear-gradient(180deg, transparent 0%, #000 7%)',
        WebkitMaskImage: 'linear-gradient(180deg, transparent 0%, #000 7%)',
      }} />
      {/* the front edge, which only exists where the lamp reaches it */}
      <div style={{
        position: 'absolute', left: 0, right: 0, top: `${HORIZON}%`, height: 1,
        background: `radial-gradient(60% 100% at ${LAMP.x}% 50%, rgba(255,214,160,0.22), transparent 70%)`,
      }} />

      {/* the pool of light itself, sitting over both */}
      <div style={{
        position: 'absolute', inset: 0, mixBlendMode: 'screen',
        background: `radial-gradient(44% 46% at ${LAMP.x}% 18%, rgba(255,196,124,0.10), transparent 70%)`,
      }} />

      {/* vignette — the rest of the room, which has no lamp in it */}
      <div style={{
        position: 'absolute', inset: 0,
        background: 'radial-gradient(120% 100% at 50% 45%, transparent 38%, rgba(0,0,0,0.6) 100%)',
      }} />
    </div>
  )
}

function Sigil({ seed, dim = false, ink = false }: { seed: string; dim?: boolean; ink?: boolean }) {
  const spec = useMemo(() => generateSigil(seed), [seed])
  // `ink` is the seal as it sits printed on the card; the others are the mark
  // as it reads off the paper, in the drawer or on the desk.
  const stroke = ink ? 'rgba(43,34,25,0.85)' : dim ? 'rgba(255,255,255,0.28)' : 'rgba(255,255,255,0.82)'
  return (
    <svg viewBox="0 0 100 100" width="100%" height="100%" style={{ overflow: 'visible' }}>
      {spec.ring && (
        <circle cx={50} cy={50} r={spec.ring.r} fill="none" stroke={stroke} strokeWidth={0.5} opacity={0.5} />
      )}
      {spec.ticks.map((t, i) => (
        <line key={i} x1={t.x1} y1={t.y1} x2={t.x2} y2={t.y2} stroke={stroke} strokeWidth={1} strokeLinecap="round" />
      ))}
      <polygon points={spec.poly} fill="none" stroke={stroke} strokeWidth={1.2} strokeLinejoin="round" />
      <circle cx={50} cy={50} r={spec.dotR} fill={stroke} />
    </svg>
  )
}

export default function World10Directory() {
  const [index, setIndex] = useState(0)
  const [mode, setMode] = useState<'film' | 'grid'>('film')
  const [aboutOpen, setAboutOpen] = useState(false)
  const wheelLock = useRef(false)

  const go = useCallback((delta: number) => {
    setIndex(i => Math.max(0, Math.min(N - 1, i + delta)))
  }, [])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (mode !== 'film') {
        if (e.key === 'g' || e.key === 'Escape') setMode('film')
        return
      }
      if (e.key === 'ArrowRight') go(1)
      else if (e.key === 'ArrowLeft') go(-1)
      else if (e.key === 'g') setMode('grid')
      else if (e.key === 'Escape') setAboutOpen(false)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [mode, go])

  useEffect(() => {
    const onWheel = (e: WheelEvent) => {
      if (mode !== 'film') return
      const delta = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY
      if (Math.abs(delta) < 12 || wheelLock.current) return
      wheelLock.current = true
      go(delta > 0 ? 1 : -1)
      setTimeout(() => { wheelLock.current = false }, 380)
    }
    window.addEventListener('wheel', onWheel, { passive: true })
    return () => window.removeEventListener('wheel', onWheel)
  }, [mode, go])

  const entry = CATALOGUE[index]

  return (
    <div style={{
      position: 'fixed', inset: 0, background: '#050505', color: '#fff',
      fontFamily: FONT, overflow: 'hidden', userSelect: 'none',
    }}>
      <Room />

      {/* Top-left mark */}
      <div style={{
        position: 'fixed', top: 24, left: 24, zIndex: 20,
        fontSize: 10, letterSpacing: '0.24em', textTransform: 'uppercase',
        color: 'rgba(246,224,190,0.55)',
      }}>
        the directory
      </div>

      {/* About toggle */}
      <button
        onClick={() => setAboutOpen(v => !v)}
        style={{
          position: 'fixed', top: 20, right: 24, zIndex: 21,
          width: 28, height: 28,
          border: '1px solid rgba(246,224,190,0.28)', background: 'rgba(20,16,12,0.6)',
          color: 'rgba(246,224,190,0.72)', fontFamily: FONT, fontSize: 12, cursor: 'pointer',
        }}
        aria-label="about"
      >
        {aboutOpen ? '×' : '?'}
      </button>

      {aboutOpen && (
        <div style={{
          position: 'fixed', top: 62, right: 24, zIndex: 21, width: 300,
          background: `linear-gradient(150deg, ${STOCK_LIT}, ${STOCK_SHADE})`,
          boxShadow: '0 16px 34px rgba(0,0,0,0.6)', transform: 'rotate(0.6deg)',
          padding: '18px 20px', fontFamily: SERIF, fontSize: 14.5, lineHeight: 1.62, color: INK,
        }}>
          Twelve repositories. Most of them stalled mid-build, a couple finished
          and unread, one with no backup at all. The read on each one was
          written before any of it was public — nothing here has been cleaned
          up for display.
          <div style={{ marginTop: 10, fontFamily: FONT, fontSize: 10, letterSpacing: '0.18em', color: INK_SOFT }}>— T.E.</div>
        </div>
      )}

      {/* The drawer label. The sheet carries its own number, so this says what
          the drawer is instead of repeating it. */}
      <div style={{
        position: 'fixed', top: 52, left: 24, zIndex: 20,
        fontSize: 10, color: 'rgba(246,224,190,0.34)', letterSpacing: '0.2em', textTransform: 'uppercase',
      }}>
        {N} sheets · none shipped
      </div>

      {/* View toggle */}
      <button
        onClick={() => setMode(m => (m === 'film' ? 'grid' : 'film'))}
        style={{
          position: 'fixed', bottom: 24, right: 24, zIndex: 20,
          border: '1px solid rgba(246,224,190,0.28)',
          background: 'rgba(20,16,12,0.6)', color: 'rgba(246,224,190,0.72)',
          fontFamily: FONT, fontSize: 10, letterSpacing: '0.15em',
          padding: '8px 14px', cursor: 'pointer', textTransform: 'uppercase',
        }}
      >
        {mode === 'film' ? 'open the drawer' : 'one sheet'}
      </button>

      {mode === 'film' ? (
        <Filmstrip index={index} setIndex={setIndex} go={go} entry={entry} />
      ) : (
        <Grid onPick={(i) => { setIndex(i); setMode('film') }} />
      )}

      <HomeButton />
    </div>
  )
}

function Filmstrip({
  index, setIndex, go, entry,
}: {
  index: number
  setIndex: (i: number) => void
  go: (delta: number) => void
  entry: typeof CATALOGUE[number]
}) {
  return (
    <div style={{
      position: 'fixed', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center',
    }}>
      {/* left arrow */}
      <NavArrow dir="left" disabled={index === 0} onClick={() => go(-1)} />

      {/* The sheet the lamp is on, with the rest of the drawer either side of
          it. Neighbours used to be dim sigils floating in the dark; they are
          the edges of the next cards now, which is both what they physically
          are and a better reason for them to be narrow. */}
      <div style={{
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        gap: 0, height: 'min(64vh, 524px)', maxWidth: '100vw', overflow: 'hidden',
        zIndex: 5,
      }}>
        {CATALOGUE.map((item, i) => {
          const dist = Math.abs(i - index)
          if (dist > 3) return null
          const focused = dist === 0
          const width = focused
            ? 'min(540px, 60vw)'
            : dist === 1
              ? 'min(26px, 3.4vw)'
              : dist === 2
                ? 'min(15px, 2vw)'
                : 'min(9px, 1.2vw)'
          return (
            <div
              key={item.id}
              onClick={() => !focused && setIndex(i)}
              style={{
                width, flexShrink: 0,
                // Cards behind the open one sit slightly lower in the drawer.
                height: focused ? '100%' : `${94 - dist * 4}%`,
                transition: 'width 0.45s cubic-bezier(0.4,0,0.2,1), height 0.45s cubic-bezier(0.4,0,0.2,1)',
                cursor: focused ? 'default' : 'pointer',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                padding: focused ? '0 10px' : 0,
              }}
            >
              {focused ? (
                <FocusedCard entry={item} index={i} />
              ) : (
                // A card seen edge-on: the lit top edge, the stock, and the
                // shadow it throws on the one behind it.
                <div style={{
                  width: '100%', height: '100%',
                  background: `linear-gradient(90deg, rgba(0,0,0,0.55), ${STOCK_SHADE} 42%, #5d5346 100%)`,
                  boxShadow: 'inset 0 1px 0 rgba(255,236,206,0.14), 2px 0 5px rgba(0,0,0,0.45)',
                  opacity: 0.92 - dist * 0.2,
                }} />
              )}
            </div>
          )
        })}
      </div>

      <NavArrow dir="right" disabled={index === N - 1} onClick={() => go(1)} />
    </div>
  )
}

function NavArrow({ dir, disabled, onClick }: { dir: 'left' | 'right'; disabled: boolean; onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      style={{
        flexShrink: 0, width: 48, height: 48,
        border: '1px solid rgba(246,224,190,0.16)', background: 'transparent',
        color: disabled ? 'rgba(246,224,190,0.12)' : 'rgba(246,224,190,0.5)',
        fontSize: 18, cursor: disabled ? 'default' : 'pointer', zIndex: 15,
        transition: 'color 0.2s, border-color 0.2s',
      }}
      aria-label={dir}
    >
      {dir === 'left' ? '←' : '→'}
    </button>
  )
}

// Buff card stock under a tungsten lamp. Ink is brown-black, not black —
// nothing in a warm-lit room is neutral, and a pure #000 on paper is the
// giveaway that the paper is a div.
const STOCK_LIT = '#c4b49a'
const STOCK_SHADE = '#8d7f6a'
const INK = '#2b2219'
const INK_SOFT = 'rgba(43,34,25,0.68)'
const RULE = 'rgba(43,34,25,0.22)'

function FocusedCard({ entry, index }: { entry: typeof CATALOGUE[number]; index: number }) {
  return (
    <div style={{
      width: '100%', height: '100%', position: 'relative',
      // The lamp is up and to the left, so the sheet is brightest at its own
      // top-left corner and falls away across itself.
      background: `linear-gradient(148deg, ${STOCK_LIT} 0%, ${STOCK_SHADE} 72%, #6f6354 100%)`,
      boxShadow: '0 26px 48px rgba(0,0,0,0.62), 0 2px 0 rgba(255,236,206,0.10) inset, 0 1px 3px rgba(0,0,0,0.5)',
      display: 'flex', flexDirection: 'column',
      padding: '26px 30px 38px', color: INK, textAlign: 'left',
      fontFamily: FONT,
    }}>
      {/* paper tooth — a grain, not a texture file */}
      <div style={{
        position: 'absolute', inset: 0, pointerEvents: 'none', opacity: 0.32,
        backgroundImage:
          'repeating-linear-gradient(0deg, rgba(43,34,25,0.05) 0 1px, transparent 1px 3px),' +
          'repeating-linear-gradient(90deg, rgba(43,34,25,0.04) 0 1px, transparent 1px 4px)',
      }} />

      {/* header: accession number left, seal right */}
      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 16 }}>
        <div>
          <div style={{ fontSize: 9, letterSpacing: '0.26em', textTransform: 'uppercase', color: INK_SOFT }}>
            TE-10 · sheet {String(index + 1).padStart(2, '0')} of {N}
          </div>
          <div style={{ fontSize: 15, letterSpacing: '0.02em', marginTop: 7, fontWeight: 500 }}>
            {entry.repos.join('   ')}
          </div>
        </div>
        <div style={{ width: 54, height: 54, flexShrink: 0, opacity: 0.7 }}>
          <Sigil seed={entry.id} ink />
        </div>
      </div>

      <div style={{ height: 1, background: RULE, margin: '16px 0 0' }} />

      {/* the stamp. struck by hand, so it is never quite square to the sheet */}
      <div style={{ marginTop: 18, marginBottom: 4 }}>
        <span style={{
          display: 'inline-block',
          transform: 'rotate(-2.4deg)',
          border: '2px solid rgba(150,52,40,0.5)',
          boxShadow: 'inset 0 0 0 1px rgba(150,52,40,0.22)',
          color: 'rgba(150,52,40,0.72)',
          fontSize: 10, letterSpacing: '0.2em', textTransform: 'uppercase',
          padding: '5px 11px', fontWeight: 500,
        }}>
          {entry.status}
        </span>
      </div>

      <p style={{ fontFamily: SERIF, fontSize: 16, lineHeight: 1.62, marginTop: 16, color: INK }}>
        {entry.summary}
      </p>

      {/* the honest read, written on later and in a different hand */}
      <div style={{ marginTop: 'auto', paddingTop: 20 }}>
        <div style={{ height: 1, background: RULE, marginBottom: 14 }} />
        <div style={{ fontSize: 9, letterSpacing: '0.24em', textTransform: 'uppercase', color: 'rgba(150,52,40,0.62)', marginBottom: 9 }}>
          the rip
        </div>
        <p style={{ fontFamily: SERIF, fontStyle: 'italic', fontSize: 14.5, lineHeight: 1.6, color: INK_SOFT }}>
          {entry.rip}
        </p>
      </div>

      {/* the rod hole every card in a drawer has, so the drawer can be lifted
          without the cards coming out of order */}
      <div style={{
        position: 'absolute', bottom: 13, left: '50%', transform: 'translateX(-50%)',
        width: 13, height: 13, borderRadius: '50%',
        background: 'radial-gradient(circle at 36% 30%, #120f0b, #241d15)',
        boxShadow: 'inset 0 1px 2px rgba(0,0,0,0.8), 0 1px 0 rgba(255,236,206,0.18)',
      }} />
    </div>
  )
}

function Grid({ onPick }: { onPick: (i: number) => void }) {
  return (
    // Two things were wrong here. `paddingTop`/`paddingBottom` were dead —
    // the `padding` shorthand below them overrode both — and, more visibly,
    // a grid container with a fixed height defaults to `align-content:
    // stretch`, so the two rows of twelve stretched to fill 800px while the
    // cells kept `aspect-ratio: 1`. The result was a row of eight, a hundred
    // and fifty pixels of nothing, and a row of four adrift at the bottom
    // left, which read as a broken page rather than a shelf.
    //
    // `align-content: start` packs the rows. The width cap turns twelve
    // objects into a deliberate 4×3 block instead of however many columns
    // happen to fit the monitor — a catalogue is a shape, not a wrap.
    <div style={{
      position: 'fixed', inset: 0, overflowY: 'auto', zIndex: 5,
      padding: '90px 24px 60px',
    }}>
      <div style={{
        display: 'grid', alignContent: 'start',
        gridTemplateColumns: 'repeat(auto-fill, minmax(170px, 1fr))',
        gap: 6, maxWidth: 760, margin: '0 auto', position: 'relative',
      }}>
        {/* One lamp over twelve cards: the far corner of the drawer gets less
            of it than the near one. A gradient over the block does this in one
            element; dimming each card by its index would be the same picture
            built out of twelve lies about where the light is. */}
        <div style={{
          position: 'absolute', inset: -6, zIndex: 2, pointerEvents: 'none',
          background: `radial-gradient(120% 120% at ${LAMP.x}% -20%, transparent 18%, rgba(8,6,5,0.34) 72%, rgba(8,6,5,0.6) 100%)`,
        }} />
        {CATALOGUE.map((item, i) => (
          <button
            key={item.id}
            onClick={() => onPick(i)}
            style={{
              // The drawer from above: twelve sheets, lamp still up and to the
              // left, so each one is lit the same way the open one is.
              aspectRatio: '1', cursor: 'pointer',
              background: `linear-gradient(148deg, ${STOCK_LIT} 0%, ${STOCK_SHADE} 76%, #6f6354 100%)`,
              boxShadow: '0 6px 14px rgba(0,0,0,0.5), 0 1px 0 rgba(255,236,206,0.1) inset',
              border: 'none',
              display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
              gap: 10, padding: 14, color: INK, position: 'relative',
            }}
          >
            <div style={{ width: '42%', aspectRatio: '1', opacity: 0.72 }}>
              <Sigil seed={item.id} ink />
            </div>
            <div style={{
              fontSize: 9, letterSpacing: '0.04em', color: INK_SOFT,
              textAlign: 'center', lineHeight: 1.5,
            }}>
              {item.repos[0]}
            </div>
            {/* the rod hole, same as the open sheet has */}
            <div style={{
              position: 'absolute', bottom: 7, left: '50%', transform: 'translateX(-50%)',
              width: 7, height: 7, borderRadius: '50%',
              background: 'radial-gradient(circle at 36% 30%, #120f0b, #241d15)',
              boxShadow: 'inset 0 1px 1px rgba(0,0,0,0.8), 0 1px 0 rgba(255,236,206,0.16)',
            }} />
          </button>
        ))}
      </div>
    </div>
  )
}
