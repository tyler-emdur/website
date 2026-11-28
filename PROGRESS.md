# Session Log

What actually happened, session by session. Identity, rules and the measurement
trap live in `CLAUDE.md`; the roadmap lives in `PLAN.md`.

Entries through July 2026 are in `docs/archive/PROGRESS-history-2026-07.md`.

---

## Template

Only these fields. The old eighteen-field version was mostly left blank — these
are the ones eight sessions of real entries actually used.

```
## YYYY-MM-DD — <one-line title>

Objective:      what, and which PLAN.md item it is
Why:            why it improves the site
Changes Made:   files, and what changed in each
Verification:   build, real-window check, what was actually confirmed
Discovered:     anything learned that outlives this session (optional)
Next:           recommended focus
Risk:           low / medium / high
```

Before finishing: run `next build`, verify navigation and mobile, confirm no
regressions. If the work made the site feel more generic, more professional, or
less mysterious — revert it and choose something smaller.

---

## 2026-08-10 — One sky over eleven worlds

Objective:
The shared-reality pillar: real Boulder time and weather reaching every world in
its own dialect, from one source.

Why:
Connectedness that isn't inventory following you around. The worlds don't share
objects — they share a *world*. It is the same hour in Boulder in all of them,
so the site is one place observed from eleven angles rather than eleven demos
behind one menu. It also satisfies the data rule: the garage's clock was a
hardcoded 12:47 AM, which is exactly the fabricated value the project bans.

Changes Made:
- `lib/environment.ts` (new) — real Boulder wall clock, weather, and solar
  altitude (NOAA low-precision, no dependency). Weather is cached across worlds
  for 15 minutes so walking the whole site costs one request, and stays null
  until it lands rather than substituting a number.
- World 0 reads it instead of running its own clock tick and weather fetch.
- World 6's dash clock and state line were hardcoded `12:47`; both are now real.
  The name stays "Midnight Garage" — that's the place's name, the way a diner
  called Midnight is still called that at noon.
- World 1's SYNC readout drifted off a random seed, so the hub disagreed with
  every other world. Now real Boulder time; the coordinate display's own glitch
  still carries the "unreliable instrument" idea.
- `HiddenTerminal`'s `git log` printed four invented commits while the real feed
  was already being fetched two files away. It now prints this repo's actual
  history with real short SHAs; `useSiteCommits` exposes `sha`.

Verification:
Build clean. At 3:25 PM Boulder time: surface `03:25 PM`, garage
`3:25 PM · engine off`, hub `SYNC 15:25:38`, weather 96F mainly clear — three
worlds, one clock. Terminal `git log` prints c057580 / 946de81 / 0176b12,
matching the repo. All 11 worlds render with zero JS errors.

Discovered:
`git log` first returned its failure line even though the fetch was fine — the
`exec` callback's dep array was `[flyTo, discoveredIds]`, so it closed over the
initial null commits forever. Worth remembering: a stale closure in a useCallback
looks exactly like a failed network request.

Next:
Cut the string pools (`AbstractIndex`, `GlitchOverlay`) and start the hub's
objects on real artifacts. Emoji breaking the era in the Machine.

Risk:
Low. One new module, three worlds, all verified against a real clock.

---

## 2026-08-10 — Every world gets a URL, and the gate index opens

Objective:
PLAN.md P5a plus the routing work Tyler asked for — give each world its own
address so links are shareable and the back button works.

Why:
The whole site was one route with the world held in a zustand store. No deep
links, no back button, no per-world titles, and `te-return-world` in
localStorage standing in for an address bar. Also: `PortalDirectory.tsx` gated
the only in-world route to nine worlds behind three "discoveries", which
register by clicking universe objects — so a first-time visitor clicked the one
visible affordance and was told no, by a mechanic they had no way to know about.

Changes Made:
- `lib/worlds.ts` (new) — canonical slug + in-fiction aliases + title per world.
  Plain slugs because people paste them (`/map`, `/machine`, `/garage`);
  aliases (`/kwnd`, `/emdur-486`, `/sector-02b`) redirect via next.config.
- `app/[world]/` (new) — one static page per world, `generateStaticParams` over
  the slug list, per-world metadata, `dynamicParams: false` so unknown slugs 404.
- `WorldManager` moved from `app/page.tsx` into the root layout. This is the
  load-bearing decision: because it never unmounts, moving between worlds keeps
  the store alive and the portal animates over a live scene. Pages only declare
  which world.
