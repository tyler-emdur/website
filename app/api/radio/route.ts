import { NextResponse } from 'next/server'

// The Garage radio is a curated dial, not a firehose. Every station here is a
// real, long-lived stream someone actually programs — college freeform, pirate-
// spirited underground, electroclash and late-night electro, the kind of thing
// you leave on while you work and it earns its keep. No "top 40 per country"
// scrape; this is a hand-built lineup with real cities behind it, so the globe
// ("tune by place") is a genuine map of where each signal comes from.
//
// Playback is a plain <audio> element (see live-radio.ts) — cross-origin media
// needs no CORS — so the only hard requirements are: HTTPS (the site is https,
// http streams are blocked as mixed content) and a browser-playable codec
// (MP3 / AAC). Every URL below was verified against both.
//
// The dial is a *bearing*, not a band.
//
// It used to be an FM band: twenty stations spread across 87.7–108.0 by array
// index, `freq: lo + (hi - lo) * (i / n)`, with a comment admitting it —
// "frequency is just where it lands." That number was invented twice over.
// None of these are FM stations; SomaFM and FIP are internet streams with no
// broadcast frequency at all, and even if they had one it would not be on a
// receiver in Boulder. It was a decorative number dressed as an instrument
// reading, which is the one thing this site is not allowed to print.
//
// It also fought the idea. The point of this world is that the signals come
// from *places* — the globe was already built on real city coordinates — and a
// frequency dial flattens a planet into a line and then orders it by nothing.
//
// So the axis is the compass. Every station's position on the dial is the true
// great-circle bearing from the garage to the city it broadcasts from, and the
// reach is the great-circle distance. Both are facts about the Earth; neither
// can drift. Sweeping the dial aims the antenna, and what comes out of the
// noise is whatever is really in that direction.

export interface RadioStation {
  id: string
  name: string
  country: string        // ISO-3166 alpha-2, for the flag
  countryName: string
  city: string           // real city — shown on the globe and the dial
  tags: string           // genre / vibe, shown on the head unit
  url: string
  codec: string
  bitrate: number
  /** True great-circle bearing from the garage to this city, degrees from north. */
  bearing: number
  /** Great-circle distance from the garage, statute miles. */
  distanceMi: number
  lat: number            // real city latitude, for the globe
  lon: number
}

type Curated = Omit<RadioStation, 'bearing' | 'distanceMi'>

