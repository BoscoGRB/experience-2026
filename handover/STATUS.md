# Handover — EGM Experience 2026

**Last updated:** 2026-07-29, end of session.

## Quick summary for whoever picks this up next

Everything below is committed and pushed to `origin/main` (latest commit
`313cafa`). Dev server and Firebase emulators were stopped at the end of
this session — see "Environment reference" at the bottom to restart them.

**Shipped this session:**
1. `react-router-dom` upgraded 6→7 (security fix), full real-flow retest, no
   breaking changes.
2. New Instagram-Story-style viewer for Home's "What to expect" cards, with
   3 Day 1 items seeded with placeholder content.
3. Cleared up a pincode/language test-data mix-up (not a bug) and added a
   go-live data-verification reminder.
4. The "A Minute to Wind Down" meditation screen is **finished** — real
   categorized YouTube content, thumbnails, ad-warning dialog, all 4
   languages. Task #7 is done.

**Still open / not started** (see full section near the bottom): Task #6
(Issy AI content Q&A), Task #8 (My EGM recap screen), Task #10 (language
switcher visibility — not currently reproducing, cause unconfirmed, could
recur).

---

## 1. react-router-dom v6 → v7 upgrade

Commit `6dad2d1`. Prompted by two Snyk findings on `react-router-dom@6.30.4`
(High: open redirect; Medium: SSR/hydration reflection — confirmed
inapplicable, this app is client-side-rendered only, no `hydrateRoot`/SSR
anywhere).

- Checked every `react-router-dom` import across the app (10 files) —
  exclusively "declarative mode" API (`BrowserRouter`, `Routes`, `Route`,
  `Navigate`, `Link`, `NavLink`, `useNavigate`, `useParams`,
  `useSearchParams`), which v7 kept fully backward compatible. Zero code
  changes needed beyond the version bump.
- Clean `tsc -b` and `npm run build` after the upgrade.
- Also found (not part of the original ask) a High-severity `npm audit`
  finding on `react-router` itself (RSC Mode CSRF Bypass, GHSA-qwww-vcr4-c8h2).
  Confirmed via the advisory text it only affects apps using the unstable
  RSC APIs, which this app doesn't use anywhere — informational only, no
  action taken. Fixing it for real would require react-router 8.3+, which
  needs React ≥19.2.7 — out of scope.
- Real end-to-end retest (not just automated): full sign-out → pincode →
  Visit Pass → Enter my day → Home cycle, repeated for Dutch (1003) and
  English (1001) members, plus per-day agenda locking/routing
  (`/session/:id`, Day Planning, catch-all redirect) — all confirmed working
  under v7.

---

## 2. Story viewer for "What to expect" cards

Commit `db6d23c`. Tapping a Home "What to expect" card that has story
content now opens a full-screen, Instagram-Story-style overlay instead of
going straight to Session Detail.

**Mechanism:**
- Full-screen dark overlay (`position: fixed`, `z-index: 1000`), segmented
  progress bar at the top (one segment per slide, animates left-to-right,
  auto-advances on completion via the CSS `animationend` event).
