// Garage radio audio. Real internet-radio streams play through an <audio>
// element (cross-origin media playback needs no CORS); the space *between*
// stations is a synthesized static bed on the WebAudio graph. As the dial nears
// a station the stream fades up and the static fades down, so sweeping the knob
// feels like catching signals out of the noise — not flipping a playlist.
//
// "Near" means near in *bearing*: the dial aims an antenna across the compass
// and the lineup sits at the true headings of the cities it comes from.

import type { RadioStation } from '@/app/api/radio/route'

export type RadioStatus = 'off' | 'static' | 'tuning' | 'live'

// The dial is a bearing now, so the catch is a beam width: how far off the
// heading a signal can be and still come out of the noise. These are the
// degrees of a directional antenna's lobe rather than the kilohertz of a
// tuner's bandwidth, but the shape of the thing — a soft edge you drift in
// and out of — is the same, which is why this fade model survived the change.
const CATCH = 9          // degrees off-bearing: you start to hear it
const LOCK = 3           // degrees off-bearing: clean lock, no static

/** Shortest angular distance between two bearings, 0–180. */
export function angleDelta(a: number, b: number): number {
  // `|((a - b) mod 360 + 540) mod 360 - 180|` is already the shortest
  // distance. An earlier version subtracted it from 180 as well, which
  // inverted the whole dial: two stations a fifth of a degree apart read as
  // 179.8° apart, every heading reported silence, and the needle sat on top
  // of London saying "nothing on this heading".
  return Math.abs(((a - b) % 360 + 540) % 360 - 180)
}

function closeness(delta: number): number {
  const d = Math.abs(delta)
  if (d >= CATCH) return 0
  if (d <= LOCK) return 1
  // smoothstep from CATCH → LOCK
  const t = 1 - (d - LOCK) / (CATCH - LOCK)
  return t * t * (3 - 2 * t)
}

// Distance costs you something, because it does. A London signal arriving in a
// Boulder garage is a stranger proposition than one from Denver, and the dial
// should feel that — but it must never cost so much that a real station can't
// be held, so this floors at 0.55 and the farthest thing on the lineup (Paris,
// 4,880 miles) still locks.
const REACH_MI = 6000
export function reachFactor(distanceMi: number): number {
  return 1 - 0.45 * Math.min(1, distanceMi / REACH_MI)
}

/**
 * Everything the antenna can hear on this heading, loudest first.
 *
 * A bearing does not pick a station, it picks a *direction*, and a direction
 * can hold more than one transmitter: eight of these twenty sit inside the
 * 1.3 degrees that separate London from Paris as seen from Boulder, and five
 * SomaFM channels share one roof in San Francisco. A single-answer tuner made
 * fourteen of the twenty unreachable.
 *
 * Which is also how the thing this world is doing actually works — you steer
 * to a place, then choose from what that place is broadcasting. The dial finds
 * the heading; the preset buttons pick off it.
 */
export function stationsOnHeading(bearing: number, stations: RadioStation[]): { list: RadioStation[]; strength: number } {
  const hits = stations
    .map(s => ({ s, strength: closeness(angleDelta(s.bearing, bearing)) * reachFactor(s.distanceMi) }))
    .filter(h => h.strength > 0)
  // Ordered by how far out the transmitter is, nearest first, then by name.
  // Sorting by off-bearing instead was the obvious thing and it was wrong:
  // the order then depended on exactly where the needle sat, so nudging it
  // one degree inside the same lobe renumbered the preset buttons under the
  // visitor's hand. Distance is a property of the station, so preset 3 on a
  // heading is always preset 3.
  hits.sort((a, b) => a.s.distanceMi - b.s.distanceMi || a.s.name.localeCompare(b.s.name))
  return {
    list: hits.map(h => h.s),
    strength: hits.reduce((m, h) => Math.max(m, h.strength), 0),
  }
}

export function nearestStation(bearing: number, stations: RadioStation[]): { station: RadioStation | null; strength: number } {
  const { list, strength } = stationsOnHeading(bearing, stations)
  return { station: list[0] ?? null, strength }
}

export class LiveRadio {
  private ctx: AudioContext | null = null
  private master: GainNode | null = null
  private staticSrc: AudioBufferSourceNode | null = null
  private staticGain: GainNode | null = null
  private audio: HTMLAudioElement | null = null
  private stations: RadioStation[] = []
  private activeId: string | null = null
  private masterVol = 0.75
  // 266° is west — the Bay Area, which is where the needle parks.
  private lastFreq = 266
  private lastPickId: string | null = null
  private running = false
  private muted = false
  private lastStatus: RadioStatus | null = null
  private lastActiveId: string | null = null

  onStatus: ((s: RadioStatus, station: RadioStation | null) => void) | null = null