// ── the lineup ────────────────────────────────────────────────────────────────
// Ordered as a journey down the dial: West-coast underground → US freeform →
// London pirate → Paris (the FIP family) → back to ambient. Cities repeat on
// purpose — that's what a real curated dial looks like, a few scenes going deep.
const LINEUP: Curated[] = [
  // ── late-night electro / electroclash — the thing to leave on ──────────────
  {
    id: 'soma-u80s', name: 'SomaFM · Underground 80s', tags: 'electroclash · synth · EBM',
    city: 'San Francisco', country: 'US', countryName: 'United States',
    url: 'https://ice1.somafm.com/u80s-128-mp3', codec: 'MP3', bitrate: 128,
    lat: 37.77, lon: -122.42,
  },
  {
    id: 'fip-electro', name: 'FIP Électro', tags: 'electro · club · leftfield',
    city: 'Paris', country: 'FR', countryName: 'France',
    url: 'https://icecast.radiofrance.fr/fipelectro-midfi.mp3', codec: 'MP3', bitrate: 128,
    lat: 48.86, lon: 2.35,
  },
  {
    id: 'soma-cliqhop', name: 'SomaFM · cliqhop idm', tags: 'idm · glitch · braindance',
    city: 'San Francisco', country: 'US', countryName: 'United States',
    url: 'https://ice1.somafm.com/cliqhop-128-mp3', codec: 'MP3', bitrate: 128,
    lat: 37.75, lon: -122.44,
  },
  {
    id: 'soma-beatblender', name: 'SomaFM · Beat Blender', tags: 'deep house · downtempo',
    city: 'San Francisco', country: 'US', countryName: 'United States',
    url: 'https://ice1.somafm.com/beatblender-128-mp3', codec: 'MP3', bitrate: 128,
    lat: 37.79, lon: -122.40,
  },

  // ── US college / freeform — real DJs, no algorithm ─────────────────────────
  {
    id: 'kexp', name: 'KEXP 90.3', tags: 'college · indie · live sessions',
    city: 'Seattle', country: 'US', countryName: 'United States',
    url: 'https://kexp-mp3-128.streamguys1.com/kexp128.mp3', codec: 'MP3', bitrate: 128,
    lat: 47.61, lon: -122.33,
  },
  {
    id: 'kalx', name: 'KALX 90.7 Berkeley', tags: 'freeform · student radio',
    city: 'Berkeley', country: 'US', countryName: 'United States',
    url: 'https://stream.kalx.berkeley.edu:8443/kalx-128.mp3', codec: 'MP3', bitrate: 128,
    lat: 37.87, lon: -122.26,
  },
  {
    id: 'dublab', name: 'dublab', tags: 'leftfield · beats · future roots',
    city: 'Los Angeles', country: 'US', countryName: 'United States',
    url: 'https://dublab.out.airtime.pro/dublab_a', codec: 'MP3', bitrate: 128,
    lat: 34.05, lon: -118.24,
  },
  {
    id: 'kcrw-e24', name: 'KCRW Eclectic24', tags: 'eclectic · tastemaker',
    city: 'Santa Monica', country: 'US', countryName: 'United States',
    url: 'https://streams.kcrw.com/e24_mp3', codec: 'MP3', bitrate: 128,
    lat: 34.02, lon: -118.49,
  },
  {
    id: 'wfmu', name: 'WFMU', tags: 'freeform · the last real one',
    city: 'Jersey City', country: 'US', countryName: 'United States',
    url: 'https://stream0.wfmu.org/freeform-128k', codec: 'MP3', bitrate: 128,
    lat: 40.72, lon: -74.05,
  },
  {
    id: 'wwoz', name: 'WWOZ 90.7', tags: 'jazz · roots · brass',
    city: 'New Orleans', country: 'US', countryName: 'United States',
    url: 'https://wwoz-sc.streamguys1.com/wwoz-hi.mp3', codec: 'MP3', bitrate: 128,
    lat: 29.95, lon: -90.07,
  },

  // ── London underground ─────────────────────────────────────────────────────
  {
    id: 'nts1', name: 'NTS 1', tags: 'underground · freeform',
    city: 'London', country: 'GB', countryName: 'United Kingdom',
    url: 'https://stream-relay-geo.ntslive.net/stream', codec: 'AAC', bitrate: 128,
    lat: 51.54, lon: -0.08,
  },
  {
    id: 'nts2', name: 'NTS 2', tags: 'underground · deeper cuts',
    city: 'London', country: 'GB', countryName: 'United Kingdom',
    url: 'https://stream-relay-geo.ntslive.net/stream2', codec: 'AAC', bitrate: 128,
    lat: 51.51, lon: -0.13,
  },
  {
    id: 'rinse', name: 'Rinse FM', tags: 'pirate · dance · grime',
    city: 'London', country: 'GB', countryName: 'United Kingdom',
    url: 'https://admin.stream.rinse.fm/proxy/rinse_uk/stream', codec: 'AAC', bitrate: 128,
    lat: 51.49, lon: -0.10,
  },

  // ── Paris — the FIP family, the best-programmed dial on earth ──────────────
  {
    id: 'fip', name: 'FIP', tags: 'eclectic · the mothership',
    city: 'Paris', country: 'FR', countryName: 'France',
    url: 'https://icecast.radiofrance.fr/fip-midfi.mp3', codec: 'MP3', bitrate: 128,
    lat: 48.86, lon: 2.34,
  },
  {
    id: 'fip-groove', name: 'FIP Groove', tags: 'funk · soul · groove',
    city: 'Paris', country: 'FR', countryName: 'France',
    url: 'https://icecast.radiofrance.fr/fipgroove-midfi.mp3', codec: 'MP3', bitrate: 128,
    lat: 48.88, lon: 2.36,
  },
  {
    id: 'fip-jazz', name: 'FIP Jazz', tags: 'jazz · late night',
    city: 'Paris', country: 'FR', countryName: 'France',
    url: 'https://icecast.radiofrance.fr/fipjazz-midfi.mp3', codec: 'MP3', bitrate: 128,
    lat: 48.84, lon: 2.33,
  },
  {
    id: 'nova', name: 'Radio Nova', tags: 'eclectic · institution',
    city: 'Paris', country: 'FR', countryName: 'France',
    url: 'https://novazz.ice.infomaniak.ch/novazz-128.mp3', codec: 'MP3', bitrate: 128,
    lat: 48.87, lon: 2.35,
  },

  // ── ambient / downtempo — the far end of the dial, for deep work ───────────
  {
    id: 'soma-groovesalad', name: 'SomaFM · Groove Salad', tags: 'ambient · downtempo',
    city: 'San Francisco', country: 'US', countryName: 'United States',
    url: 'https://ice1.somafm.com/groovesalad-128-mp3', codec: 'MP3', bitrate: 128,
    lat: 37.76, lon: -122.41,
  },
  {
    id: 'soma-dronezone', name: 'SomaFM · Drone Zone', tags: 'ambient · space · deep',
    city: 'San Francisco', country: 'US', countryName: 'United States',
    url: 'https://ice1.somafm.com/dronezone-128-mp3', codec: 'MP3', bitrate: 128,
    lat: 37.78, lon: -122.39,
  },
  {
    id: 'radioparadise', name: 'Radio Paradise', tags: 'eclectic · listener-funded',
    city: 'Paradise, CA', country: 'US', countryName: 'United States',
    url: 'https://stream.radioparadise.com/mp3-128', codec: 'MP3', bitrate: 128,
    lat: 39.76, lon: -121.62,
  },
]

