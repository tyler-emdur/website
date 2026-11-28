/**
 * The contrast floor, in one place.
 *
 * A world is allowed to be dim. A world is not allowed to hide the way out of
 * itself. The distinction the site kept failing to make is between *atmosphere*
 * — a readout, a label, a line of telemetry nobody has to act on — and
 * *instruction*, meaning any string whose whole job is to teach the visitor a
 * control they cannot discover any other way.
 *
 * Atmosphere may sit at 0.2 and should. Instruction may not, and it had:
 *
 *     PRESS ` TO OPEN TERMINAL        0.06 alpha at 7px
 *     [ drag map to pan · … ]         0.18 alpha at 7px
 *     CLICK SCREEN FOR SOUND          0.30 alpha at 8px
 *
 * The first of those is the only thing in the universe that mentions the
 * terminal exists. At 0.06 on black it is not dim, it is absent — the control
 * may as well not be there, and for every visitor so far it wasn't. 0.55 on
 * black clears WCAG AA at these sizes; 7px does not, at any alpha, which is why
 * the floor carries a size with it.
 *
 * This is deliberately not a component. Eleven worlds have eleven typographic
 * dialects and a shared `<Hint>` would flatten them. What they share is the
 * floor.
 */

/** Minimum colour for any string that teaches a control. */
export const HINT_COLOR = 'rgba(255,255,255,0.55)'

/** Minimum size for the same. Below this, alpha stops being able to save it. */
export const HINT_SIZE = 9

/**
 * The whole floor, for the common case of a mono hint on a dark world.
 * Spread it first so a world can still override letter-spacing or family:
 *
 *     style={{ ...HINT, letterSpacing: '0.24em' }}
 */
export const HINT = {
  fontFamily: 'var(--font-mono)',
  fontSize: HINT_SIZE,
  color: HINT_COLOR,
} as const

/**
 * Atmosphere, for contrast with the above — telemetry, stamps, labels, the
 * survey's own muttering. Nothing the visitor has to be able to act on.
 */
export const ATMOSPHERE_COLOR = 'rgba(255,255,255,0.22)'