  start() {
    if (this.running) return
    try {
      const Ctx = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext
      this.ctx = new Ctx()
      this.master = this.ctx.createGain()
      this.master.gain.value = 1
      this.master.connect(this.ctx.destination)

      // static bed — filtered white noise, slightly resonant so it reads as "between stations"
      const len = this.ctx.sampleRate * 2
      const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate)
      const data = buf.getChannelData(0)
      for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * 0.5
      this.staticSrc = this.ctx.createBufferSource()
      this.staticSrc.buffer = buf
      this.staticSrc.loop = true
      const bp = this.ctx.createBiquadFilter()
      bp.type = 'bandpass'; bp.frequency.value = 2200; bp.Q.value = 0.5
      const hp = this.ctx.createBiquadFilter()
      hp.type = 'highpass'; hp.frequency.value = 500
      this.staticGain = this.ctx.createGain()
      this.staticGain.gain.value = 0
      this.staticSrc.connect(bp).connect(hp).connect(this.staticGain).connect(this.master)
      this.staticSrc.start()

      // the stream player
      this.audio = new Audio()
      this.audio.preload = 'none'
      this.audio.volume = 0
      this.audio.addEventListener('playing', () => this.emit())
      this.audio.addEventListener('waiting', () => this.emit())
      this.audio.addEventListener('error', () => { this.activeId = null; this.emit() })
      // 'playing' fires the instant playback starts, which is usually still at
      // currentTime 0 — so on its own it can only ever report TUNING. Without
      // this the dial stays stuck on TUNING for the whole song. emit()
      // de-dupes, so the ~4Hz timeupdate costs one state change on the way in.
      this.audio.addEventListener('timeupdate', () => this.emit())

      this.running = true
    } catch { /* no audio available — silent radio */ }
  }

  resume() { this.ctx?.resume?.() }

  setStations(list: RadioStation[]) { this.stations = list }

  setMasterVolume(v: number) {
    this.masterVol = Math.max(0, Math.min(1, v))
    if (this.master && this.ctx) this.master.gain.value = this.muted ? 0 : 1
    // re-apply to whatever is currently playing so the slider takes effect immediately
    this.tune(this.lastFreq, this.stations.find(s => s.id === this.lastPickId) ?? null)
  }

  setMuted(m: boolean) {
    this.muted = m
    if (this.master) this.master.gain.value = m ? 0 : 1
    if (this.audio) this.audio.muted = m
    this.emit()
  }

  /**
   * Called continuously as the dial moves. `freq` is a compass bearing.
   *
   * `pick` is which of the stations on that heading the dashboard has
   * selected. Without it the radio would always play the one nearest the
   * needle, and the preset buttons would change the display and nothing else.
   */
  tune(freq: number, pick?: RadioStation | null) {
    this.lastFreq = freq
    this.lastPickId = pick?.id ?? null
    if (!this.ctx || !this.staticGain || !this.audio) return
    const heard = stationsOnHeading(freq, this.stations)
    const chosen = pick && heard.list.some(s => s.id === pick.id) ? pick : heard.list[0] ?? null
    const station = chosen
    const strength = heard.strength
    const t = this.ctx.currentTime

    // static is loudest between stations, silent on a clean lock
    const staticLevel = (0.05 + (1 - strength) * 0.32) * this.masterVol
    this.staticGain.gain.setTargetAtTime(staticLevel, t, 0.05)

    if (station && strength > 0.02) {
      // within a station's pull — make sure the right stream is loaded
      if (this.activeId !== station.id) {
        this.activeId = station.id
        this.audio.src = station.url
        this.audio.play().catch(() => {})
        this.emit()
      }
      // fade the stream by how well it's tuned in
      const target = Math.pow(strength, 0.8) * this.masterVol
      this.audio.volume = this.muted ? 0 : Math.max(0, Math.min(1, target))
    } else {
      // off in the noise between stations — drop the stream
      if (this.activeId !== null) {
        this.activeId = null
        this.audio.pause()
        this.emit()
      }
      this.audio.volume = 0
    }
  }

  private emit() {
    if (!this.onStatus) return
    const active = this.stations.find(s => s.id === this.activeId) ?? null
    let status: RadioStatus = 'static'
    if (active && !this.muted) {
      status = this.audio && !this.audio.paused && this.audio.readyState >= 3 && this.audio.currentTime > 0 ? 'live' : 'tuning'
    }
    if (status === this.lastStatus && active?.id === this.lastActiveId) return
    this.lastStatus = status
    this.lastActiveId = active?.id ?? null
    this.onStatus(status, active)
  }

  // starter crank → low idle rumble, synthesized on the same graph
  engineStart() {
    if (!this.ctx || !this.master) return
    const ctx = this.ctx
    const o = ctx.createOscillator()
    o.type = 'sawtooth'
    o.frequency.setValueAtTime(34, ctx.currentTime)
    o.frequency.linearRampToValueAtTime(88, ctx.currentTime + 0.7)
    o.frequency.linearRampToValueAtTime(50, ctx.currentTime + 1.2)
    const g = ctx.createGain()
    g.gain.setValueAtTime(0.0001, ctx.currentTime)
    g.gain.exponentialRampToValueAtTime(0.14, ctx.currentTime + 0.2)
    g.gain.exponentialRampToValueAtTime(0.03, ctx.currentTime + 1.5)
    const lp = ctx.createBiquadFilter()
    lp.type = 'lowpass'; lp.frequency.value = 230
    o.connect(lp).connect(g).connect(this.master)
    o.start()
    o.stop(ctx.currentTime + 1.7)
  }

  stop() {
    try {
      this.audio?.pause()
      if (this.audio) this.audio.src = ''
      this.staticSrc?.stop()
      this.ctx?.close()
    } catch {}
    this.ctx = null
    this.audio = null
    this.running = false
  }
}

/**
 * A station's country, the way a radio would show it.
 *
 * This was three copies of a function that built a flag emoji out of the
 * two-letter code — `'FR'` → two regional indicators → 🇫🇷 — and fell back to
 * 📻 when the code was missing. Two problems with that. A dashboard from the
 * late seventies cannot render a flag, so the emoji broke the one world where
 * the interface *is* the object; and a flag is a worse label than the thing it
 * was built from, because `FR` and `FI` are two letters apart and their flags
 * are a blue-white-red tricolour and a blue-white cross at 8px.
 *
 * So the code itself is the label. An unparseable one returns empty — callers
 * drop the field rather than print a stand-in for a country that isn't there.
 */
export function countryTag(code: string | null | undefined): string {
  if (!code || !/^[A-Za-z]{2}$/.test(code)) return ''
  return code.toUpperCase()
}
