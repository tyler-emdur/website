'use client'
import { useState } from 'react'
import { useWorldStore } from '@/lib/world-store'

/**
 * The way back to the hub.
 *
 * One control in eleven worlds, which is the right call — a visitor should
 * never have to learn a new exit. But "one control" was being read as "one
 * *styling*", and a translucent blurred pill is a 2026 object. In ten worlds
 * that is invisible. On the EMDUR-486 it was the only thing on a 1994 desktop
 * that wasn't from 1994: a blurred rounded rectangle sitting on teal, three
 * pixels above a Start bar it should have been *inside*.
 *
 * So the gesture stays the same everywhere — bottom left, same words, same
 * destination, same fold portal — and the skin follows the world, the way
 * lib/motion.ts lets twelve portals pick their numbers out of one vocabulary.
 */
export type HomeSkin = 'default' | 'chrome95'

export default function HomeButton({ skin = 'default' }: { skin?: HomeSkin } = {}) {
  const navigateTo = useWorldStore(s => s.navigateTo)
  const [hovered, setHovered] = useState(false)
  const [pressed, setPressed] = useState(false)
  const go = () => navigateTo(1, { type: 'fold' })

  // Sits in the taskbar, next to Start, drawn out of the same two-pixel
  // outset border as every other control in that world.
  if (skin === 'chrome95') {
    return (
      <button
        onClick={go}
        onMouseDown={() => setPressed(true)}
        onMouseUp={() => setPressed(false)}
        onMouseLeave={() => setPressed(false)}
        style={{
          padding: '2px 10px',
          background: '#c0c0c0',
          border: pressed ? '2px inset #fff' : '2px outset #fff',
          fontFamily: 'Arial, sans-serif',
          fontWeight: 700,
          fontSize: 11,
          cursor: 'pointer',
          flexShrink: 0,
        }}
      >
        ← Universe
      </button>
    )
  }

  return (
    <button
      onClick={go}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      style={{
        position: 'fixed',
        bottom: 24,
        left: 24,
        zIndex: 200,
        background: hovered ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.5)',
        border: '1px solid rgba(255,255,255,0.12)',
        color: hovered ? 'rgba(255,255,255,0.9)' : 'rgba(255,255,255,0.55)',
        fontFamily: '"Space Mono", monospace',
        fontSize: 10,
        letterSpacing: '0.2em',
        textTransform: 'uppercase',
        padding: '10px 18px',
        cursor: 'pointer',
        transition: 'color 0.2s, border-color 0.2s, background 0.2s',
        backdropFilter: 'blur(6px)',
        borderColor: hovered ? 'rgba(255,255,255,0.3)' : 'rgba(255,255,255,0.12)',
        minWidth: 120,
      }}
    >
      ← universe
    </button>
  )
}