- Two slide types: `image` (full-bleed photo) and `text` (centered caption
  on the app's brand gradient).
- Tap right half → next slide (or close, if on the last slide); tap left
  half → previous slide. Subtle chevron hints at both edges.
- Close via the "✕" button, Escape key, or swipe-down (all verified).
- Auto-advance duration: 5s for images; for text, scales with caption length
  (`clamp(4s, 55ms × characters, 10s)`).

**Data model:** each session doc (`functions/src/agenda.ts` /
`web/src/lib/agenda.ts`) now has an optional `story: StorySlide[]` field —
`{type:"image", url, alt}` or `{type:"text", body}`. Defaults to `[]` for
items without story content, which fall back to the old "link to Session
Detail" behavior. Authored the same way as the rest of the agenda:
`functions/scripts/agenda-draft.json` → `npm run seed:agenda`.

**Seeded for testing:** 3 Day 1 items ("Arrival ISS HQ NL", "Welcome — ISS HQ
NL Facility Team", "Short tour ISS HQ NL") each have 2–3 placeholder slides
(a clearly-labeled placeholder SVG at
`web/public/placeholders/story-placeholder.svg`, and "Story content coming
soon" text slides). Real photos/captions for these — and for every other
agenda item — still need to be authored before go-live; nothing else has
story content yet.

**Reminder for next time backend code changes:** the Functions emulator
runs compiled `lib/index.js`, not the TypeScript source directly. Editing
`functions/src/*.ts` needs `npm run build` in `functions/` before the
emulator picks it up — this bit us once this session (a crash from a
missing `story` field until rebuilt).

---

## 3. Pincode/language mapping — was a test-data mix-up, not a bug

Not shipped as a code change — this is a documentation/testing-process fix.
A report that "pincode 1004 (assumed Danish) shows the NL/EN switcher
instead of DA/EN" was traced end-to-end (live Firestore data, not just
source) and confirmed correct: `member-04` really is seeded with
`language: "nl"`. There are **two** Dutch dummy members (1003 and 1004);
the real Danish one is **1005**.

**Pincode → language mapping** (`functions/scripts/seedMembers.ts`):

| Pincode | Member doc | Language |
|---|---|---|
| 1001 | member-01 | `en` |
| 1002 | member-02 | `en` |
| 1003 | member-03 | `nl` |
| 1004 | member-04 | `nl` |
| 1005 | member-05 | `da` |
| 1006 | member-06 | `no` |

**⚠ Reminder for go-live data:** this is all placeholder/dummy data, and two
members currently sharing `language: "nl"` is exactly the kind of duplicate
that could hide a real mistake later (e.g. a real member's `language` field
left as `"nl"` or copy-pasted from another member). **Before the event,
explicitly verify each of the 6 real members' `language` field in Firestore
matches their actual assigned language** — don't just eyeball that the app
renders *something* plausible.

---

## 4. Task #10 — Language switcher visibility (OPEN, not reproducing)

**Status: NOT reproducing as of 2026-07-29, but root cause is UNCONFIRMED —
do not call this "fixed."** No code change and no explanation was found
that would account for the switcher going from invisible to visible. It
could recur.

### What happened
Originally reported by the user (real browser — a corporate/managed Chrome
profile, and separately a fresh Incognito window): after signing in and
reaching Home, the language switcher pill next to the theme toggle simply
didn't appear. Every automated check on Claude's side (Firestore data,
served bundle contents, screenshots via dummy-token links and the full real
click-through flow) always showed it working correctly — a genuine,
unexplained contradiction between environments. **The DevTools joint
debugging session that was planned to resolve this has still never actually
happened.**

Later the same day, while investigating the unrelated pincode/language
report above, the user retested in **the same real browser/profile** that
had originally failed, and the switcher displayed correctly for pincodes
1003, 1004, and 1005, in a fresh continuous session. Nothing known changed
to explain it — no relevant code was touched between the original failure
and this retest (the only code change in that window was the react-router
upgrade, which doesn't touch language/header rendering, and was otherwise
re-verified not to affect anything else).

### Leading hypothesis (still unconfirmed)
A corporate endpoint-security/DLP agent or admin-forced browser extension
interfering with rendering — these can operate inside Incognito too, since
they typically sit below the storage/cache layer Incognito clears. If
that's right, intermittent interference would be consistent with "broken,
then not, for no code reason." Still just a guess.

### If this recurs: go straight to DevTools debugging, don't re-investigate from scratch
This has been planned for two sessions now and still hasn't happened. Next
time the symptom shows up:
1. Get the dev server + emulators running (see Environment reference below).
2. Have the user open `localhost:5173/login` in their real browser, DevTools
   open (Console on "All levels", Network with "Preserve log" checked)
   **before** logging in.
3. Reproduce: pincode login → Visit Pass → "Enter my day" → Home.
4. Capture (screenshot/copy-paste): all Console messages (red/yellow
   especially, including anything from an extension), the `getToday`
   Network call's response body, and in Elements whether a language-switcher
   sibling element exists next to the theme-toggle button at all (missing
   vs. present-but-hidden — check computed `display`/`opacity`/`width`).
5. Also check `chrome://extensions` for anything enterprise/security-related,
   and whether "Allow in Incognito" is on for it.
6. If possible, try the same steps on a non-corporate browser/device as a
   comparison point.

**Relevant files:** `web/src/lib/LanguageContext.tsx` (`baseLang`/`lang`
derivation), `web/src/components/LanguageSwitcher.tsx` (the pill,
`showAllLanguages`/`variant` props), `web/src/components/ScreenHeader.tsx`
(`showLanguageSwitcher` prop, wires it in next to the theme toggle).

### Separate, already-fixed bug (don't conflate with the above)
While testing the real sign-in flow, a genuine race condition was found and
fixed in `web/src/lib/AuthContext.tsx`: signing out set `status` to
`"signed-out"`; on the next sign-in, nothing reset it away from that stale
value until the Firestore member-profile listener caught up, so
`RequireAuth` would silently bounce back to `/login` (via `replace`, so
invisible in browser history) even though sign-in had already succeeded.
Fixed by setting `status` to `"loading"` immediately on a non-null auth
user. Verified across multiple sign-out/sign-in cycles, including after the
router upgrade. **This fix is real and unrelated to the switcher-visibility
issue above — it does not explain it.**

---

## 5. "A Minute to Wind Down" — meditation screen (Task #7, DONE)

Commits `db6d23c`'s follow-up work is separate; this screen is commits
`313cafa` (finish + real content) plus the dialog wording tweak right after
it. Task #7 is complete.

**Renamed** from "Meditation" to "A Minute to Wind Down" (EN) / "Even Tot
Rust Komen" (NL) / "Et Øjeblik Til Ro" (DA) / "Et Øyeblikk Til Ro" (NO),
via the existing `gameNameMeditation` i18n key — updates everywhere it's
used (Games grid tile, screen header).

**Content** (`web/src/lib/meditationVideos.ts`): 4 categories, same 11 real
YouTube videos for every member regardless of language (only the category
labels and dialog copy are translated, not video titles):
- Morning/Night Yoga (3 videos)
- Morning Energy Music (2 videos)
- Calming Music (3 videos)
- Guided Meditation (3 videos)

Each shown as a card: thumbnail (`img.youtube.com/vi/{id}/hqdefault.jpg`,
no API key needed) + title, styled consistent with the app's existing card
system (rounded corners, soft shadow). Categories separated by heading +
divider.

**Ad warning dialog:** tapping any video opens a confirmation dialog before
anything plays — a plain sentence ("This opens a video hosted on
YouTube.") plus a visually distinct amber warning banner (soft yellow bg,
amber left border, dark-mode variant included) noting ads may play since no
YouTube Premium account is signed in, and that members can log into their
own Premium account on YouTube to watch ad-free. Cancel/Continue buttons;
only Continue embeds the video (`youtube-nocookie.com`, inline on the same
screen, with a "back to videos" link to return to the list).

All video IDs were extracted directly from the `youtu.be/...` URLs given
and verified live (correct thumbnails loading, correct video embedded on
Continue, correct title shown). No placeholder content remains on this
screen — it's real and ready.

---

## 6. Open / not started — for whoever picks this up next

- **Task #6 — Issy AI content Q&A.** Not started. The existing Issy chat
  (`web/src/components/IssyLogisticsChat.tsx`) is deterministic/logistics-only
  (next session, location, host) — no AI, no Claude API call wired up yet.
  This is the next big piece of unbuilt product work.
- **Task #8 — My EGM recap screen.** Not started at all — no screen, no
  route, no design direction discussed yet.
- **Task #10 — Language switcher visibility.** See section 4 above. Not
  reproducing right now, but explicitly *not* resolved — the DevTools
  debugging session is still the right next step if/when it recurs.
- **Story viewer content.** The mechanism (section 2) is done and tested,
  but only 3 Day 1 items have (placeholder) story content. Every other
  agenda item across all 3 days still needs real story slides authored
  (or intentionally left without any, which is a supported/graceful state).
- **Agenda content generally** is still marked `DRAFT/CONCEPT` in
  `agenda-draft.json` (see its `_status` field) — times/hosts, especially
  the Day 2 10:00 item, are flagged as likely to change.
- **Real member data.** All 6 members are still DUMMY placeholder data
  (pincodes 1001–1006). Before go-live: real names, real pincodes/tokens,
  and — per section 3 above — double-check each member's `language` field
  matches their actual language.

---

## Environment reference

Dev server and Firebase emulators were **stopped** at the end of this
session. To start them again:

```bash
# From the repo root, with Java on PATH (needed for the Firestore emulator):
JAVA_DIR=$(ls -d "/c/Program Files/Microsoft/jdk-"* | head -1)
export PATH="$JAVA_DIR/bin:$PATH"
export EVENT_START_OVERRIDE="<today's date>T00:00:00+02:00"   # e.g. 2026-07-30T00:00:00+02:00
export EVENT_END_OVERRIDE="<a week later>T18:00:00+02:00"
npx --yes firebase-tools emulators:start --only functions,firestore,auth --project sept-1e2g3m
```

Then, in `functions/`:

```bash
npm run build   # required after any functions/src/*.ts change — the
                 # emulator runs compiled lib/, not the TS source directly
npm run seed
npm run seed:agenda
```

Then start the Vite dev server (`web-dev` launch config, port 5173).

**Test member credentials (all DUMMY placeholder data):**

| Member | Language | Pincode | Token (for `?t=` URL) |
|---|---|---|---|
| member-01 | en | 1001 | DUMMY-TOKEN-AAA111 |
| member-02 | en | 1002 | DUMMY-TOKEN-BBB222 |
| member-03 | nl | 1003 | DUMMY-TOKEN-CCC333 |
| member-04 | nl | 1004 | DUMMY-TOKEN-DDD444 |
| member-05 | da | 1005 | DUMMY-TOKEN-EEE555 |
| member-06 | no | 1006 | DUMMY-TOKEN-FFF666 |

**Emulator-only debugging aids** (`functions/src/config.ts`, all guarded by
`FUNCTIONS_EMULATOR` so they never affect production):
- `EVENT_START_OVERRIDE` / `EVENT_END_OVERRIDE` — override the event window.
- `DAY_NUMBER_OVERRIDE` — force which day resolves as "today" (1/2/3).
- `NOW_OVERRIDE` — simulate a specific moment in time for anything using
  `now()` from `config.ts` (currently only `agenda.ts`'s `currentSessionId`).