// The garage is in Boulder, at the same point every other world measures from
// — `BOULDER` in lib/environment.ts, the origin the hub calls TE-∅.
const GARAGE_LAT = 40.015
const GARAGE_LON = -105.2705
const R_MI = 3958.8
const rad = (d: number) => (d * Math.PI) / 180
const deg = (r: number) => (r * 180) / Math.PI

/** Initial great-circle bearing, degrees clockwise from true north. */
function bearingFrom(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const dLon = rad(lon2 - lon1)
  const y = Math.sin(dLon) * Math.cos(rad(lat2))
  const x = Math.cos(rad(lat1)) * Math.sin(rad(lat2))
    - Math.sin(rad(lat1)) * Math.cos(rad(lat2)) * Math.cos(dLon)
  return (deg(Math.atan2(y, x)) + 360) % 360
}

function distanceMiFrom(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const dLat = rad(lat2 - lat1), dLon = rad(lon2 - lon1)
  const a = Math.sin(dLat / 2) ** 2
    + Math.cos(rad(lat1)) * Math.cos(rad(lat2)) * Math.sin(dLon / 2) ** 2
  return R_MI * 2 * Math.asin(Math.sqrt(a))
}

// Where each station sits on the dial is now a property of the Earth rather
// than of this array's order: move a station in the list and nothing moves.
function locate(list: Curated[]): RadioStation[] {
  return list.map(s => ({
    ...s,
    bearing: Math.round(bearingFrom(GARAGE_LAT, GARAGE_LON, s.lat, s.lon) * 10) / 10,
    distanceMi: Math.round(distanceMiFrom(GARAGE_LAT, GARAGE_LON, s.lat, s.lon)),
  }))
}

const STATIONS = locate(LINEUP)

export async function GET() {
  return NextResponse.json({ stations: STATIONS })
}