- `world-store.ts` — added `arriveAt()` for landing on a URL (no portal, since
  you didn't travel), removed `applyReturnWorld()` and the `te-return-world` hack.
- `WorldManager` syncs the URL both ways: `history.pushState` on world change
  (not the Next router, which would remount and kill the portal mid-animation),
  and a `popstate` listener so back/forward work.
- `PortalDirectory.tsx` — dropped the `discovered >= 3` lock entirely. Labels
  stay mangled, so the door is open but the contents are still unknown.
- `FrontDoor.tsx` — the reveal is driven by rAF, which browsers pause in
  backgrounded tabs; switching away mid-entrance left a door that would never
  open. Added a timeout fallback so the handoff always completes.

Verification:
`next build` clean; all 11 worlds prerender as static routes. curl: `/map` 200,
`/kwnd` → `/broadcast` 307, `/nope` 404. In a browser: `/map` loads World 2
directly with the right title and `data-world`; clicking the Garage tile on
`/surface` ran the portal and moved the URL to `/garage`; back returned to
`/surface`; the gate index opens with 0 discoveries showing all 10 gates.

Discovered:
**The automation trap caught me again, twice in one session.** The front door
appeared stuck after entering — I measured `visibilityState: "hidden"` and
**0 rAF frames in 1.5 s**, confirming the documented cause rather than a bug.
Then a second false alarm: `seen: null` showed my click had missed the button
entirely. Both would have been wrong findings. The one real thing that fell out
is the backgrounded-tab edge case, which is genuine in production and now fixed.

Next:
`lib/environment.ts` — shared reality. Real Boulder time, weather and sun
position, read by each world in its own dialect.

Risk:
Medium. Touches how every world mounts. Build green and the main paths verified,
but the portal animation itself can't be judged from automation — worth a real
click-through.

---

## 2026-08-10 — Identity source of truth, and a plan consolidation

Objective:
Collapse three divergent contact identities into one, then consolidate three
out-of-sync plan documents into a single roadmap.

Why:
The site had three email addresses across five screens, and a "last updated"
stamp frozen at June 30 while the newest commit was August 7. Three different
addresses doesn't read as layered fiction — it reads as an abandoned site with
several owners.

Changes Made:
- `lib/identity.ts` (new) — single source of truth for name, handle, email,
  city/region, coords, domain, GitHub, repo slug, role. Every identity string
  in the app now reads from it.
- `hooks/use-site-commits.ts` (new) — World 0 and World 5's terminal were each
  fetching the GitHub commits endpoint with different parsing. Now one hook.
- Email unified on `tyleremdur@gmail.com` across ten sites: front door, the
  hidden source comment in `layout.tsx`, World 0 (×4), World 7, machine data,
  hidden terminal (×2).
- The last-updated stamp now reads the live commit feed, with the build-time
  git date as fallback. If neither is known it **hides** rather than falling
  back to `new Date()`, which was the old behavior and printed today's date as
  a lie.
- `app/page.tsx` no longer returns `null` on first load — lays down the black
  ground with a dim name instead of a blank white frame.
- Docs restructured: `CLAUDE.md` (new, auto-loads), `PLAN.md` (roadmap),
  `PROGRESS.md` (this log), `docs/archive/` (four retired docs + README).
- `PROGRESS.md`'s world roster was wrong — listed a **Mall** that doesn't
  exist, called Warehouse 14 "Isle 14", and omitted Worlds 5, 8 and 10.

Verification:
`next build` clean, no type errors. Walked all eleven worlds in Chrome against
a production build. Confirmed the surface now reads August 7, 2026 from the
live feed, and `grep` for both old addresses returns nothing.

Discovered:
1. **The gate index is locked for every new visitor.** `PortalDirectory.tsx`
   gates the only in-world route to nine worlds behind three "discoveries",
   which register by clicking universe objects — so the door is held shut by a
   mechanic whose input a first-timer has no way to know exists. Now PLAN.md #1.
2. **July's plan had already found August's headline.** The immersion plan's
   "Later" list contains the hub's missing loading state, diagnosed from code a
   month before the browser pass rediscovered it.
3. **The trap caught me too.** `PLAN-immersion-2026-07.md` documents that
   automation tabs pause `requestAnimationFrame`; I measured the hub's black
   window in exactly that environment and reported a duration I shouldn't have
   trusted. The gap is code-confirmed; the timing isn't. Now caveated in PLAN.md.
4. **The front door shipped without its argument.** `PIVOT.md` exists to make a
   cold visitor understand who this is; commit `cfe83c3` stripped the
   positioning line the whole document rests on. Open Question 1.

Next:
PLAN.md #1 — unlock the gate index. One file, unlocks most of the site.

Risk:
Low. Additive plus string substitution; build and browser verification green.

---

## 2026-08-14 — The warehouse gets opening hours

Objective:
Make Warehouse 14 a place that is different depending on when you walk into it,
using the shared clock the rest of the site already runs on.

Why:
Two gaps, both in the code rather than in the concept.

World 14 was the only world outside `lib/environment.ts`. "One sky over eleven
worlds" reached the surface and the garage; the warehouse ignored it — and it
is the one world on the site with a legitimate reason to be *shut* when you
arrive, which is the strongest dialect the shared clock had available anywhere.

And `StockItem.star` was dead data. There is a comment in `aisle-data.ts`
explaining the death-star asterisk, and a gem (`the-asterisk`) whose entire
flavor text explains what an asterisk in the corner of a sign means — but no
sign in the world had ever had one. The world was explaining a mechanic it did
not have.

Changes Made:
- `warehouseHours()` in `aisle-data.ts` — real posted club-store hours (Mon–Fri
  10:00–20:30, Sat 9:30–18:00, Sun 10:00–18:00) read against Boulder's real
  weekday and clock. Returns `open` / `lastCall` / `closed`, the countdown, and
  the line the door sign prints.
- The building now runs on it. `Sky` (daylight, phase, dimming) threads through
  `AisleCanvas`: skylights carry the actual solar elevation over Boulder, the
  sun pool light and the shadow caster go out with the real sun, and the caster
  swings overhead after dark so night shadows point down instead of vanishing.
- Closing time is not a fader. Fixtures die in banks across the last half hour
  (the roll is drawn *after* the three existing ones, so the daytime aisle is
  dealt exactly as before), then the building settles to night-crew lighting.
- The night crew's floor scrubber — parked mid-aisle at idx 26, amber beacon
  still turning, squeegee dropped, wet floor behind it, sign folded open across
  the aisle. Present only when the doors are actually locked.
- The asterisk renders: top-right of the 3D shelf tag via a new `corner` slot in
  `makeLabelTexture`, and on the HUD tag. Never explained. 41 of the first 300
  slots carry one; the first is at index 0.
- HUD posts the hours and the live notice. Two PA lines that fire on the real
  clock rather than on depth. Receipt stamps `SALE RUNG OUTSIDE POSTED HOURS`.

Verification:
`tsc --noEmit` and `next build` clean. `warehouseHours()` unit-checked against
ten constructed instants including both open/close boundaries, the Sat 9:30
exception, and both day-rollovers — all ten correct. Walked `/warehouse` in
Chrome against the dev server: HUD reads `9:30 AM — 6:00 PM · CLOSED · OPENS
9:30 AM` (correct — it was past Friday close in Boulder), slot 0 renders
`$3.97*`, no console errors on load or reload.

**Not verified: the night lighting.** Per `CLAUDE.md` an automation tab cannot
be trusted for brightness in an R3F world, and this change is almost entirely
brightness. The numbers were chosen so the fluorescents do *not* dim with the
sun — a club store at 8pm is fully lit and only the sky is missing — and so the
closed building sits near 58% house output with ~70% of fixtures dark. Whether
that reads as "night crew" or as "broken" needs a real window.

Discovered:
1. The sign contradicted itself after closing — it posted today's hours while
   announcing tomorrow's opening. Fixed: past close, the sign posts the next
   day's row.
2. The world already contained the asterisk's *explanation* before it contained
   a single asterisk. Worth watching for elsewhere: lore written against a
   mechanic that was never built.

Next:
Look at the closed warehouse in a real window and tune the night exposure. The
levers are `house`, the two `sunlit` mix constants in `Atmosphere`, and
`dimming` for `closed` in `World14Aisle`.

Risk:
Medium — additive in structure, but it moves the exposure balance in a world
whose own file warns that the balance can only be checked by looking.

---

## 2026-08-26 — The answering machine gets a room

Objective:
Take World 9 out of the void it was floating in, and cut the hub's two pools of
invented telemetry.

Why:
World 9 was the site's clearest example of the shape `CLAUDE.md` names as the
tell — one well-drawn object centered on black. `World9Answering.tsx` drew a
radial vignette, a machine, and a 10px bar under it labelled "table edge" that
was exactly as wide as the machine. Nothing it sat on, nothing behind it,
nothing else in frame. It was also the world that had gone longest without
attention (July 19).

The hub's corner terminal, meanwhile, printed `OBJECTS 47 [UNVERIFIED]` and
random-walked that number between 44 and 51 every seven seconds, next to a
status line drawn from twelve invented strings, over nine scattered markers
drawn from fifteen more. `getAllObjects()` was two imports away the whole time.

Changes Made:
- **`Room` in `World9Answering.tsx`.** Wall, window light, counter surface,
  front edge and lip, floor, the machine's shadow thrown up the wall, and its
  contact shadow on the counter. Every layer positions off the machine's own
  box — `top: 100%` is the countertop — so the object sits on something at any
  window size instead of hovering near a viewport percentage.
- **The room keeps the same clock the greeting does.** `ROOM_LIGHT` maps the
  five existing `HourMood` values to a second light source: a slab of daylight
  falling across the wall and continuing onto the counter, cool at midday,
  orange in the evening, gone after dark. The lamp comes up as it goes.
- **The phone line out is drawn, and it is real.** `/api/tape` now reports
  whether the tape directory is writable; the cord runs over the counter's front
  edge and out of frame when it is, and lies loose on the counter with the plug
  out when it isn't. Production is read-only, so on the live site the line is
  visibly unplugged — which is what the machine already said in words after you
  record, only now it says it before.
- Mail nobody opened, and a duplex outlet with **both** sockets occupied. One
  cord goes to the machine. The other goes down behind the counter, and there is
  nothing else in the room it could belong to. Never mentioned.
- `.room-prop` drops out under 720px and the stand-back margin under 780px tall,
  so narrow windows keep the wall, counter and shadow and lose only furniture
  that would be hanging off the frame.
- **`AbstractIndex.tsx`:** both string pools and the drifting count deleted. The
  corner terminal prints `OBJECTS n IN VIEW` (objects passing `isVisible`),
  `INDEXED n` (`discoveredIds.length`), and a status line derived from those two.
- **`GlitchOverlay.tsx`:** 17 transmissions down to 5. Everything naming a
  sector, node, or percentage that doesn't exist is gone. The fifth line names
  the object you opened most recently.

Verification:
`tsc --noEmit` and `next build` clean. Walked `/messages` in Chrome (DOM world —
screenshots are trustworthy here per `CLAUDE.md`): idle, playback with the
typing display, both `lineLive` branches, and both `day` and `latenight` light,
each forced temporarily and reverted. Narrow layout checked at 390px through an
iframe, since window resize doesn't move the automation viewport. On `/universe`
the corner terminal read `OBJECTS 34 IN VIEW / INDEXED 0 / SURVEY NOT BEGUN`,
and 36 fourteen seconds later as the timed objects surfaced — 49 objects total,
so the number is real and climbing.

Discovered:
1. **The wall was painting over the tape's display text.** The room's layers are
   absolutely positioned and the display card was in normal flow, so the wall
   won the paint order and the greeting typed out invisibly. `position:
   relative` on the card fixes it, and the comment there says why so the next
   person doesn't remove it.
2. **`next build` clobbers `.next` under a running dev server** and leaves it
   throwing ENOENT on every route until restarted. Cost a confusing minute.

Next:
World 7 is the last centered-card-on-black. The `Room` approach ports directly:
anchor off the object, one real second light source, two props that imply
something off frame.

Risk:
Low. World 9 is DOM/CSS and was verified by looking; the hub changes delete code
and read state that four other files already read.

---

## 2026-08-26 (2) — The hub could not be panned on a phone

Objective:
Chase down a report that the site is hard to move around on a phone.

Why:
`CameraRig.tsx` hand-rolls the hub's camera on raw pointer events, and neither
it, `UniverseCanvas.tsx`, nor `UniverseRoot.tsx` ever set `touch-action`.
Verified in the browser: `touch-action` computed to `auto` on the canvas and
every ancestor up to `<html>`. On a touch device that means the browser claims
any one-finger drag as a scroll gesture, fires `pointercancel`, and stops
delivering `pointermove` — so the hub's pan died on the first swipe. There was
no `pointercancel` handler either, so `dragActive` then stayed true forever.

And zoom was bound only to `wheel`. A phone has no wheel, so a visitor arrived
at z=1640 in a range of 55–9000 and could never move along it.

The hub is the one screen you have to move around in to reach anything, which
is exactly the shape of the report.

Changes Made:
- `touch-action: none` on the hub's Canvas, which lands on R3F's container div
  and covers the canvas by the ancestor-intersection rule.
- **Pinch-to-zoom**, and `pointercancel` handled as `pointerup`, with
  `releasePointerCapture` to match the existing `setPointerCapture`.
- `lib/pointer-gestures.ts` (new) — the drag/pinch bookkeeping as a pure state
  machine, so `CameraRig` is just the adapter that turns its output into camera
  moves. It also encodes the lurch fix: lifting one finger of a pinch does not
  hand the drag to the survivor.
- `scripts/check-gestures.mjs` (new) — 19 assertions over that module.
- `@media (pointer: coarse)` in `globals.css`: the gate index tab, the only way
  into nine worlds, was a 22px-tall target. Now 44. Gates go to 52, and the
  `:hover` style is neutralised on touch, where it sticks after a tap and leaves
  a gate looking selected. Keyed on pointer type, not width — a small laptop
  window is still a mouse.
- Same one-line fix on the Machine's window title bars, which drag on pointer
  events and would have been stolen the same way.
- Removed a dead `idleTime` counter in `CameraRig` that was calling
  `clock.getDelta()` every frame. Nothing read it, and R3F calls `getDelta()`
  itself — the extra call was stealing the delta from the next frame.

Verification:
`tsc --noEmit` and `next build` clean. All 19 gesture assertions pass. Against
the production build in Chrome: `touch-action` now computes to `none` on the
canvas's container, the `(pointer: coarse)` block is present and parsed in the
CSSOM, a real mouse drag throws nothing, and synthetic `pointerType: 'touch'`
sequences — one-finger pan, two-finger pinch, lifting one finger of a pinch,
and `pointercancel` mid-drag — all run through the live handlers with an empty
console.

**Not verified on a real phone.** The gesture logic is unit-tested and the
`touch-action` value is confirmed in a real browser, but nobody has put a thumb
on it. Whether the pinch *speed* feels right (`PINCH_SPEED = 2.2`) is a
judgement only a real device can make.

Discovered:
1. **`/map` and `/garage` were never broken.** Their canvases read
   `touch-action: auto` in the automation tab, which looked like the same bug —
   but three-stdlib's `OrbitControls` sets `touchAction = "none"` on connect
   (`OrbitControls.js:300`), and it simply hadn't connected because R3F never
   ran in a hidden automation tab. The CLAUDE.md trap, caught before it became a
   fifth wrong finding. The fix came from reading `node_modules`, not the DOM.
2. `touch-action` does not inherit, but the browser intersects it up the
   ancestor chain — which is why the warehouse, whose `none` sits on a wrapper
   two levels above its canvas, was fine all along.

Next:
Ask Tyler to try the hub on a phone and say whether the pinch is too fast.

Risk:
Low on desktop — the mouse path is the same one-pointer branch it always was,
and it was exercised. Medium on touch only in the sense that it is new
behaviour nobody has felt yet.

---

## 2026-10-23 — The hub stops making things up

Objective:
P1 ("hub object descriptions are fake telemetry over real facts") and P4 ("cut
filler", "cut anything that exists only to sound cool"), triggered by Tyler
reading the site cold: *"a lot of it just sounds super AI language... some of it
just needs to go back to the basics, think berkshirehathaway.com."*

Why:
The complaint localised almost entirely to World 1. Across the hub there were
**151 invented strings**, and 41 of the 50 object descriptions were the same
sentence:

    [Adjective] [technical noun]. [Label]: [value]. [Label]: [value].

Not one of the values was real. The template was the tell — a reader does not
consciously count to forty-one, they just stop believing the screen. Meanwhile
Warehouse 14, `catalogue-data.ts`, Departures and World 9 are written in a voice
nobody would mistake for generated text ("A dollar fifty. It has been a dollar
fifty since 1985 and it will be a dollar fifty after the building is gone").

The difference is not tone, it is **reference**: the good copy names something
you could point at, the filler names a category and bolts a number to it. That
is also the actual lesson of the Berkshire page — it is plain because every link
goes to a real document. Plainness is the residue of having something real
underneath. The hub was ornate because it had nothing underneath yet.

Changes Made:
- **`lib/universe-store.ts`** — all 50 descriptions rewritten to one true
  sentence; the `lore` field and its 35 strings **deleted from the interface**,
  so the second voice can't come back. `PEAK-14115 / Local gravity variance:
  +1.2%` is now *"Pikes Peak. 14,115 feet, 13.3 miles of it uphill, three hours
  exactly."* Region designations carry what the sector holds (`SECTOR 02-B ·
  RUNS`) instead of an invented fault (`[SURVEY DETAILED]`).
  Five objects now describe **their own real reveal rule** — BEACON-04-Δ says it
  only surfaces after twenty seconds, RELAY-00 says it appeared once you had
  opened four things. P3's "an unannounced consequence is indistinguishable from
  no consequence", paid for by copy rather than new machinery.
- **`AmbientTransmissions.tsx` deleted** (43-string pool). Its `DEEP` band
  flattered the reader — *"classification: patient · rare"*, *"you have stayed
  longer than most · the map remembers this"*. The map did not remember this.
  The hub still has three text layers, all reading real state.
- **`CartographyLayer.tsx`** — 16 floating annotations → 7. Every grid, arc,
  ring and crosshair kept (that geometry is what makes the void a room); the
  labels now sit on something really at that coordinate: `DATUM · 40.0150°N
  105.2705°W`, `WORLD 4 · NEVER BUILT` on the gate that points at nothing.
- **`components/hud/HUD.tsx`** — `getClassificationStamp()` was a `switch` on
  `obj.type`, so every anomaly read CORRUPTED and every station read STABLE: the
  type restated in scarier letters. It now reads `visited` from the world store
  — VISITED / OPEN / NEVER BUILT / NO EXIT. **That store has persisted for
  months with nothing consuming it** (PLAN.md P3). Also deleted: `redact()`,
  which blanked random words with `██████` off `Math.sin(i * 4.3 + w.length)`,
  and the coordinate readout's self-corruption into `['ERR_0','NULL','???','LOST']`.
  Faking a fault on top of a true number only makes the true number look
  invented too.
- **`HiddenTerminal.tsx`** — `weather` printed four invented sensor lines
  (barometric pressure, gravity, a dose in mSv/h) while `lib/environment.ts` was
  already holding the real Boulder temperature, shared by every world. It now
  prints it. `scan` and `status` were two commands over the same facts, one of
  them with three invented faults; collapsed to one readout under both names.
  `ARCHIVE_RECORDS` and `VOID_READOUTS` pools gone with `fortune`. `uptime` was
  "days since epoch" and a fake load average — now the real length of this visit
  from `visitStartTime`. `about` and `whoami` plainer.
- **`World7Contact.tsx`** — the worst sentence on the site (*"it was only ever
  one person, in boulder, making things at 3am and pointing them at the dark"*)
  replaced with *"the address below is real, and goes to a person rather than a
  form."* Its `47 OBJECTS CATALOGUED` fragment was stale besides — AbstractIndex
  stopped claiming 47 in August — now `ELEVEN WORLDS`, which is checkable.
- **`lib/identity.ts`** — `doing: 'Builder of worlds'` → `'Amateur webmaster'`.
  `role` already makes the serious claim; this is what a homepage of World 0's
  vintage would actually have said.
- **The detail this session ships:** `88.7` is a real command in the hub
  terminal. The frequency is stamped on the machine's README, the broadcast
  dial, the garage radio and the endpoint's carrier — five worlds carrying one
  number with nothing that answered to it. `88.7`, `88.7 mhz` and `887` all
  resolve. Not in `help`.

Net: **−427 / +232**, 195 lines of filler gone.

Verification:
`tsc --noEmit` and `next build` clean. All gesture assertions still pass. Against
the production build in a real Chrome tab, by DOM text rather than screenshot:
the seven cartography labels render, `status` prints the per-sector opened counts
off the store, `88.7 mhz` resolves through the alias, and `weather` returns
**63°F · overcast · 9:27 PM · sun down** — correct for Boulder this evening.
All eleven world routes return 200.

**Not verified in a real window:** the object panel's new VISITED/OPEN stamp.
Reaching it means clicking a 3D object, and R3F never initialises in an
automation tab — the CLAUDE.md trap. The stamp is code-confirmed and type-checked
only. Worth thirty seconds of Tyler clicking a gate.

Discovered:
1. **An all-caps grep blind spot.** My first sweep for filler matched on a
   lowercase `[a-z] [a-z]` pattern and so missed all 16 `CartographyLayer`
   labels, including `FIELD INTEGRITY CHECK: PASSING` — which PLAN.md had
   *already* flagged as invented. They only turned up when the hub's DOM text
   was read in a browser. **Grep the rendered page, not just the source.**
2. **A stale `next start` will lie to you convincingly.** `pkill` then immediate
   restart raced: the new server hit `EADDRINUSE` and the old process kept
   serving the previous build, so a verified-looking browser check showed all 16
   old labels still present after a clean edit and a clean build. Always confirm
   `✓ Ready` in the server log, not just a 200.
3. **I introduced a stale-closure bug and the honest message hid it.** Adding
   `env` to `buildCommands` without adding it to the `run` callback's dep array
   meant the handler kept the first render's environment forever: `weather`
   reported the station unreachable for an entire visit while the request had
   already returned 200. `commits` was in the deps, which is why `git log`
   worked and masked it. The fallback copy now says "no reading yet." rather
   than asserting a failure it cannot distinguish from a pending fetch.

Next:
Explorer (`World2Explorer`) — its one session was triage only, it is the world
that has gone longest without attention, and six hub objects now make promises
about it. Then World 7's room: the endpoint copy is honest now but it is still a
centered card on black, which PLAN.md already has queued behind World 9.

Risk:
Low. No geometry, layout, routing or mobile surface touched — the one removed
element was a `position: fixed` text layer. Every change is copy, a deletion, or
a readout now sourced from state that was already there.

---

## 2026-10-23 (2) — The endpoint gets the closet it was always served from

Objective:
Finish the de-slopping sweep outside World 1, then PLAN.md's "give the object a
room — **World 7 is still a centered card on black** and is next."

Why:
Having fixed the hub, I read every remaining world's strings with the same lens
(reference, not tone) before assuming where the problem was. It mostly wasn't
there: the Broadcast's lineup is ten real HLS streams with real cities and real
operator notes; the Garage's road signs are real Colorado ("ELEV 5430", "RUNAWAY
TRUCK RAMP 1 MILE", "ICES BEFORE ROAD") over real FM streams; Explorer's HUD is
four Strava figures and a street-coverage percentage. **My own PLAN.md note
accusing "World 2's HUD" was wrong, and checking took four minutes.**

What was left was two strings and a shape. World 7 was the shape CLAUDE.md names
as the tell: one well-drawn object centered in a black void.

Changes Made:
- **`Channel88.tsx`** — two of four `STRANGE_MESSAGES` were ominous about
  nothing: "IT HAS BEEN WATCHING SINCE BEFORE YOU ARRIVED" and "YOU ARE NOT
  SUPPOSED TO BE ABLE TO TUNE THIS IN." The second is this site's worst habit —
  telling the visitor they are special. Replaced with two facts about the dial,
  **computed from `CHANNELS`** rather than retyped, so they stay true if the
  lineup changes: "THE DIAL RUNS 02 TO 44. THIS IS 88." and "THE OTHER 9 EACH
  COME FROM A CITY. YOU CAN LOOK THEM UP. THIS ONE HAS NO CITY."
- **`World7Contact.tsx` — the room.** The Machine's README already said where
  this is: the site is served "out of a closet in Boulder, Colorado, on a
  carrier of 88.7 MHz." So the receiver now sits on a shelf in that closet.
  Technique copied from World 9, which is the part PLAN.md says to copy: every
  layer is anchored off the receiver's own box, so the shelf starts exactly
  where the set's feet stop at any window size.
  Shelf board and apron · a bracket under it · the antenna lead leaving the back
  with a strain loop and a zip tie, going up out of frame, which is how a
  carrier gets out of a closet · a power strip and its cord · a taped drywall
  seam for scale · **masking tape on the shelf edge with "88.7" on it in
  marker**, the kind of label a person actually puts on their own gear.
- **The light under the door is the real Boulder clock** (`lib/environment.ts`,
  same source the hub and garage read). Daylight down the jamb in the day, warm
  at dusk, and **at night essentially nothing** — nobody left the hall light on,
  so after dark the only things lighting the closet are the set's phosphor and
  one amber LED. Day and night are genuinely different rooms.
- **A quiet echo, not an inventory:** the corner of the 486 is on the same
  shelf, three inches of it, mostly out of frame, power LED still on. World 5
  says the machine is in this closet; this is what that looks like from here.
  It also fills the left of the frame, which the first pass left empty.
- The wall behind the set picks up the receiver's phosphor **scaled by the
  carrier lock**, so the room is downstream of the mechanic rather than a
  backdrop painted behind it.
- **The scope was saturating into a solid green rectangle** — noise at ±0.34H
  with a persistence fill that never cleared enough to show a trace through it.
  Halved the noise band and deepened the clear; it reads as a noisy trace with
  an envelope now. The hold mechanic is untouched.

Verification:
`tsc` and `next build` clean, all gesture assertions pass, all twelve routes 200.
World 7 is DOM/CSS, so screenshots are trustworthy here (CLAUDE.md's table) and
it was checked by eye at each step. The **day** variant was verified by
temporarily hardcoding `phase="day"`, screenshotting, and reverting — the file
was restored from a backup and re-grepped to confirm no forced state survived.
The **reveal** was verified the same way, by forcing `locked`/`reveal` true: the
new three-line copy and the contact rows lay out correctly below the shelf.

Mobile: the resize tool reported success but never changed the rendered
viewport, so this was checked by measurement instead — `documentElement`, `body`
and the scroll container all report **0 horizontal overflow**, and the container
computes `overflow-x: hidden`, which makes that regression structurally
impossible regardless of width. The room's props hang off `calc(100% + …)` of a
`min(680px, 90vw)` box, so on a phone they simply sit off-frame. **Not checked
by eye at phone width.**

Discovered:
1. **A door jamb has to be plumb.** The light band was `linear-gradient(96deg)`
   on an element 240vh tall; six degrees of tilt walks it ~200px sideways over
   that height, so it drifted out of frame and only ever read near the ceiling.
   It looked like a lighting bug and was a geometry bug.
2. **Anchor to the object, not the viewport — including the light.** Pinned at
   68% of 100vw, the jamb sat *behind* the receiver at some widths and beside it
   at others, because the set has a max-width and the viewport does not. The
   same rule PLAN.md records for the counter applies to everything in the room.
3. **The stale-server trap caught me a second time**, in a new costume: I
   rebuilt, restarted, and screenshotted a tab I had never re-navigated, then
   spent a minute explaining a "bug" that was just the previous page still on
   screen. Reload *and* confirm `✓ Ready`, every time.
4. **Checking beats assuming about one's own notes.** Two worlds I had flagged
   in writing as probably-sloppy were clean.

Next:
Explorer. It is the world that has gone longest without attention, its only
session was triage, and six hub objects now make promises about it — but
CLAUDE.md lists it under "leave alone unless discussed," so it needs Tyler's
go-ahead rather than mine.

Risk:
Low. Broadcast is two strings. World 7 is additive — the room is a set of
pointer-events-none layers behind the existing receiver; the hold mechanic, the
audio, the lock math and the reveal are untouched.

---

## 2026-10-23 (3) — One motion grammar under twelve doors

Objective:
PLAN.md goal 2 — interface identity — approached from the one surface every
world shares. Not a world: the portal layer between them.

Why:
A grep for easing turned up eleven hand-rolled bezier curves, five different
spellings of `cubic-bezier(0.4,0,0.2,1)`, and fourteen uses of `ease-in-out`.
Symmetric easing is the single clearest tell that nobody chose the motion — real
interfaces decelerate into arrivals and accelerate out of departures. Underneath
that, three of the twelve portals were animating properties that force layout,
and the visitor's reduced-motion setting could not reach any of them.

First I checked whether the ten non-`fold`/`door` portal types were dead code.
They are not: every one is reached through a hub gate's `worldPortal`, so all
twelve are on live paths. Worth the five minutes before deleting anything.

Changes Made:
- `lib/motion.ts` (new) — `EASE` (enter / exit / hinge / motor, asymmetric on
  purpose), `DUR` (tap 90 → ceremony 1200, a scale so the number comes from
  somewhere), `transition()`, and the reduced-motion helpers. Deliberately no
  CSS custom properties: nothing would consume them yet.
- `components/worlds/PortalTransition.tsx` — all twelve kept as twelve distinct
  gestures, now with their numbers out of the grammar.
  - `expand-white` grew its own `width`, `height`, `marginLeft` and `marginTop`
    under `transition: all`. Now scales a fixed-size circle. This is the door to
    Contact, Broadcast and the whole lab region, so it was the worst one to have
    running layout at 60fps.
  - `letter-expand` animated `font-size` from 14px to twice the viewport —
    re-rasterising the glyph and re-running text layout every frame. Now scales.
  - `slide-right` was four seconds. Now `DUR.ceremony`, 1200ms.
  - `cursor-flood` and `vortex` stopped after a fixed *frame count*, so they ran
    750ms on a 60Hz panel and 375ms on a 120Hz one. Now driven by elapsed time.
  - Completion now comes from `transitionend`, with the timer demoted to a
    fallback. `expand-white` had set its timer to exactly its own 700ms while
    starting the transition a frame late, so it could call itself finished early.
  - `scatter` reaches outside React and writes to every `body > *`. It restored
    those elements to the empty string, discarding any inline style a world had
    set on itself; it now records and replays the exact prior values.
  - Reduced motion renders a cut instead of a crossing. This is new behaviour,
    not a fix to the existing `@media` block — the portals animate through
    inline styles, which outrank anything in globals.css, so that block was
    never able to reach them.

Delightful detail:
`expand-white` carries the real sky over Boulder. Verified against
`readEnvironment`: at local noon the flood is `rgb(253, 249, 239)`, warm; right
now, with the sun 60° below the horizon, `rgb(228, 235, 247)`, cold. The same
white either way until you have crossed it at both ends of a day. Nobody is told.

Verification:
`tsc --noEmit` clean. `next build` clean, 18/18 static pages, shared JS
unchanged at 103 kB. All twelve world routes 200 against `next start` (with
`✓ Ready` confirmed in the log, per the last session's lesson).

In a real Chrome tab, by computed style rather than screenshot: clicking "Enter
Universe" on World 0 carried world 0 → 1 and `/surface` → `/universe` with the
portal cleaned up afterward, and mid-flight exactly one element was animating —
`transitionProperty: "transform"`, `0.88s`, `cubic-bezier(0.4, 0, 0.2, 1)`,
`matrix3d(...)` part-way through the rotation. That is `DUR.travel` and
`EASE.hinge` arriving from the grammar, with no layout property in the
transition.

**Not verified in a real window:** the other eleven portal types. Every trigger
for them is a hub gate, and the hub is R3F — it never initialises in an
automation tab (the CLAUDE.md trap). They are code-confirmed and type-checked
only. `expand-white`, `letter-expand` and `slide-right` changed the most and are
the ones worth Tyler clicking a gate for.

Discovered:
1. **An easing inventory is a fast read on whether a site has a grammar.**
   `grep -ohE "cubic-bezier\([^)]*\)|ease-in-out"` then `sort | uniq -c`. Five
   spellings of one curve and fourteen `ease-in-out` said more in one table than
   reading the files did.
2. **`transition: all` hides from a property grep.** A sweep for
   `transition:.*\(width|height|top|left\)` came back empty and looked clean —
   while `expand-white` was animating all four through `all`. Grep the keyword,
   not just the property names.
3. **Frame counts are a duration bug on new hardware.** Two canvas portals ran
   at half length on a 120Hz display. Anything that ends on `if (frame < n)` is
   measuring the panel, not time.
4. **An inline style outranks a reduced-motion media query.** The accessibility
   block in globals.css looked like coverage and was unreachable for every
   portal on the site.

Next:
Explorer (`World2Explorer`) is still the world that has gone longest without
attention, and six hub objects make promises about it. Unchanged from the last
two entries.

Risk:
Low. No world's own layout, geometry, routing or mobile surface touched — the
changes are confined to the shared transition layer plus one new file. The
geometry change in `expand-white` strictly reduces per-frame work, and the
mount-time visual size of `letter-expand` is unchanged (14px, now via scale).

---

## 2026-10-24 — The hub boots, and the departures board moves to Boulder

Why:
Two findings from reading the repo rather than the roadmap.

The hub lazy-loads three.js — the largest chunk on the site — through
`dynamic(..., { ssr: false })` with **no loading state at all**. A visitor
crossed a portal, the portal finished, and then there was an empty black frame.
That is exactly the line CLAUDE.md draws between mystery and broken, and it was
the first thing a first-time visitor met.

Departures, meanwhile, printed a clock labelled `BOULDER` that was actually the
*visitor's* timezone — from Sydney the board claimed Boulder was seven hours
behind itself — over a TIME column computed as `(i * 7 + cycle * 13) % 60` on a
hard-coded base hour of 4, so the board opened at 04:00 whatever time you stood
in front of it and never agreed with its own header six inches away. Under them
sat `40331 + elapsedSeconds * 3` labelled READS ON FILE: an invented base
climbing at an invented rate, and the only fake number on a board whose every
other field is real OpenStreetMap data.

Changes Made:
- `components/universe/effects/SurveyBoot.tsx` (new) — the hub boots in the
  corner terminal's dialect, because it is the same instrument warming up.
  Every line is true: `PLOTTER` tracks whether the renderer actually exists,
  `CATALOG` is `getAllObjects().length`, `SYNC` is the real Boulder clock.
- `UniverseCanvas.tsx` — reports two real milestones, `onCreated` for the
  renderer and a sentinel inside the Suspense boundary for the scene. The panel
  leaves when there is genuinely something behind it, not on a timer.
- `UniverseRoot.tsx` — holds the seven DOM overlays until the renderer exists.
  They would otherwise paint over an empty canvas: the corner terminal printing
  `OBJECTS 0 IN VIEW` before there was anything to be in view of, the glitch
  layer muttering about a scene that had not loaded.
- `World8Departures.tsx` — `boulderClockWithSeconds()` in the header; the board
  anchored to the real Boulder minute, so the first row *is* the hour in the
  city the board claims to be in and the rest climb from it; `SHOWN SO FAR
  n OF 74 READERS`, which counts something that is really happening; and
  `INDEX OPENSTREETMAP · 07.19.26` out of the payload's own `source` and
  `generatedAt`, both of which were sitting in `alpr.json` unread. That last
  one is the Berkshire move — name the document the page is built from.

Delightful detail:
The boot panel says `CATALOG 50 OBJECTS`. Four seconds later the corner
terminal in the same spot says `OBJECTS 33 IN VIEW`. Nobody is told why the
number went down, and the seventeen missing ones are the whole invitation.

Verification:
`tsc --noEmit` clean, `next build` clean at 18/18 static pages, shared JS
unchanged at 103 kB, gesture assertions pass, twelve routes 200 against
`next start` with `✓ Ready` confirmed in the log first.

Departures is DOM, so it was checked by eye: the header reads 18:32:15 and the
first row reads 18:32 — the board agrees with itself for the first time. The
panel's four labels land on column 13 by measurement. Zero horizontal overflow
on `documentElement` and `body`, shell `overflow-x: hidden`.

The hub's boot panel completes in well under a second on localhost, so both of
its states were reached by temporarily neutering the two readiness callbacks,
building, screenshotting, then restoring from a backup and re-grepping to
confirm no forced state survived (`FORCED_FOR_SCREENSHOT` → none). The
unforced path was then re-verified: panel unmounted, overlays back, gate index
present.

**Not verified:** how long the gap actually is for a real visitor on a real
connection. The gap is code-confirmed; its length is not measurable from here,
and the August figure came from an automation tab and never meant anything.

Discovered:
1. **Two real defects only showed up because the forced state was reachable.**
   The stalled panel collided with the corner terminal — both live at
   `bottom: 28, left: 28` — and in the genuine no-WebGL case the terminal is
   deliberately on screen, so that collision was real and not an artifact of
   the forcing. The failure state moved to the middle, where a visitor is
   already looking.
2. **drei's `<Html>` z-index has a published ceiling.** It scales each label's
   distance-to-camera into `zIndexRange`, defaulting to `[16777271, 0]`
   (`drei/web/Html.js:99`), and every label on the hub uses the default. So
   16777272 is a bounded answer rather than a big number picked to win an arms
   race — and without it, seven captions float at full opacity on black for the
   whole fade-out while the scene they belong to is still hidden.
3. **`generatedAt` and `source` had been in `alpr.json` since the bake and were
   never rendered.** The honest provenance line was already in the data; the
   invented one was in the component.
4. **The site's own test machine is in Boulder**, so a timezone bug is
   invisible by observation here. Proved it instead by running the formatter
   under `TZ=Europe/London` and `TZ=Australia/Sydney`: board 18:32 both times,
   visitor 01:32 and 11:32.

Next:
Explorer is still the world that has gone longest without attention, and six
hub objects make promises about it — unchanged for four entries now, because it
is on CLAUDE.md's "leave alone unless discussed" list. The shared sky now
reaches six of eleven worlds; Broadcast, the Answering Machine and the
Directory are the remaining ones that are not on that list.

**World 9 is a deliberate exception and should stay one.** It reads the
*visitor's* clock on purpose — "it's the middle of the night where you are" —
and moving it to Boulder time would break the one thing that world is about.

Risk:
Low. Departures' layout, routing and mobile surface are untouched; the hub
gained a layer that removes itself and a gate on layers that were painting over
nothing. The one behaviour change worth watching is that the hub's overlays now
mount a beat later than they used to.

---

## 2026-10-24 — The dial stops guessing how it looks

Objective:
World 3 Broadcast. The hard rule in CLAUDE.md — if a world presents something
as data, it must be real — applied to the one field on the dial that was still
somebody's opinion.

Why:
`reception` was a hand-written label on each channel (`clean` / `grainy` /
`unstable` / `chaotic`) driving a CSS filter on the picture. Its own comment
admitted it: "small, cheap visual variance so the six real channels don't all
look like the same clean feed." But every signal on the dial is a real HLS
manifest, and a manifest declares its bitrate, resolution, codecs, rung count
and segment length out loud. The labels were guesses about a thing that states
itself.

They were also substantially wrong. Istanbul was marked `grainy` and serves
2560x1440 at 11.5 Mbps — the best picture on the entire dial. Taipei was marked
`clean` and is a government traffic camera that declares no bitrate at all.
Delhi was marked `chaotic` and its primary is a hard 404, so what anyone
actually watches is the DD India understudy at 1080p.

Changes Made:
- `scripts/bake-reception.mjs` (new) — reads every manifest on the dial,
  primaries and understudies, follows each master playlist down to a variant for
  the segment shape, and records what the station answered. Follows the existing
  `bake-terrain` / `bake-alpr` pattern: progress to stderr, JSON to stdout.
- `lib/broadcast/reception.json` (new, 9.6 kB) — the captured record, with a
  `bakedAt` stamp because nothing on this dial is stable forever. Kept beside
  `channels.ts` rather than in `public/` because the screen needs it at first
  paint; a fetch would mean a flash of the wrong picture.
- `lib/broadcast/reception.ts` (new) — derives reception from the real numbers.
  `clean` is >=4 Mbps on >=3 rungs; `grainy` is a manifest that declares no
  bitrate at all, which is every single-playlist webcam and CCTV camera on the
  dial; `unstable` is a declared-but-low bitrate on a single rung, which cannot
  drop quality when the connection tightens and stalls instead.
- `components/worlds/broadcast/BroadcastScreen.tsx` — reads `receptionFor(channel)`
  instead of `channel.reception`.
- `lib/broadcast/channels.ts` — the hand label is now documented as the fallback
  it has become, not the source.

Deliberately not folded in: segment length and window depth. Reykjavik declares
an 11-second segment and a window only three segments deep, which makes it slow
to recover but does not make its 1080p any softer. Reliability is already the
liveness cascade's job in `/api/broadcast`, and the screen already has NO SIGNAL.
Putting visible noise over a clean picture and calling it honesty would be worse
than the guess it replaced. It also keeps Reykjavik calm, which is the whole
reason it is `DEFAULT_CHANNEL_ID`.

Verification:
`tsc --noEmit` clean. `next build` clean, 18/18 pages, shared JS unchanged at
103 kB. All twelve routes 200. `scripts/check-gestures.mjs` all passing.

World 3 is DOM/CSS, so a real window is trustworthy here. Stepped the dial
through all ten positions in Chrome and read the computed `filter` off the
reception layer at each one. Every channel matched its derived value, including
all four corrections: Delhi and Istanbul now resolve `clean`, Taipei `grainy`,
Vientiane `unstable`. Dushanbe correctly fell back to its hand label.

Dushanbe could not be measured at all: its host resolves to 185.121.1.101 but
never completes a TCP connection from here, even at 25 seconds, across all three
of its feeds. A bake machine in one city cannot tell a dark station from one
that declines to talk to it, so that channel keeps its hand label rather than
inheriting a measurement nobody took.

Discovered:
1. **`unstable` was dead code and is now earned.** No channel was ever labelled
   `unstable`, so `ReceptionJitter`'s occasional horizontal nudge had never
   fired for anyone. Vientiane's four feeds are all single-rung at ~2 Mbps with
   twelve-second segments, which is exactly the signal that visibly struggles.
   The jitter runs there now for a reason rather than for flavour.
2. **`chaotic` is now unreachable, and was already nearly so.** Nothing derives
   to it, and the only channel still labelled `chaotic` is 88 — which is
   `kind: 'custom'` and returns `<Channel88 />` before `ReceptionJitter` is ever
   reached. Its filter has never been applied. Left the value in the union as
   documentation of intent; it is not wired to anything.
3. **A liveness check that accepts `#EXTM3U` accepts a slate.** The Reykjavik
   comment already warned about RÚV geo-restricting via a valid manifest of a
   rights notice. The bake hit the general form of it too — a feed answering 200
   with a body that is not a playlist at all. `/api/broadcast` still only tests
   the first line. Deliberately not touched: tightening liveness risks darkening
   channels that currently work, and that is its own change with its own
   verification.
4. **A `filter: none` probe matches every div on the page.** My first browser
   check reported all ten channels `clean` because `clean` renders as
   `filter: none`, which is also the computed default for everything else. The
   code was right and the probe was wrong. Assert on the distinctive value, not
   the absent one.

Next:
Explorer (`World2Explorer`) — unchanged from the last three entries, still the
world that has gone longest without attention.

Risk:
Low. One field changes how an existing CSS filter is chosen; no geometry,
routing, layout or mobile surface touched, and no channel's URL, lineup or
liveness behaviour changed. The baked file goes stale rather than wrong — when a
station re-encodes, the numbers describe what it used to serve, and `bakedAt`
says when. Re-run the script to refresh.

---

## 2026-10-24 (2) — The machine stops inventing its own traffic

Why:
Tyler, right after the deploy: *"make sure there is no lore and everything
feels authentic and working."* The string-pool sweep in October had already
been run twice. This pass used the lens that caught Departures the same day —
invented **numbers**, not invented prose — and it found the biggest offender on
the site still running.

SRVHOST.EXE is the reason World 5 exists: a 486 in a closet serving
tyleremdur.com, and a hub object points straight at it ("the process keeping
this site on the air"). Its log was almost entirely fabricated traffic —
`visitor #1247 connected (ULAANBAATAR)`, `GET /world/garage · 200 · 94ms`,
`mem 6.8MB/8.0MB · disk ok · fan ok`, a carrier that read "good" 85% of the
time and "drifting" the other 15% — and a visitor counter seeded at
`1200 + random(90)` that disagreed with the `#1247` printed four lines above
it. The window header said `visitors now: 3`, hard-coded, forever.

Changes Made:
- `World5Machine.tsx` — the log reports the one connection it actually has.
  How old it is, what the browser asked for, how many world files are warm
  because you really opened them, what the sun and the weather are doing
  outside the closet. Nothing invented, and the result is stranger than the
  invention was: a stranger in Ulaanbaatar is a stock photo, and **`client
  clock is set to Europe/London · serving anyway`** is a line that actually
  noticed you. It only prints for visitors who aren't in Mountain time.
  `visitors now: 3` became `serving 1 browser`, which is true.
- `World5Machine.tsx` — the log stamped the *visitor's* clock. The machine is
  in a closet in Boulder, so it stamps Boulder. Same bug as the departures
  board, found the same way.
- `HiddenTerminal.tsx` — `INTERCEPTED_TRACKS` deleted: seven radio intercepts
  at invented frequencies, captured by nothing, under a line about the source
  frequency drifting. `music` now points at the two worlds that genuinely make
  sound, and says neither starts until you ask — which is also the audio rule.
- `HiddenTerminal.tsx` — `ps` and `top` were a twelve-line process table with
  invented CPU times, one of them `(Math.random()*100).toFixed(2)`, so the
  shell's own process time changed on every render. The probes are the real
  regions now and their counts are the store's; the only figure that moves is
  `terminal.sh`, which is the real age of this visit.
- `HiddenTerminal.tsx` — `sudo` said "ACTION LOGGED". Nothing is logged and
  there is nowhere to log it, and saying so is funnier than the threat.

Delightful detail:
The tray clock in the corner of the machine is a *deliberate* fiction with a
rule — it starts at 11:47 PM, the minute `RECOVERED/DEPLOY.DAT` records v1
shipping, and runs 1.7% fast forever because this machine's clock was never
right. That is exactly what the rules ask for and it stays. But it now sits in
the same window as a log stamping real Boulder time, and two clocks disagreeing
reads as a bug unless the machine says which one it trusts. So it does:
`clock: stamping off the carrier. the tray clock has been wrong since 2024.`

Verification:
`tsc --noEmit` clean, `next build` clean at 18/18, shared JS unchanged at
103 kB, gesture assertions pass, eleven world routes 200.

World 5 is DOM, so SRVHOST was opened and read by eye in a real window: nine
`cache warm · WORLD_n.WLD` lines matching the worlds actually walked, `9 of 11
world files warm`, `serving WORLD_5.WLD to this browser — boot #2`, `sun down
over the closet · night`, keepalives counting real seconds. The hub terminal's
`ps`, `music` and `sudo` were run in a real tab and read back from the DOM.

Final sweep for the removed values across the whole tree returns only the
comments that explain their removal.

Discovered:
1. **The string-pool lens does not catch arithmetic.** Two sweeps in October
   marked these worlds clean because they were looking for sentences. `visitor
   #${n} connected (${CITIES[random]})` is a template too, and it had survived
   both. Grep `Math.random` and read every hit that lands in a text position.
2. **A fiction with a rule is not the same thing as filler**, and the
   difference is worth protecting in both directions. The tray clock invents a
   time, but it invents it the same way every visit, for a stated reason, from
   a date that exists elsewhere in the world. Deleting that would have made the
   machine *less* real, not more.
3. **The honest version was the better writing.** Every line cut here was
   trying to make the machine feel busy. What makes it feel alive is that it
   knows your screen size.

Next:
Explorer, still. Five entries now.

**One thing needs Tyler's ruling:** World 5's desktop icons are colour emoji —
`💾 🌐 😵 💣 🗑 📁` — which on a modern Mac render as Apple's 2026 glyph art
inside a 1994 Windows shell. It is the most era-breaking thing left in that
world, and `PLAN.md` P2 asks for it. But CLAUDE.md lists World 5 under "done,
do not restyle", and swapping icons *is* restyling, so it is not mine to do.
World 0 already ships a real icon pipeline at `/retro/*.svg` if the answer is
yes.

Risk:
Low, with one note. No layout, routing, geometry or mobile surface was touched
— the changes are data sources and copy. The note is that `ServerMonitor` now
calls `useEnvironment`, so World 5 joins the shared sky; the weather is read
through a ref so the heartbeat never captures a stale `env`, which is the exact
mistake that froze the hub terminal's weather for a whole visit in October.

## 2026-10-24 (3) — Three repairs, one new channel, and a tuner that reports

Why:
The audit in the previous session found the dial lying in three places and left
a plan. This is the plan.

The worst of it was a contract violation. `channels.ts` says understudies are
*"different stations from the same place — the city stays the city,"* and two
lines below it channel 05 listed DW English in Bonn and France 24 in Paris as
its backups for ISTANBUL. The identical DW URL also backed channel 12, so a bad
night could have put the same German newsroom on two positions of a dial whose
entire premise is that each one is somewhere else. Delhi's primary was a hard
404 that every tune paid for before the cascade quietly covered it. And the
liveness check in `/api/broadcast` tested only that a body starts with
`#EXTM3U`, which France 24 was passing while advertising five rungs that
answered HTTP 400.

Changes Made:
- `lib/broadcast/channels.ts` — 05's understudies are now Habertürk (Beyoğlu)
  and TELE1 (Sarıyer), both Istanbul newsrooms, both found in iptv-org's
  published Turkey list and both checked for CORS; the cities were verified
  rather than recalled. 02 promotes DD India to primary and drops the corpse.
  12 gains two more cameras on its own seafront — Lungomare and Volosko marina
  — and keeps the Bonn drift, demoted to last resort: now a foreign signal only
  arrives when all three eyes on Opatija are shut.
- **36 KRONPLATZ** (new) — a webcam at 2275m above Bruneck, from the provider's
  own index. The dial was harbours and newsrooms; this is a mountain.
- `app/api/broadcast/route.ts` — a feed is live when it is a playlist, carries
  segments, hasn't declared `#EXT-X-ENDLIST`, and — for a master — when the
  rung the player would actually pick up answers all three. Every feed on the
  dial was measured against both tests before the change: it flips exactly one
  verdict, France 24's, and darkens nothing that works. The second hop is
  best-effort, so our own deadline never darkens a station.
- `lib/broadcast/reception.ts` — `CLEAN_BITRATE` was overfitted to three feeds
  that happened to sit above 4 Mbps. Frame size decides first now: 1080p or
  better across three rungs is clean, however few bits it took. No channel on
  the dial changes verdict; Arirang would have, which is how the bug surfaced.
- `components/worlds/broadcast/BroadcastScreen.tsx` — the tuning screen stops
  saying TUNING and starts reporting. **P3 of the plan.**
- `scripts/find-cams.mjs` (new) — walks a provider's directory for manifests.
- `Reception` loses `chaotic`. It had never once rendered.

The tuner:
A channel now reports its own acquisition while it acquires — segment length,
window depth, and one mark per segment that actually lands. Taipei cuts its
camera into one-second pieces; Vientiane into twelve-second ones three deep,
and prints THIN WINDOW because three segments is one late delivery from
stopping. Istanbul keeps six hundred. Nothing is paced by a timer: the reason
one channel snaps on and another sits dark for three seconds is that it takes
longer to make twelve seconds of video than one. If the buffer later empties
under a running picture, the set says RE-ACQUIRING over the frozen frame
instead of pretending — the video element's own `waiting` event, held 800ms so
a hiccup between frames doesn't flash.

Built and verified:
`next build` clean. Nine channels walked in a real browser at `/broadcast`:
Delhi, Istanbul, Ulaanbaatar, Opatija, Taipei, Reykjavik, Saxon Harbor,
Kronplatz and Vientiane all reach `readyState 4` and play. Dushanbe is dark, as
recorded. The readout was sampled at 50ms through live tunes and prints `SEG 6s
WINDOW 5` on Kronplatz, `SEG 12s WINDOW 3 / THIN WINDOW` on Vientiane, `SEG 6s
WINDOW 600` on Istanbul. Liveness and header changes were A/B'd feed by feed
before shipping, not after.

Discovered:
1. **A guard can hide the very thing it guards.** The segment marks were
   counted on `FRAG_BUFFERED` and never appeared once. The element starts
   playing the moment there is anything to play — *before* hls.js finishes
   appending the first segment — so by the time the count incremented, the
   readout was already gone. Counting on `FRAG_LOADED` fixed it. Three rounds
   of instrumented sampling to see it, because "no marks" looks identical to
   "feature not wired".
2. **I inferred a cause from two data points and was wrong.** TELE1 answered
   404 to the bake and 200 to the probe, and the headers differed, so I wrote a
   comment attributing it to a missing Referer and shipped that reasoning into
   two files. Fifteen minutes later it 404'd to every combination, including
   the one that had just worked. The station flaps. Both comments were
   rewritten to say what was measured and nothing more.
3. **Even a real index lists dead cameras.** Mostar's Old Bridge is on
   whatsupcams' own page with a manifest URL that 404s. Discovery narrows the
   candidates; it does not vet them.

Next:
Explorer, still — six entries now. On this dial, thirty-six countries of the
provider's directory are unwalked.

Risk:
Low. No layout, routing or mobile surface touched. The one behavioural change
with teeth is the liveness test, which was measured against every feed before
shipping; the one with the widest blast radius is the second HTTP hop it costs,
which is bounded by the same 4s budget and falls back to accepting the master.

## 2026-10-25 — The emoji come off the machine

Tyler's ruling on the one thing the last session left open: the colour emoji go.
Swept the whole site rather than just World 5, because the same glyphs turned up
in two other worlds.

**What was wrong.** The EMDUR-486 is a shell from 1994 — two-pixel outset
borders, a `#000080 → #1084d0` title ramp, Arial at 9px — and its desktop was
decorated with 💾 🌐 😵 💣 🗑 📁, which a modern Mac resolves to Apple Color
Emoji: rounded, gradient-shaded, soft-shadowed artwork drawn in 2026. Nothing
else in that world dated itself so badly.

**What replaced them.** `machine/icons.tsx` — twenty-one icons on a 16×16 grid,
drawn in the sixteen colours of the IBM VGA palette and nothing else. Each one
is stored as the grid itself, one character per pixel, which is both how this
art was authored at the time and the only form in which it can be read and
corrected by hand. `compile()` turns a grid into horizontal runs, so a row of
six identical pixels ships as one `<rect>`; the whole set is under 4kB inline
and fetches nothing. It throws at import on a row that isn't 16 wide or a
colour outside the palette — which earned its keep immediately, catching a
redraw that silently lost a row of the globe.

**The garage was the bigger find.** Three copies of a function that *built* flag
emoji out of a station's country code — `'FR'` → two regional indicators → 🇫🇷,
falling back to 📻. Wrong twice over: a dashboard from the late seventies cannot
render a flag, and a flag is a worse label than the thing it was built from,
because at 8px the French and Dutch tricolours are the same three stripes. One
`countryTag()` now returns the code itself. The dial reads `US FR US US GB GB
FR` across its station marks, which is more legible *and* says something true
about the dial's shape that the flags hid.

Also: Broadcast's `CLICK SCREEN FOR SOUND 🔇`, the hub's Konami payoff (whose
`⬆⬆⬇⬇⬅➡` mixed emoji-presentation arrows with text ones, so half rendered in
colour and half in mono — now `↑↑↓↓←→←→`), and one `✨` hiding in World 0's
cursor-trail array among its five text-presentation stars.

**One more fabrication, found in passing.** The shut-down dialog still said
`SRVHOST.EXE is still serving 3 visitors. One of them appears to be you.` — the
same invented count the server window stopped printing yesterday. It serves one
browser, and the joke survives being true: *It appears to be yours.*

Built and verified:
`tsc` clean, `next build` 18/18 at 103 kB shared (unchanged), gesture checks
pass, twelve routes 200. World 5 is DOM, so this was verified by eye in a real
browser rather than from code: desktop, Start menu, Recycle Bin listing, the
confirm and refusal dialogs, Minesweeper's board, flag and counter. The three
Minesweeper faces that can't be reached without losing a game were checked with
a temporary icon sheet rendered into the desktop, screenshotted, then removed —
`FORCED_FOR_SCREENSHOT` greps clean.

Discovered:
1. **A dead server served the proof.** Two rounds of "the fix didn't work" were
   a stale `next start` holding port 3000 — the rebuild was fine, `npm start`
   had failed with `EADDRINUSE` into a log nobody read, and `pkill -f "next
   start"` never matched it. Check what owns the port before believing a
   screenshot that disagrees with the source.
2. **`display: block` was load-bearing and I removed it.** The icons were block
   so the label below got its own line. Switching to `inline-block` to fix the
   Start menu's alignment let short labels — WORLDS, TERMINAL, TETRIS — ride up
   *beside* the picture while longer ones stayed under it. Only visible on the
   three shortest names, and only by looking. Centring is now an explicit
   `center` prop, so the two contexts stop fighting over one default.
3. **An emoji sweep by eye misses half of them.** `⬆` and `➡` look like the
   same kind of arrow and are not: U+2B06 is emoji-presentation by default,
   U+27A1 is not. The grep that works matches codepoint ranges plus the three
   stray arrows and U+FE0F, not "does it look like a picture".

Next:
Explorer, still — seven entries now.

Risk:
Low. No routing or data touched. The widest surface is World 5's three icon
render sites, all walked by hand at desktop and phone width.

---

## 2026-11-25 — A run-through, and the six things it found

Objective:
A browser pass over all eleven worlds on a production build, then fix what it
turned up. P5's contrast floor and P5's "navigable" item; P4 cleanup; one
duplicate source of truth; one 20-second first impression.

Why:
The site has never been walked end to end in one sitting on a real build, and
the things that pass a file-by-file read fail a visit. Four of the six below
are invisible from the source and only show up when you are the visitor.

**What the walk found.**

**1. `/map` opened with twenty seconds of nothing.** Measured by `curl`, not a
screenshot: `/api/strava` cold was **20.7s and 1.26 MB**. Six Strava pages
fetched *sequentially* behind an OAuth refresh, then cached six hours — so the
cost was real but rare, which is the worst shape a cost can have. Every six
hours one visitor arrives at an unpainted terrain mesh and reads `READING THE
TRACE..` until they leave. The three fixes are independent: the six pages now
go out together (the early-break on a short page was what sequential bought,
and it is not worth a round trip each); the route sends
`stale-while-revalidate`, so the edge hands over the six-hour-old trace
instantly and refreshes behind the visitor — a trace of runs that already
happened does not get worse with age; and the coordinates round to two
decimals. One world unit is 80 m and the dots are resampled 120 m apart, so
full float precision was shipping sub-millimetre accuracy on a GPS
approximation. **20.7s → 5.8s, 1,257,620 → 488,860 bytes, same 372 activities,
same 2,409 mi, same 120,997 ft.**

**2. The front door was missing a world and said so four times.**
`World0Surface.tsx` held a second hardcoded copy of the world list, and the
copy had drifted: World 10 was never added to it. Surface printed
`ALL_WORLDS.length` in the marquee, the hero, the about panel and the strip
header — "10 worlds", four times, while Contact said `ELEVEN WORLDS` and
`lib/environment.ts` opens "One sky over eleven worlds". The Directory had no
tile at all, so the one world that is nothing but honest writing was
unreachable from the front page. The list now derives from `WORLD_ROUTES`.
Surface keeps its *palette* — the background and accent are its dialect for
the other worlds, not a fact about them — in a `SKIN` map beside it.

**3. The hub gave the Machine fourteen doors and Departures one.** Counted:
`worldId: 5` appeared 14 times and `worldId: 2` ten, out of 39. A wanderer who
never finds the 8px `GATES ?` button hits those two worlds 24 times in 39.
Warehouse 14 had two. The first instinct — relabel some of them — was wrong:
every Machine object names a real file on the machine (`ParticleFlow.EXE`,
`css-only-solar-system.html`, `unfinished-chess-engine`, all of them really in
`EXPERIMENTS`), so retargeting would have made true descriptions false. The
Machine *earns* thirteen. What it does not earn is the fourteenth, `idx-loop`,
whose description was the confession `Back into the machine, through a
different door`. It now goes to world 7 — the machine's own README says this
site is served out of a closet, and world 7 is that closet, down to the shelf
the 486 is on. A redundant door became a connection the fiction had already
made and never walked. Three new objects besides, each stating something true
about where it goes: the Directory gets one in ARCHIVES (`OLD FILES` is the
right sector for twelve repositories that stopped), Departures gets one in
EXPLORE, and — the one worth keeping — one in `forgotten`, which had three
objects and no exit. The cameras that still answer and have not moved in
months are the only genuinely unlisted thing on the site; SECTOR 06-∅ ·
UNLISTED is where they belong. **14/10/1/1 → 13/10/3/3**, every world but the
front door and the one that was never built now has at least two.

**4. The contrast floor was worse than P5 recorded.** PLAN said interaction
copy sat at 0.2–0.3. Read out of the live DOM: `PRESS \` TO OPEN TERMINAL` at
**0.06 alpha, 7px** — the only string in the universe that mentions the
terminal exists, and at 0.06 on black it does not exist; `[ drag map to pan …
]` at 0.18/7px; `↑ ↓ to change channel` at 0.14/8px; `CLICK SCREEN FOR SOUND`
at 0.30/8px. `lib/legibility.ts` now holds the distinction the site kept
failing to make — *atmosphere* may sit at 0.22 and should, *instruction* may
not — and six hints across four worlds moved to 0.55/9px. Deliberately not a
component: eleven worlds have eleven typographic dialects and a shared
`<Hint>` would flatten them. What they share is the floor. **Closes P5's
contrast item.**

**5. The only 2026 object in World 5 was the way out of it.** A translucent
blurred pill on a 1994 teal desktop, three pixels above a Start bar it should
have been inside. `HomeButton` takes a `skin` now; the gesture is identical
everywhere — bottom left, same words, same fold portal — and world 5 draws it
out of the same two-pixel outset border as everything else, in the taskbar
next to Start. The boot and shutdown screens have no taskbar, so they keep the
standard button: ten seconds of BIOS with no exit is a trap.

**6. The Directory's grid looked broken.** A row of eight, 150px of nothing, a
row of four adrift at the bottom left. A grid container with a fixed height
defaults to `align-content: stretch`, so the rows stretched to fill 800px
while the cells held `aspect-ratio: 1`. `align-content: start` packs them, and
a width cap turns twelve objects into a deliberate 4×3 block instead of
however many columns fit the monitor — a catalogue is a shape, not a wrap.
(`paddingTop`/`paddingBottom` were dead there too, overridden by the `padding`
shorthand two lines below them.)

**The detail.** The new W10 tile on Surface is a specimen mark drawing itself
on a six-second loop — polygon, ring, centre dot — and then, for the last
quarter of it, a red line struck diagonally through the whole thing. Built,
never shipped.

Verification:
`tsc --noEmit` clean. `next build` 18/18, shared JS unchanged at 103 kB. Twelve
routes 200, three aliases 307 to the right places. Strava timing and payload
measured by `curl` before and after and the stats diffed field by field. The
W10 thumbnail checked by sampling its canvas for 70 frames — sigil present in
69, red strike in 14, matching the designed quarter of the loop. Hub hints
re-read out of the DOM at 0.55/9px with 3px clearance between them. Machine
taskbar exit clicked through to the hub in a real window; Directory grid and
Surface strip confirmed by eye. Universe object ids and positions checked for
collisions — none new.

Discovered:
1. **A cost that is rare is not a cost that is small.** The Strava route was
   "cached", and cached is what made it invisible: 20.7s that only one visitor
   in six hours pays never shows up in your own browsing, because you are
   never that visitor. Time the cold path deliberately, or you will never see
   it.
2. **A second copy of a list does not drift loudly.** The Surface world list
   was wrong for as long as World 10 has existed and nothing broke, because a
   missing array entry renders as a slightly shorter row and a number that is
   off by one. The convention in `CLAUDE.md` exists for exactly this and the
   violation was three years of muscle memory, not a decision.
3. **An imbalance can be honest.** The instinct on finding 14 doors to one
   world was to spread them. Reading the descriptions first is what stopped
   it: they were true, and the fix was doors for the starved worlds, not lies
   about the popular one. Check whether a lopsided number is earned before
   flattening it.
4. **Mobile is still unverified and that is not the same as fine.** Chrome
   refused to resize the window for the whole session. From the source: eight
   of eleven worlds contain zero media queries and zero touch branches, and
   Departures is a fixed seven-column table. Needs a real phone.

Next:
The Garage. `lib/environment.ts` reaches it, but only as two clock strings —
`env.clock` and `env.meridiem`. `env.daylight`, `env.isDark` and `env.phase`
are never read, so it renders midnight lighting at midday under a header that
prints the real hour: the clock exposes the contradiction instead of resolving
it. PLAN's "dark or bright accordingly" is half-shipped. Audit of the other
ten: only Contact and Warehouse 14 use the sky for anything physical.

After that, `secretsFound` — written from eight worlds, read by one (Channel
88, as a tally), and `hasSecret` is never called anywhere.

Risk:
Low. No routing, no WebGL, no data shape changed. The widest surface is the
Surface world list, which now renders eleven tiles instead of ten and was
walked by eye. The Strava change is the one with real teeth — verified by
diffing the parsed payload's stats and activity count against the old one,
both 372 / 2,409 / 120,997.

---

## 2026-11-26 — The directory becomes a drawer, and the hub says what it did

Objective:
Continue the run-through's findings on desktop — mobile explicitly parked by
Tyler for now. P2's "give the object a room" for world 10, P3's "tell the user
when cross-world state fires", and two redundancies the walk turned up.

Why:
World 10 had the best writing on the site and the worst staging for it. And the
hub has had a real consequence system for months with the one piece of screen
that could report it busy repeating something else.

**World 10 is a place now.** It was a sigil and a column of centred text on
`#050505` — the shape `CLAUDE.md` names as the tell, and the one world where
removing the HUD text left nothing at all. It is a desk at night now: one lamp
up and to the left, the desk plane turning into the wall rather than butting
against it, and the catalogue open on it. Each entry is a sheet of buff card
stock — the seal printed in ink, a typed accession line, the status struck as a
rubber stamp two and a half degrees off square because a stamp is struck by
hand, the summary set in IM Fell, the rip written underneath in italic as the
thing added later, and the rod hole every card in a drawer has so the drawer
can be lifted without the cards coming out of order. The neighbours used to be
dim sigils floating in the dark; they are the *edges* of the next cards now,
which is both what they physically are and a better reason for them to be
narrow. Grid view is the same drawer from above, with one gradient carrying the
lamp across all twelve — dimming each card by its index would have been the
same picture built out of twelve lies about where the light is.

Everything anchors off `HORIZON` and `LAMP` rather than viewport percentages,
which is the part of worlds 7 and 9 worth copying: move the lamp and the room
moves with it, correctly.

**IM Fell English had been in the root font request for months with no world
using it.** It has one now. Bebas Neue was in there too and still has none, so
it came out of the request.

**The hub's discovery toast stopped repeating the panel.** Thirteen objects are
gated on `visible: { visited: n }` — opening things puts things on the map, and
has done for months with nothing saying so. Meanwhile the toast printed the
label and description of the object you had just clicked while the inspect
panel printed the same label and description four hundred pixels away: two
readouts, one fact, which is the exact shape P4 already removed once from the
hub terminal. The panel keeps the object; the toast keeps the consequence.
`INDEXED 02 · 4 more objects have surfaced on the map`, counted off the real
catalogue before and after the discovery rather than estimated.

**The front door's `skip` called `enter`.** Nothing on that screen takes time —
name, city, two links and the button all render in the same frame — and the
door only shows once per session anyway. Two controls doing one thing, on a
screen whose entire brief is name, city, GitHub, email, enter.

**Broadcast was better than the walk's first read.** Logged in PLAN rather than
changed: the room is real on screen as well as in code, and the floor pool
takes the tuned channel's colour, so changing channel changes the light in the
room. The open part is scale, not absence.

Verification:
`tsc` clean, `next build` 18/18. All twelve directory sheets measured for
overflow in a real window — none, 513px against a 524px frame, every one. Card
click-through from the drawer confirmed. The toast's arithmetic checked two
ways: the thirteen thresholds pulled out of the catalogue and the expected
`(surfaced, nextAt)` computed for n=1..8, then n=1 and n=2 driven with real
clicks in a real window — `1 more object has surfaced` and `4 more objects have
surfaced`, matching the table including the plural. `OBJECTS n IN VIEW` rose
36 → 40 → 41 across those two discoveries, which is the reveal being visible as
well as announced.

Discovered:
1. **Synthetic pointer events do not drive R3F picking.** Dispatching
   `pointerdown`/`click` on `elementFromPoint` hit the canvas and raycast
   nothing; six of eight scripted clicks registered no discovery. Driving the
   real input path found the bug-free answer in two clicks. Automate the
   arithmetic, not the picking.
2. **"Every object has surfaced" was almost shipped and would have been
   false.** The toast's last branch fires when the discovery count has nothing
   left gated on it — but some objects are gated on *time in the hub*, not on
   the count, and would still be out there. Caught by writing out the
   expectation table rather than by looking at it. A readout that knows one
   gate must not speak for the other one.
3. **A world can be better than its PLAN entry.** Broadcast's line still said
   "a page with static graphics"; it has had a lit room, a seam and a
   channel-reactive floor pool for a while. Walk it before scheduling it.

Next:
The Garage, unchanged from yesterday: `env.daylight`, `env.isDark` and
`env.phase` are still unread, so it is midnight at midday. It is an R3F world,
so the change can be made from code but not verified from here — this one needs
Tyler in a real window, or a rule that can be asserted without a screenshot.

Then `secretsFound`: written from eight worlds, read by one, and `hasSecret` is
still called by nothing.

Risk:
Low. World 10 is presentational only — same data, same keyboard and wheel
navigation, same routes. The store gained one field and no existing field
changed meaning. The front door lost a control that duplicated another.

---

## 2026-11-27 — Deployed, then checked what the deploy was actually serving

Objective:
Merge the run-through work to `main` for Vercel to pick up, then audit
production rather than assume the local build and the live site agree. They
did not, in one place that mattered and one that mattered a lot.

Why:
Two of yesterday's claims were unverified against production. Checking them
found a third thing nobody had been looking for.

**The `stale-while-revalidate` fix had not worked, and I had already written
it up as if it had.** Measured against the live site: every request came back
`cache-control: public, max-age=0, must-revalidate` with `x-vercel-cache:
MISS`. A dynamic route handler's own `Cache-Control` does not survive — Next
replaces it. What does work is `export const revalidate = 21600`: the route
has no request inputs, so Next prerenders it and serves it through ISR, which
*is* stale-while-revalidate, and the build output changes from `ƒ /api/strava`
to `○ /api/strava … 6h 1y` with the header preserved in the prerender
metadata. The parallel fetch and the payload cut had landed and were
measurable live at 488 kB; the edge caching had not.

**`MAX_PAGES = 6` had been silently cutting a third of the running off the
map.** Found while checking whether a 372 → 371 wobble was a dropped page.
Probing the account directly: all six pages came back *full*, which is what a
ceiling looks like from the inside. Paging to exhaustion found **888
activities going back to 2015-09-06** — nine pages, not six. Every figure
world 2 prints was computed off the most recent 600:

```
                 was          is
activities       371          537
distance       2,406 mi     3,143 mi
elevation    120,806 ft   160,546 ft
moving time      306 hrs      407 hrs
```

Seven hundred and thirty-seven miles and a hundred hours of real running were
missing from a panel presenting itself as the total. Ceiling raised to 14 —
measured headroom, not a guess.

**The cache key had to move with it, and nearly didn't.** Raising `MAX_PAGES`
changed nothing on the first rebuild: `unstable_cache` is keyed
`['strava-payload-v1']`, the key says nothing about the payload's reach, and
the build happily reused the six-page result it already had. The fix looked
like a no-op and would have shipped as one. Worse, Vercel's Data Cache
survives deploys, so production would have served the truncated history for
six hours *after* the deploy meant to fix it. The key is
`strava-payload-v2-14pages` now.

**A false zero can no longer be baked.** The route is prerendered now, so a
Strava outage during a build would freeze its own failure for six hours — and
the parallel fetch was swallowing a failed page as an empty one, which turns
"Strava declined" into "he ran nothing" and renders as `0` in large orange
type. `fetchAllActivities` reports whether anything answered; if nothing did,
the payload says `configured: false`, which world 2 already has a considered
render for.

**The front page's own feed was git plumbing.** `RECENT TRANSMISSIONS` showed
the three newest commits, and work here lands through `--no-ff` merges, so on
2026-11-25 all three lines were merges — one of them `Merge main into
dial-repair`, which says nothing at all. The feed filters on `parents.length`
now and over-fetches to compensate. `STATUS: Building World 14` was hardcoded
and World 14 shipped long ago; it counts the worlds that are really on the
disk. `LATEST ADDITION`'s fallback was the literal string `Weather System`, a
confident claim about work that may not have been the latest thing.

**World 2's coverage figure now says when it was baked.** 66.5% comes from a
separate pipeline over the raw traces, last run 2026-07-17, and it was sitting
in a panel of four live figures with nothing to distinguish it. `generatedAt`
was already being parsed and thrown away.

Verification:
Deploy confirmed live in a real window (curl gets a Vercel bot challenge —
`x-vercel-mitigated: challenge` — so production has to be read in a browser,
worth knowing). Production response headers and timings read from the page's
own `fetch`: four probes, 265–610 ms, `MISS` every time, which is what
disproved the SWR claim. Strava paged to exhaustion directly against the
account to establish 888/9 pages before changing the ceiling. Baked payload
inspected on disk after each build — `configured`, activity count and stats —
and the cache-control preserved in `strava.meta`. Geometry checked from source
rather than screenshot: all activities merge into one `BufferGeometry` and one
draw call, so 27k → 40k points is one buffer, not 537 objects. `tsc` clean,
`next build` 18/18.

Discovered:
1. **Verify the claim against the thing you claimed it about.** The SWR header
   was right in the source, right in the local response, and discarded in
   production. Yesterday's log asserted the win from the code. One `fetch` from
   the live page settled it in seconds.
2. **A full last page is what a ceiling looks like from the inside.** Six
   pages of exactly 100 is indistinguishable from a complete history unless
   you ask for a seventh. The old code's `if (batch.length < 100) break` never
   fired once in its life, which should have been the tell.
3. **A cache key that doesn't name what it caches will hide the next fix too.**
   `strava-payload-v1` survived a change to the amount of data it stood for.
   Put the thing that changed into the key.
4. **A number being real is not the same as being the whole number.** The
   project's rule catches invented values well. 2,406 was not invented — it
   was a true sum over a silently truncated set, which is harder to see and
   reads exactly as confident.

Next:
Unchanged: the Garage still reads only `env.clock`, and `secretsFound` is
still written by eight worlds and read by one.

New: the street-coverage bake is four months old and its input pipeline
(`scripts/street-coverage/`, over gitignored raw traces) may have had its own
ceiling — if it did, 66.5% understates the same way 2,406 did. Re-baking needs
the raw exports, so it needs Tyler.

Risk:
Low-to-medium, and the medium is world 2. Its headline numbers change by a
third, which is the point, but they change because the route now reaches
further back; if any of those older activities geocode oddly the trace will
show it. Rendered and walked in a real window at 537 activities before
shipping.

**Confirmed in production after the deploy:**

```
cache-control  s-maxage=21600, stale-while-revalidate=86400   (preserved)
x-vercel-cache HIT          age 4
response       118 ms       (was 265–610 warm, 20.7 s cold)
stats          537 · 3,143 mi · 160,546 ft · 407 hrs
```

**One more found in the same sweep, after the deploy.** World 8's camera
caption was drawn outside its own `broken` branch with a hardcoded green
`● LIVE VIDEO`, so a feed that had already failed showed `FEED DOWN` across
the picture with a lit LIVE lamp underneath it. Caught on production at 21:20
Boulder, when the daylight cameras start dropping. On a board whose entire
claim is that the readers are real and the counts are counted, an indicator
that does not read the thing it indicates is the one thing that cannot stay.
It reads `○ NO SIGNAL` now, in the dimmed amber the board already uses for
readers that are not answering.

**Checked and found correct, no change:** Warehouse 14's opening hours are
fully wired, not decorative — `closed` dims the aisle to 0.7, recolours the
posted sign, changes the PA line to *"the doors locked behind you. you are
welcome to keep shopping"*, and passes `afterHours` into the canvas. Contact,
the Machine's new taskbar exit, the Directory and the Surface strip all
verified live.

---

## 2026-11-28 — The street coverage is current, and the garage dial stops being a lie

Objective:
Tyler, two things: re-pull street coverage from Strava, and fix the garage —
"the mechanics dont work for radio garden concept."

**Street coverage, re-pulled.** The bake was from 2026-07-17 and the fetcher
had the same ceiling the live route did: `page <= 8`, so the `batch.length <
100` break never fired and the pipeline stopped one page short of the history.
Raised to 14, fetched the 95 missing traces (2026-07-18 → 2026-11-24, all 95,
zero without GPS), recomputed over 566 traces:

```
            was                     is
streets     318.2 / 504 mi  63.1%   335.4 / 504 mi  66.6%
paths       255.3 / 358.7   71.2%   264.9 / 358.7   73.9%
combined    573.5 / 862.7   66.5%   600.4 / 862.7   69.6%
```

**The garage dial was an invented number, and Tyler was right about why it
felt wrong.** `assignFrequencies` spread twenty stations across 87.7–108.0 by
array index — `freq: lo + (hi - lo) * (i / n)` — under a comment admitting it:
*"frequency is just where it lands."* Invented twice over, because none of
these are FM stations. SomaFM and FIP are internet streams with no broadcast
frequency at all, and if they had one it would not be on a receiver in
Boulder. A decorative number dressed as an instrument reading.

It also fought the concept. This world's whole premise is that signals come
from *places* — the globe was already built on real city coordinates — and a
frequency dial flattens a planet into a line and then orders it by nothing.
Two mechanics in one world, contradicting each other, with the honest one
hidden behind a button.

**The dial is a compass now.** Every station sits at the true great-circle
bearing from the garage to the city it broadcasts from, and carries the
great-circle distance. Both are facts about the Earth; neither can drift, and
moving a station in the array moves nothing. `GB · NTS 1 · London · 4,681 mi
out`. The band's catch-and-lock fade survived the change untouched — a
directional antenna's lobe has the same soft edge a tuner's bandwidth does —
it just measures degrees now.

**And then the two-stage mechanic, which is the part that makes it work.**
Eight of the twenty sit inside the 1.3° separating London from Paris as seen
from Boulder, and five SomaFM channels share one roof in San Francisco. A
single-answer tuner left **fourteen of twenty unreachable**. But that is also
how the thing this world is imitating actually works: you steer to a place,
then choose from what that place is broadcasting. The dial finds the heading;
a row of preset buttons picks off it. Six headings, and all twenty reachable.

Verification:
Bearings and distances computed independently and checked against the lineup
before shipping. `angleDelta` unit-tested across seven cases including the
wrap at north. Dial, presets and SEEK driven in a real window: preset 5 moved
London → `FR · Radio Nova · Paris · 4,879 mi out` and the transport went to
TUNING…; SEEK stepped 040° → 042° and reached ON AIR on a live stream. Swept
the whole compass in half-degree steps and asserted every station is
reachable from some heading (20/20) and that the preset list does not
renumber when the needle moves inside a lobe. `tsc` clean, `next build`
18/18.

Discovered:
1. **I wrote the angle-difference formula with one term too many.**
   `|((a-b) mod 360 + 540) mod 360 - 180|` is already the shortest distance; I
   subtracted it from 180 as well. Two stations a fifth of a degree apart read
   as 179.8° apart, every heading reported silence, and the needle sat on top
   of London saying "nothing on this heading". It typechecked, built, and
   rendered a convincing dial. Seven lines of unit test afterwards, which
   should have come first.
2. **The obvious sort was the wrong sort.** Ordering a heading's stations by
   off-bearing makes their order depend on exactly where the needle sits, so
   nudging it one degree inside the same lobe renumbered the preset buttons
   under the visitor's hand. Distance is a property of the station, so preset
   3 stays preset 3.
3. **A ceiling hides the same way twice.** `page <= 8` in the coverage fetcher
   was the identical bug to `MAX_PAGES = 6` in the live route, in a different
   file, found only because the first one taught me the shape. Grep for the
   pattern, not the number.

Next:
The garage still reads only `env.clock` and `env.meridiem` — the dial is
honest now but the light is not: `env.daylight`, `env.isDark` and `env.phase`
are unread, so it is midnight at midday. R3F, so it needs a real window.

Risk:
Medium, and it is the garage. The world's primary control changed shape. The
audio engine, the globe and the drive are untouched below the tuning axis, and
every path was walked in a real window — but the 3D scene is R3F, so the
lighting around the dashboard is unverified from here as always.
