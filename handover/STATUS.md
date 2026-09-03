# Handover — EGM Experience 2026

**Last updated:** 2026-09-03 morning — ⚠ THE EVENT IS LIVE, currently
Day 3 (the final day). Real members are actively using production
right now. Any change from here on is a live edit affecting real
people in real time — verify fast, verify for real, don't speculate.

## Day 3 recap story — 21 real photos, LIVE IN PRODUCTION

**"We hope you had a great time!"** (Day 3's final story card) now has
**21 real recap photos as slides 2-22** (was a single-slide banner,
now a full 22-slide tappable story) — photos from the anniversary
celebration/boat dinner (Day 2 evening, 6 photos) plus a second batch
covering the EGM Q&A panel, the Amsterdam bike tour, Heineken group
photo, AR glasses demo, several ISS HQ NL boardroom/office moments,
and food spreads (15 photos). No captions, no specific order, per the
user. Sources were in `C:\Users\Natas\Downloads\alle_afbeeldingen\Day
3 recap fotos\`, processed the usual way (`sharp`, rotate + resize
1600px wide + jpeg q85).

**Pushed directly to production per explicit user instruction** (not
staging-first this time — the user asked for production directly,
given Day 3 was starting imminently). Verified thoroughly regardless:
direct Firestore check (22 slides, correct order), spot-checked image
assets (`200 image/jpeg`), and a full real click-through as the
TeamNL monitoring account on production itself — confirmed the card
is genuinely tappable (not stuck as a banner), opened the story
dialog, and paged all the way through to slide 22 correctly. Staging
synced to match afterward for consistency.

**If more recap photos arrive later today**: same pattern — process
with `sharp` into `web/public/stories/day-3-great-time/` continuing
the numbering from `23-...`, append to the `slides` array in
`agenda-draft.json`, rebuild+deploy+reseed. Ask the user whether they
want staging-first or straight to production this time, since they've
asked for both at different points this session — don't assume either
default.

**Live correction, same day**: Day 2's first session, "Departure from
hotel — Taxi", moved **08:00 → 07:45** per the user (a real schedule
change relayed to them). Given this is a pure Firestore data change
(session `time` field only — no hosting/functions/JS involved, the
exact same `seed:agenda` path used successfully throughout this whole
project) and time-critical (needed before tomorrow morning, event
already live), **pushed directly to production rather than
staging-first** — a deliberate, reasoned exception to this session's
usual staging-first pattern (which exists for higher-risk visual/
layout changes, not a single well-tested data field). Verified two
ways: direct Firestore read on `sessions/day-2-item-01`
(`startTime: 2026-09-02T05:45:00.000Z` UTC = 07:45 CEST, correct), and
— more importantly — a live `getToday` call as the `member-team-nl`
(TeamNL) monitoring account confirming **today's real Day-1 members
already see the corrected 07:45 in their "tomorrow" teaser
(`nextDayPreview`)** right now, not just in the raw data. Used TeamNL
specifically for this live check, not a real attendee's own
credentials, since they may be actively using the app right now.
Staging synced to match afterward (not urgent, just consistency).

**Standing note for any further live-event session**: TeamNL
(`member-team-nl`, pincode `9188`) is the correct account for any
live spot-check during the actual event — never log in as one of the
8 real attendees for testing purposes while the event is live.

---

## Pre-event handover (everything below predates 2026-09-01)

**Last updated:** 2026-08-25, mid production push (step 1 of the
runbook below just completed).

## ⚠⚠ PRODUCTION PUSH IN PROGRESS — step 1 done, resume at step 2

**Step 1 (member changes) is done and verified**, with one real
surprise along the way worth knowing before continuing:

- **`sept-1e2g3m`'s Firestore was found completely empty** when this
  step started — not just no DUMMY members, *zero collections at all*.
  This contradicts older prose further down this doc claiming the 5
  (later 8) real members were already seeded there in earlier sessions;
  that claim was wrong/stale, whatever it referred to never actually
  landed in this project's Firestore or was cleared at some point. Not
  investigated further since it's moot now (see below) — just don't
  trust older "already seeded in dev project" claims below this line
  without re-verifying.
- **Firebase Authentication had never been enabled/initialized for
  `sept-1e2g3m`** — `auth.deleteUser()`/`auth.createUser()` both failed
  with `auth/configuration-not-found` (the standard error for a
  project whose Auth service was never initialized via console). The
  production service account key **cannot** fix this itself — it's
  scoped to Admin SDK data operations, not project configuration
  (confirmed: it also gets a 403 trying to just *read* service-
  enablement status). **Fixed by the user**, manually, in Firebase
  Console → Authentication → "Get started" — no sign-in provider
  needed, this app only uses `signInWithCustomToken`, which just needs
  the Auth service to exist. If a *fresh* project ever needs this
  again: same fix, same one click, no provider toggle required.
- With Auth enabled, reran cleanly. New script
  `functions/scripts/removeDummyMembers.ts` (also added as
  `npm run remove:dummy-members` in `functions/package.json`) deletes
  `member-01`..`member-06`'s Firestore doc + Auth user each — ran
  against production, no-op since nothing existed there yet (Firestore
  was empty, confirmed above), safe/idempotent if ever needed again.
  Then `npm run seed:members` (with
  `GOOGLE_APPLICATION_CREDENTIALS=./production-service-account.json
  FIREBASE_PROJECT_ID=sept-1e2g3m`) seeded the 8 real members + TeamNL.
  **Verified directly against both Firestore and Auth**: exactly 9
  entries in each (`member-kasper`, `member-mads`, `member-troels`,
  `member-carl-frederik`, `member-liz`, `member-peter`, `member-maria`,
  `member-maciej`, `member-team-nl`), matching in both places, zero
  dummies, zero leftovers.
- `removeDummyMembers.ts` and the `package.json` script entry are new
  source files — commit these along with this doc update.

**Step 2 (seed the agenda) is also done and verified.** Ran
`npm run seed:agenda` against production with the same env vars —
completed cleanly, no gotchas this time (Auth being enabled fixed the
underlying issue, this step doesn't touch Auth anyway). Verified
directly against Firestore: 3 `days`, 37 `sessions`, 12 `storyCards`,
matching the seed script's own console output exactly.

**Step 3 (build + deploy hosting) is also done and verified.** Before
building, confirmed the production bundle actually embeds
`sept-1e2g3m` (grepped the built JS, no `egm-experience-staging`
references) — `.env.production` picked up correctly. Deployed to the
`hosting:production` target; `https://egm-experience-2026.web.app`
now returns `200` with the correct `<title>EGM Experience</title>`
(was "Site Not Found" before this). Login not yet tested (that's step
6, after functions/rules are deployed) — right now it'll just show the
login screen, nothing behind it works yet.

**Steps 4-6 are also done and verified — the production push's core
technical work is complete.** Full detail:

- **Step 4 (Firestore rules)**: deployed cleanly, no issues.
- **Step 5 (functions — genuine first deploy)**: hit **two new gotchas
  not previously documented anywhere in this file** — worth knowing if
  a fresh project is ever set up again:
  - **The project must be on the Blaze (pay-as-you-go) plan.** Spark
    (free) blocks `cloudbuild.googleapis.com`, which Cloud Functions
    deploy needs — the CLI fails with an explicit "must be on the
    Blaze plan" error and a console upgrade link. This is a
    console-only, billing-related action — the user did it manually.
    Still effectively free at this app's scale (small user base, low
    traffic), it only bills past Spark's free tier.
  - **`firebase functions:artifacts:setpolicy` needs an explicit
    `--location`** — it defaults to `us-central1`, but this app
    deploys to `europe-west4`; without the flag it fails claiming the
    Artifact Registry repo doesn't exist. Fixed by running
    `firebase functions:artifacts:setpolicy --location europe-west4
    --project sept-1e2g3m` (1-day image retention, same as the
    default). Run this once per project after any first functions
    deploy, or a small monthly storage cost accumulates from unpruned
    container images.
  - After that, all 3 functions (`ping`, `login`, `getToday`) deployed
    successfully to `europe-west4`, confirmed via
    `firebase functions:list`.
- **The known IAM gotcha (Service Account Token Creator) did occur,
  exactly as predicted** — first real login attempt failed with the
  misleading "That link or pincode isn't valid," root cause confirmed
  via Cloud Functions logs as `iam.serviceAccounts.signBlob` denied on
  `641405073977-compute@developer.gserviceaccount.com`. **Fixed by the
  user** via Cloud Console IAM → Grant Access → that service account →
  role "Service Account Token Creator" (the account had *no* prior
  role bindings at all, so it didn't appear as an existing row to
  edit — had to be added fresh via "Grant access", not found via
  search on the IAM page).
- **New gotcha for next time**: `firebase functions:log` had a real
  multi-minute indexing lag for this 2nd-gen deploy — after the IAM
  fix, retries kept showing only the *old* pre-fix error in the CLI
  log output, which looked like the fix hadn't taken effect. It had —
  confirmed by calling the function's HTTPS endpoint directly via
  `fetch` from the browser console, which returned a real signed
  custom token immediately. If a fix seems like it "isn't working" via
  `firebase functions:log` right after an IAM change, don't trust it —
  test the actual behavior directly instead of waiting on log
  propagation.
- **Step 6 (real login verification) — done, on a fresh browser tab**
  (an earlier tab's console still showed the pre-fix 500/error,
  another logging-lag-shaped red herring — a brand new tab confirmed
  the real current state cleanly): logged in with Kasper's actual
  pincode (`2385`). Reached Visit Pass correctly — real name
  ("Kasper"), real language (Danish: "Godmorgen, Kasper..."), correct
  countdown to the real Sept 1-3 event dates. **Home/Day Planning/story
  cards were not reachable** — this is *correct*, not a bug: today's
  real date (Aug 25) is before `EVENT_START` (Sept 1), and production
  intentionally has no `NOW_OVERRIDE`/`EVENT_START_OVERRIDE` unlike
  staging, so the countdown-only phase is exactly the honest
  server-side gating working as designed. Sign-out tested and works
  (back to a clean pincode screen). Also confirmed: `X-Robots-Tag:
  noindex, nofollow` present, HSTS present
  (`Strict-Transport-Security: max-age=31556926; includeSubDomains;
  preload`), both automatic as expected.

**Step 7 drafted in `handover/member-instructions.md`, then actually
sent — but only to the user's own inbox, not to any real attendee.**
The user clarified the plan: they will personally distribute
credentials to the 8 real members themselves, not this AI. Per
explicit request in chat, emailed the 8 ready-to-copy per-member
messages (name/link/pincode already filled in, English-only) plus
TeamNL's raw credentials to **nataschagravenbeek@gmail.com** — the
user's own address, confirmed via chat context, not a third party —
satisfying the "explicit permission, sent to the user" bar, distinct
from actually notifying a real attendee (still hasn't happened, still
entirely the user's own next step, in their own hands from here).
Gmail message id `1a039f8fca36fab0`. **This closes out step 7 from
this AI's side** — nothing more to draft or send; whether/when the
user forwards these onward is now outside this project's scope to
track here.

**Day 3 content plan clarified, same conversation — Day 3 is
considered finished for now, not a gap.** The user will take photos
*during* the real Day 1 and Day 2 (i.e., during the actual Sept 1-2
event), then add those to Day 3 afterward so members can look back on
the whole 3-day event on its last day — a deliberate post-event
addition, not missing pre-event content. So "Day 3 finished" currently
means: finished for what's addable *before* the event; more will be
added *during* it, same incremental pattern as everything else this
session (edit `agenda-draft.json`, rebuild+deploy, reseed — no new
mechanism needed).

**Also clarified: only 1 more photo is coming (not 2)** — the one
already added as "Meet the Champions" slide 5
(`day-1-champions/05-team-operations-performance.jpg`) was the first
of the 2 originally mentioned; the second arrives tomorrow
(2026-08-26). **Not yet confirmed which story it belongs to** — a
fresh session should ask rather than assume it's automatically another
"Meet the Champions" slide, given the mid-session correction earlier
today about standalone-card vs. append-to-existing-story.

**Resolved 2026-08-26: that 2nd photo arrived and was added.** This
time asked which story it belonged to rather than assuming (per the
lesson above) — the user specified "Welcome to ISS HQ NL"
(`day-1-item-02`/`day-1-start-01`), as slide 5 of what becomes 6 total
(their counting excludes the technical duplicate-cover-slide entry —
see the `isBannerOnly`/cover-exclusion mechanism note earlier in this
doc; the raw Firestore array has 7 entries, 6 "browsable" ones from
the user's perspective). Real photo of Loubna at the espresso machine,
source `C:\Users\Natas\Downloads\alle_afbeeldingen\Story 1\foto
1.3.1.jpeg`, processed the same way as the previous photo (`sharp`,
rotate + resize to 1600px wide + jpeg q85, no `.trim()` — real photo,
not an AI banner). Saved as
`web/public/stories/day-1-item-02/05-loubna.jpg`; the old
`05-celebration.jpg` was renamed to `06-celebration.jpg` to keep the
folder's sequential numbering meaningful after the insert. Caption
("Meet Loubna" / the barista blurb) supplied verbatim by the user.

**This time followed the user's own explicit "staging first, approve,
then production" instruction as two distinct steps** rather than
deploying both immediately: built+deployed+reseeded staging, verified
via direct Firestore check *and* a real click-through (opened the
actual story dialog, paged to slide 5, confirmed image+caption,
confirmed slide 6 is still "Let the fun begin!" right after) — then
paused for the user's explicit "approved" before touching production.
Production done the same way afterward (rebuilt in the correct mode
this time, learned from the earlier mistake), verified via Firestore
(7 raw entries, same order as staging) + a direct asset fetch
confirming the image byte-matches the local file. **Both projects now
fully consistent, this session's content work is done.**

This file contains the same real credentials already committed in the
table above — committed to the (private) repo following that same
existing precedent, not gitignored.

**This closes out the production push runbook** — all 7 steps are now
either done or (step 7) drafted and awaiting the user's go-ahead to
actually distribute anything.

**Post-push fix, same day:** the user, testing production as TeamNL,
saw the Visit Pass greeting say "Your day at ISS is ready" while still
in the countdown phase — flagged as looking wrong. **Investigated: not
a bug in the date-gating** (confirmed via a live TeamNL login that the
countdown timer itself was present and correctly counting down to
Sept 1-3, right below that greeting line — the screenshot the user
saw was just cropped above it). It *was* a real, pre-existing copy
issue though: `visitPassGreeting` was a single static string shown in
both phases, never phase-conditional, present since the original Visit
Pass design (predates this session) — same in every language, not
Netherlands-specific.

**Fixed**: added a new `visitPassGreetingCountdown` i18n key ("Are you
ready, {firstName}?") in all 6 languages
(`web/src/i18n/{en,nl,da,no,fi,pl}.json`), and `VisitPass.tsx` now
picks between it and the existing `visitPassGreeting` based on
`isCountdown`. Machine-translated like the rest of this app's non-en
copy (same caveat, not native-reviewed) — Polish uses
"gotowy/gotowa" to sidestep the gendered-adjective issue rather than
guess a member's gender. Built, deployed to `hosting:production`
(client-only change, no functions/rules touch needed), and verified
live on a fresh tab logged in as TeamNL: Dutch shows "Ben je klaar,
TeamNL?", English shows "Are you ready, TeamNL?", both immediately
followed by the still-correct countdown timer.

**Immediate follow-up, same day — the user (a native Dutch speaker)
caught that the machine translation itself was subtly off:** "Ben je
klaar" is a literal rendering, the natural Dutch is "Ben je er klaar
voor?" — exactly the kind of thing this app's "not verified by a
native speaker" caveat exists for, and exactly why real-device/
real-language testing matters, not just that a translation key
resolves. Rather than trying to get all 5 non-English translations
native-quality (fi/pl in particular have nobody to check them),
**the user's call: this one line stays English for everyone during
countdown**, regardless of `lang` — every other string on the page
(eyebrow, countdown label, date range, sign-out button, etc.) still
renders in the member's real language, unchanged. Implemented in
`VisitPass.tsx` by forcing `t("en", ...)` for just this string when
`isCountdown` is true (see the inline comment there for why); removed
the now-unused `visitPassGreetingCountdown` translations from
`nl/da/no/fi/pl.json` (kept in `en.json`, now used for everyone, not
just English-language members). Deployed to `hosting:production`
again, verified live as TeamNL with language set to Dutch: "Are you
ready, TeamNL?" now renders in English while "JOUW PERSOONLIJKE
TOEGANGSPAS"/"WE BEGINNEN OVER..."/"Uitloggen" stay Dutch, exactly as
intended. **Real gotcha hit during this verification** (matches a
known recurring issue flagged elsewhere in this doc): a fresh browser
tab initially still loaded the *first* deploy's JS bundle
(`index-CP2G9nje.js`, from step 3, two deploys ago) despite being
freshly opened and freshly logged in — confirmed by checking
`document.scripts` directly. A `?_cb=` cache-busting query string
forced the correct latest bundle
(`index-DUzl7QaT.js`) to load, after which the fix verified correctly.
If a just-deployed change doesn't seem live, don't trust a normal
reload — check the actual loaded bundle hash first.

**New story card added, same day: "Meet the Operations Performance
team", Day 1 / start category.** First of what the user says will be
a 3-photo set (this is slide 1 of what will likely become one
multi-slide story, not 3 separate cards) — sourced from
`C:\Users\Natas\Downloads\alle_afbeeldingen\Story 5\Team Operations
Performance 1.jpeg`, a real photo (ISS Operations Performance team,
office celebration with an ISS trophy). That folder also had 4 other
files (`Story_5_1.jpg`, `Story_5_2.jpg`, `Story_5.png`, `Story_5_3.png`)
from an earlier session — those turned out to be leftovers already
used to build the existing "Meet the Champions" card (the `.png`
matched its banner exactly), not part of this new card; only "Team
Operations Performance 1.jpeg" was used here.

Processed with `sharp` (rotate to fix EXIF orientation, resize to
1600px wide preserving aspect ratio, jpeg quality 85 — no `.trim()`
needed, this is a real photo not an AI banner) into
`web/public/stories/day-1-operations-performance/01-cover-team.jpg`.
Added as `day-1-start-05` in `agenda-draft.json`, positioned right
after "Townhall Time!" and before "Meet the Champions" (mid).
Currently single-slide, so it renders as a non-interactive banner tile
(same `isBannerOnly` mechanism as "Update") until slide 2/3 arrive —
when they do, append them to this same card's `slides` array rather
than creating new cards, per the user's "photo 1 of 3" framing.
Title translated into nl/da/no (not fi/pl, matching every other story
card's existing pattern — this is a longer/lower-visibility string
than the Visit Pass greeting, not the same "keep it English" case from
[[feedback_translation_quality]]).

**Deployed staging first, verified, then production** — the agreed
pattern for all future content changes even though the main push is
done. Verified staging via a direct `getToday` API call (not just the
rendered page) confirming the card's exact position/unlock state in
the full `storyCategories` response, then confirmed in the actual DOM
that the right image loads at the right grid position with the same
CSS classes as every working card. Also verified in production
Firestore directly and confirmed the image asset itself returns `200
image/jpeg` from `egm-experience-2026.web.app`.

**Real mistake made and caught mid-deploy, worth remembering**: after
building for staging (`vite build --mode staging`) and deploying
`hosting:staging`, immediately ran `hosting:production` deploy
*without rebuilding in production mode first* — this pushed the
staging-configured bundle (wrong Firebase project embedded) to the
production hosting site for a few minutes. Caught immediately by
grepping the deployed bundle for the project ID before considering the
production deploy done (a check that should happen on **every**
hosting deploy from now on, not just the first one per session) —
fixed by rebuilding with `--mode production` and redeploying. No
member-facing impact expected (nothing was shared with real users
yet), but this is exactly the kind of mistake that would be dangerous
once real credentials are in real hands — **always rebuild in the
correct mode immediately before each hosting deploy, never reuse a
`dist/` folder built for a different target.**

**Immediate correction, same day — the user clarified this was meant
as an additional slide on the existing "Meet the Champions" card, not
a new standalone card.** The photo was moved from its own
`day-1-operations-performance/` folder into
`web/public/stories/day-1-champions/05-team-operations-performance.jpg`
(matching that folder's existing numbering), the standalone
`day-1-start-05` entry was removed from `agenda-draft.json` entirely,
and a 5th slide was appended to "Meet the Champions" instead — with
caption heading "Meet the Operations Performance team", matching the
exact pattern its 3 existing per-team slides already used ("Meet the
P&C team", "Meet the Finance & IT team", "Meet the IT team"). Rebuilt
+ redeployed hosting and reseeded the agenda on **staging first**
(this time correctly rebuilding in the right mode before each deploy),
verified two ways — direct Firestore check (5 slides, correct order,
old standalone doc gone, 12 total story cards restored) and a real
click-through in the browser opening the actual story dialog and
paging to slide 5, confirming both the image and caption render
correctly — then repeated the same for **production**, verified the
same way via Firestore + direct image-asset fetch (`200 image/jpeg`,
correct byte size). The old now-unused `/stories/day-1-operations-
performance/...` URL still returns `200` on both — turned out to be a
false alarm, it's Firebase Hosting's SPA catch-all serving `index.html`
(confirmed via `Content-Type: text/html`), not a genuinely leftover
asset; nothing links to that path anymore.

## Production push runbook (steps 2-7 remaining)

**Green light received 2026-08-25:** native-speaker translation review
explicitly **not required** (user's decision — don't re-raise it as a
blocker). Day 3's remaining story content arrives **Sept 2** from the
user — doesn't block the push, gets added afterward the same way every
other day's content has been added all session (edit
`agenda-draft.json`, rebuild+deploy hosting if new images, re-seed
agenda) — that's a normal content update against a live project, not
a redeploy. **The user has said to start the production push.**

**Everything below is prepped and ready, nothing more to set up:**
- `functions/production-service-account.json` — real key for
  `sept-1e2g3m`, gitignored, confirmed valid.
- Hosting site **`egm-experience-2026`** reserved under `sept-1e2g3m`
  (so the URL never shows the ugly project ID) — `firebase.json`'s
  `hosting` is now an **array** with `"production"`/`"staging"`
  targets; **deploy commands need the target suffix now**:
  `firebase deploy --only hosting:production --project sept-1e2g3m`.
  Plain `--only hosting` no longer resolves to a single site.
- **`web/.env.production`** created this session (gitignored) with the
  real Firebase Web SDK config for `sept-1e2g3m` — needed a Web app to
  be registered first (none existed; this project has genuinely never
  been used for this app before, same story as Cloud Functions below).
  Build production with `npx vite build --mode production` from
  `web/` (loads this file automatically via Vite's mode convention).
- Member-change source code (DUMMY removal, `TeamNL` monitoring
  account) is ready in `functions/scripts/seedMembers.ts` — **not yet
  applied to the live project**, deliberately held until now.

**⚠ Known gotcha, expect it:** Cloud Functions has **never been
deployed to `sept-1e2g3m`** (confirmed via a `SERVICE_DISABLED` error
earlier this session) — this will be a genuine first deploy. Expect
Google to auto-enable a few APIs during the functions deploy, and
possibly the same "Service Account Token Creator" IAM gotcha staging
hit (custom-token minting silently fails, client shows a misleading
"invalid pincode" — fix is granting that role, in the IAM console, to
the default compute service account:
`641405073977-compute@developer.gserviceaccount.com`). Don't panic if
login fails the first time — this exact failure mode, and its fix, are
already documented in detail in section 6 below.

**Recommended order for the actual push (check with the user before
each irreversible step, per this project's own standing instructions —
particularly before deleting the dummy accounts and before ever
sharing real credentials/the real link with the 8 attendees):**

1. ✅ **Apply member changes for real — DONE**, see the top of this
   doc for the full detail (Auth had to be enabled first, Firestore
   turned out to be empty going in). 9 members verified in both
   Firestore and Auth on `sept-1e2g3m`.
2. ✅ **Seed the agenda — DONE**, see the top of this doc. 3 days, 37
   sessions, 12 story cards verified in production Firestore.
3. ✅ **Build + deploy hosting — DONE**, see the top of this doc.
   `egm-experience-2026.web.app` is live (200, correct title).
4. ✅ **Deploy Firestore rules — DONE**, clean deploy, no issues.
5. ✅ **Deploy functions — DONE**, the real first deploy. Hit the
   predicted IAM gotcha plus two new ones (Blaze plan requirement,
   `artifacts:setpolicy` region flag) — see the top of this doc for
   full detail. All 3 functions live in `europe-west4`.
6. ✅ **Verify a real login — DONE.** Logged in as Kasper (`2385`),
   reached Visit Pass with correct name/language/countdown, sign-out
   works, `noindex`/HSTS both present. Home/Day Planning/story cards
   correctly not reachable yet (today precedes real `EVENT_START`,
   exactly as designed) — see the top of this doc.
7. **Only after all of that passes** does this become "item 10" —
   writing real member login / "add to home screen" instructions,
   which itself needs the user's explicit go-ahead before anyone
   outside this project actually receives a link or pincode.
   **← we are here now, all technical work above is complete.**

**Also still true, not blockers, just remember them:** Peter/Maria/
Maciej's Walk-the-Floor rotation content itself (the *stops* the other
5 members see, not the P/M/M simplification) was never sanity-checked
against real room capacity — low risk now since P/M/M no longer see
a rotation at all, but the other 5's rotation is still AI-arranged,
never validated. `fi`/`pl` **story caption** translations (as opposed
to agenda session titles, which are now done) were never explicitly
requested — only session titles were in scope this pass.

---

## 2026-08-25 session, continued yet further — Walk the Floor simplified, fi/pl agenda titles, several quick decisions

**Peter/Maria/Maciej's Day 1 Walk the Floor changed, per the user:**
they no longer see the personalized 7-stop rotation at all. Excluded
(both `member-*` dev IDs and `staging-*` IDs) from the 14:15
"Personalized Walk the Floor", the 15:50 "Short break", and the 16:05
"Continue" entries; instead see one new plain session, **"Walk the
floor"** at 14:15, excluded for everyone else (the 5 real members +
the 4 generic staging dummies). No explicit end time is set — this app
never shows end times for top-level sessions, only start times
(sessions are sorted by `startTime` and array position doesn't matter)
— so it implicitly ends at 17:15 when "To hotel" starts next, exactly
the same pattern every other session in this app already uses.
Verified via the local emulator with real logins as Maria (fi), Maciej
(pl), and Kasper (da, unaffected control) — Maria/Maciej each see
exactly one "Walk the floor" block with no personalized breakdown,
Kasper's full 3-part flow is untouched.

**Finnish and Polish agenda title translations added — all 37 session
titles + the 3 day titles**, closing the fi/pl gap that previously
fell back to English (agenda content, not the app's static UI
dictionaries, which were already fully translated into all 6
languages). Same machine-translation caveat as the existing nl/da/no:
not verified by a native speaker. Verified rendering correctly (no
encoding issues) for both Maria (fi) and Maciej (pl) locally, and for
Maria on live staging (Day 3, since staging's "today" is still pinned
there — no in-app way to browse Day 1 as history from Day Planning
was found, so Day 1's specific fi/pl text wasn't re-checked live on
staging, only locally, which is sufficient).

**Staging re-seeded** with both changes (`day-1-item-11 — 14:15 Walk
the floor` now exists there too). **`sept-1e2g3m`/production
untouched** — same "hold until the full push" stance as everything
else this session.

**Several quick decisions/answers this round, no code needed:**
- **"My EGM recap" screen** — resolved. It's not a separate screen;
  it's meant to be the last story card on Day 3. Not a gap, just
  content the user hasn't sent yet (same bucket as the rest of Day 3's
  story content).
- **Repo staying on personal GitHub** — confirmed, no migration to an
  ISS-owned org needed.
- **"Can we test in production before real people see it?"** —
  answered: yes. A Firebase Hosting URL isn't discoverable unless
  shared; the plan is to deploy quietly to `egm-experience-2026` and
  verify a real login end-to-end ourselves before ever sharing that
  link with the 8 real attendees.

---

## 2026-08-25 session, continued further — custom Hosting site (⚠ deploy commands changed)

**The user doesn't like `sept-1e2g3m` showing up in the app's URL** once
production goes live. Fixed with a Firebase Hosting feature, not a
project rename (project IDs can never be renamed): created a second
Hosting site, **`egm-experience-2026`**, under the `sept-1e2g3m`
project. Its URL will be `https://egm-experience-2026.web.app` — the
default `sept-1e2g3m.web.app` site still exists (Firebase never lets
you delete/rename the default site) but is deliberately never deployed
to or shared, so nobody ever sees it.

**⚠ This changes the hosting deploy command syntax for BOTH projects,
not just production** — `firebase.json`'s `hosting` key is now an
**array** of two targeted configs (`"production"` → `sept-1e2g3m`'s new
`egm-experience-2026` site, `"staging"` → `egm-experience-staging`'s own
default site, registered as a target too so both projects can share one
`firebase.json`). Plain `--only hosting` no longer resolves to a single
implicit site — every hosting deploy from now on needs the target
suffix:
```
firebase deploy --only hosting:production --project sept-1e2g3m
firebase deploy --only hosting:staging --project egm-experience-staging
```
(functions/firestore-rules deploy commands are unaffected — only
hosting has targets now.) **Verified:** redeployed staging under
`hosting:staging` successfully to the same URL, no regression; confirmed
`egm-experience-2026.web.app` resolves (site reserved) but shows
"Site Not Found" (nothing deployed there yet) — correct, matches the
user's decision to hold the actual production push. See `.firebaserc`
for the full target mapping if this needs touching again.

**Not yet done:** actually deploying the app *to* `egm-experience-2026`
— that only happens as part of the real production push (item 9),
same as everything else that's been deliberately held.

---

## 2026-08-25 session, continued — pre-production cleanup started

Same day as the section below, picked back up after a short break.
Started item 7 (pre-production cleanup) from the 2026-08-24 todo list:

- **DUMMY test members removed** from `functions/scripts/seedMembers.ts`
  — the 6 `DUMMY_MEMBERS` (member-01 through member-06) are gone from
  source; `ALL_MEMBERS`/`DUMMY_MEMBERS` indirection removed too, the
  script now just seeds `REAL_MEMBERS` directly.
- **New shared monitoring account added: `member-team-nl`**, display
  name **"TeamNL"** (one word — deliberately chosen after testing showed
  the app's greeting logic splits names on spaces and only shows the
  first word, e.g. "Team NL" would have greeted as just "Team"; "TeamNL"
  avoids that), language `nl`, pincode `9188`, full member-level access
  (no `excludeMembers` reduction) — confirmed with the user this account
  needs the exact same access/view as a real member, nothing reduced.
  Token: `5mfp9HYDPHxsIkS2ZT7M8Kb5` (not secret-critical like a real
  member's, but treat normally anyway).
- **Verified via the local Firebase emulator**, not staging (this is
  dev/production member data, doesn't belong on staging): fresh seed
  produces exactly 9 members (8 real + TeamNL, zero dummies), TeamNL
  logs in with pincode `9188`, visit pass shows "TeamNL" both in the
  card and in the (previously-truncating) greeting, language is
  genuinely Dutch (`Goedemorgen...`).
- **⚠ Deliberately NOT applied to the real `sept-1e2g3m` project —
  both open questions now resolved, both land on "wait":**
  - Language fields: user checked and **confirmed correct** (Kasper/
    Mads/Troels/Peter = da, Carl-Frederik = no, Liz = en, Maria = fi,
    Maciej = pl) — no code change needed, `seedMembers.ts` already had
    these right.
  - Applying the member changes to production: user said **hold until
    the full production push**, not now. So the actual DUMMY members
    (and their Firebase Auth users) are still live in `sept-1e2g3m`
    as of this update — everything above is source-code-only,
    emulator-verified, deliberately not yet run against production.
    Remember when the push does happen: `seedMembers.ts` only
    adds/updates entries in its list, it does **not** delete Firestore
    docs or Auth users for entries removed from the list, so actually
    removing the 6 old dummy accounts needs an explicit delete step
    (Firestore doc delete + `auth.deleteUser()` for each of member-01
    through member-06) run alongside the updated seed, not just
    re-running `npm run seed` alone.

**Item 7 (pre-production cleanup) is effectively done/decided** — both
sub-items resolved, the only remaining action is applying it to
production, which is intentionally deferred to item 9 (the push
itself). Item 8 (Dutch monitoring account) is also done, built as
`member-team-nl`/"TeamNL" above. Next up is genuinely just item 9 (the
production push) whenever the user's ready to give the go-ahead, or
whatever else the user wants to do first (Day 3 story content is still
pending from the user "the day before" the event; native-speaker
translation review and the Peter/Maria/Maciej Walk-the-Floor sanity
check are still open but were never treated as hard blockers).

---

## 2026-08-25 session — story content, goodbye screen, EVENT_END extension, production key

Continuing directly from 2026-08-24's close-out below. Progress against
that session's todo list (items renumbered 4-6 below are now done):

- **Item 4 (story-card content) — Day 1 and Day 2 fully done, Day 3
  started.** Built from real user-supplied photos + AI-generated banner
  graphics, all verified end-to-end on staging (real click-through,
  Firestore data checks, and deployed-asset fetch checks — screenshot
  tooling was non-functional all session, same known limitation as
  prior sessions, see section 8).
  - **Day 1 (6 cards):** Welcome to ISS HQ NL (`day-1-item-02`, 5
    slides), Update (`day-1-update`, banner-only/non-clickable), Meet
    the CLT (`day-1-clt`, 3 slides), Townhall Time! (`day-1-townhall`,
    5 slides), Meet the Champions (`day-1-champions`, first "mid"
    category card, 4 slides), Discover Utrecht (`day-1-utrecht`, first
    "end" category card, 8 slides).
  - **Day 2 (5 cards):** Want to see us in action? (`day-1-heineken-
    arrival` — note folder name says day-1, content is day-2, harmless
    but a naming inconsistency if anyone greps for it later, 10
    slides, no captions per the user), Lunch (`day-2-lunch`, 3 slides),
    Deepdive Commercial (`day-2-deepdive-commercial`, banner-only),
    Deepdive Smart FM (`day-2-deepdive-smart-fm`, banner-only),
    Discover Amsterdam (`day-2-amsterdam`, first Day 2 "end" card, 8
    slides).
  - **Day 3: only the opening banner so far** ("We hope you had a
    great time!", `day-3-great-time`, banner-only) — **the user said
    they'll add the rest of Day 3's photos "the day before" the real
    event.** When that happens: same pattern as everything above (drop
    photos in a new folder under `functions/scripts/agenda-draft.json`
    → `web/public/stories/day-3-.../`, rebuild+deploy hosting, re-seed
    agenda). Re-seeding is safe for already-watched progress as long as
    new cards are *appended*, never inserted/reordered among existing
    entries — see the new `isBannerOnly` mechanism note below for why
    order matters here.
  - **Real bug found and fixed mid-session:** the AI-generated banner
    graphics (Update, Meet the CLT, Townhall Time!, Meet the Champions,
    Discover Utrecht, Discover Amsterdam, Deepdive Commercial, Deepdive
    Smart FM, Want to see us in action?, Lunch) all have a light-gray
    page margin baked into the source PNG around their own rounded-card
    design — at the small "What to expect" thumbnail size, the row's
    `object-fit: cover` barely cropped that margin away, so these cards
    showed mostly pale gray instead of a vivid full-bleed photo like the
    real-photo cards next to them. Fixed by running every one of these
    banner images through `sharp().trim({threshold: 20})` before
    resizing — **this is now the standard step for any future AI-
    generated banner graphic**, not just a one-off fix. Real photos
    (not AI-generated templates) never need this.
  - **New mechanism added:** a story card authored with exactly one
    slide (just the cover, nothing else) now renders as a plain
    non-interactive `<div>` instead of a tappable `<button>` — no ring,
    no play badge, no glow pulse, no viewer opens on tap. See
    `isBannerOnly()` in `web/src/screens/Home.tsx` and the matching
    `.expectCardBannerOnly` CSS in `Home.module.css`. Used for Update,
    Deepdive Commercial, Deepdive Smart FM, and the Day 3 opening
    banner. This is now the pattern for any future "section-divider"
    banner card with no story behind it — just author it with a single
    slide, no new field needed.
  - Two real user-caught mistakes worth remembering for next time: (1)
    a wrong-target edit (an orange-shade treatment meant for one card
    got applied to a different pre-existing card) was reverted cleanly
    once flagged — always confirm which literal card a "story N" refers
    to against the user's own numbering, not positional guessing; (2)
    "remove all the placeholder stories" needed two follow-up rounds
    because a card with a real title but still-placeholder slides, and
    a card that was a content-duplicate of another, both still counted
    as "placeholder" in the user's eyes even though neither matched a
    naive `title === "Coming soon"` filter.
- **Item 5 (goodbye screen) — done.** Once `EVENT_END` has passed, the
  login screen (`web/src/screens/Login.tsx`) now shows a dedicated
  goodbye message instead of the pincode form or a generic inline error
  — no login field at all, covers both a fresh login attempt after the
  event ended and an already-active session expiring mid-use (the
  mid-use case renders in the member's own stored language, captured
  via a ref in `AuthContext.tsx` just before sign-out clears `member`).
  New `goodbyeMessage` i18n key in all 6 language dictionaries: "We hope
  you've had a great time and experienced service from the heart."
  Verified via the local Firebase emulator with `EVENT_END_OVERRIDE` in
  the past (both the pincode-attempt and magic-link paths). A visual
  preview was also built and sent to the user (real header assets +
  exact CSS, before/after side by side) since screenshot tooling wasn't
  working — see `AuthContext.tsx`'s `sessionExpired`/`expiredLanguage`
  and `Login.tsx`'s `ended` state if this needs touching again.
- **Item 6 (extend EVENT_END 2 days) — done.** Production default (no
  override) changed `2026-09-03T18:00:00+02:00` →
  `2026-09-05T18:00:00+02:00` in `functions/src/config.ts`. Access-
  window extension only, confirmed with the user — Day 3's actual
  content/date is unchanged, `DAY_BOUNDARIES` still derives it from
  `EVENT_START`, but Day 3's boundary already ends at `EVENT_END`
  rather than the following midnight, so Day 3 now just stays "today"
  (full agenda, every story card) all the way through the new cutoff.
  Verified via the local emulator (`NOW_OVERRIDE` simulating Sept 4,
  which was past the *old* cutoff): login succeeds, Home resolves to
  Day 3, all 12 story cards across Days 1-3 present. Note:
  `functions/src/auth.ts`'s login-time `EVENT_END` gate uses raw
  `Date.now()`, not the `NOW_OVERRIDE`-aware `now()` helper — that's
  existing, unchanged, and correct behavior (confirmed by reading the
  source), just a gotcha if a future session tries to use
  `NOW_OVERRIDE` to test the login gate itself instead of `EVENT_END_
  OVERRIDE`. **Not yet deployed anywhere** — this is a source-code-only
  change until production exists (see the open naming question below);
  staging is unaffected since its own `.env` override
  (`EVENT_END_OVERRIDE=2026-12-31...`) takes precedence over this
  literal. Whenever production is eventually seeded, `seedMembers.ts`
  will automatically pick up the new date (it imports `EVENT_END`
  directly from `config.ts`, no separate literal to keep in sync).

**Also this session:** staging's `DAY_NUMBER_OVERRIDE` was temporarily
flipped 1 → 3 (functions redeployed) so the user could manually test all
of Day 3's cards plus confirm the cumulative row still shows every Day
1/2 card — **still set to 3 as of this update, not yet reverted**. Flip
back to 1 (or remove the line) in
`functions/.env.egm-experience-staging` + redeploy functions once the
user confirms they're done testing Day 3, if normal ad-hoc Day-1 testing
is wanted again. No member re-seed needed for that flip either way
(`sessionExpiresAt` is keyed off `EVENT_END` alone).

**Production-naming question RESOLVED** — the user confirmed
`sept-1e2g3m` will be the real production project (not a fresh,
deliberately-named one). This was the single biggest open item carried
from 2026-08-24 (see that section below); it no longer blocks item 9.

**Production service account key generated and in place.** The user
downloaded it from Firebase Console (Project Settings → Service
Accounts → Generate new private key) and it's saved as
`functions/production-service-account.json` — confirmed valid
(`type: service_account`, `project_id: sept-1e2g3m`,
`client_email: firebase-adminsdk-fbsvc@sept-1e2g3m.iam.gserviceaccount.com`)
and confirmed gitignored (`git check-ignore` matches the existing
`*service-account*.json` rule, same pattern as
`functions/staging-service-account.json`). **Never printed or logged
its private key contents at any point.**

**Real finding while poking at that key (read-only, nothing changed):**
the Cloud Functions API has **never been enabled or used on
`sept-1e2g3m`** — confirmed directly via a `SERVICE_DISABLED` error from
Google when querying the deployed `login` function (which doesn't
exist). This project has real Firestore data (the 8 members, seeded in
earlier sessions) but has never actually had functions deployed to it.
Practical implication: the actual production push will be a genuine
*first* deploy to this project, not a redeploy — expect the same
one-time setup staging needed the first time (see section 6): several
Google Cloud APIs auto-enabling during `firebase deploy --only
functions`, and quite possibly the same "Service Account Token Creator"
IAM role gotcha (custom-token minting silently fails with a misleading
"invalid pincode" until that role is granted on the default compute
service account — `641405073977-compute@developer.gserviceaccount.com`
is sept-1e2g3m's project number/default-compute-SA pairing, confirmed,
though whether it already has the role or not could **not** be
confirmed — the production key's permissions are scoped to Firebase
Admin SDK operations, not broad enough to read IAM policies or list
enabled APIs). **Not a blocker, nothing to fix now** — just don't be
surprised if the first real production login attempt needs that one
manual IAM console step, exactly like staging did.

**Time estimate given to the user for the remaining path to
production** (their own question, answered directly, not a promise):
pre-production cleanup ~15-30 min, the Dutch monitoring account needs
scoping with the user first then is quick to build, the actual push
(deploy + re-seed + first-deploy setup + real end-to-end verification
since this touches real people) is the biggest piece at ~1-2 hours,
login/install instructions ~15-30 min once production is live — roughly
**2-4 hours of active work total**, assuming no new surprises. Explicit
go-ahead from the user is still required before the push itself
executes, regardless of how ready everything else is.

**Still open, unchanged from 2026-08-24 (see below for full detail):**
items 7/8/9/10 not started, dev-project re-seed of the Day 1-3 story
content (only reached staging so far, `sept-1e2g3m`'s Firestore doesn't
have today's new cards yet — this is now effectively folded into item
9's production push rather than a separate step), Peter/Maria/Maciej
Walk-the-Floor sanity check, native-speaker translation review of
everything machine-translated this month (now including today's new
story captions and the goodbye message).

**Superseded by the "continued" section above (same day, later):** item
7 (DUMMY removal + language field check) was started, item 8 (Dutch
monitoring account) turned out to just need full member-level access,
now built and emulator-verified as `member-team-nl` — see that section
for exactly what's done vs. still open.

---

## ⚠ End-of-session wrap-up (2026-08-24), long multi-item day — read this first

**⚠ RESOLVED 2026-08-25, see the section above:** this was originally
flagged here as the single most important open item — whether
`sept-1e2g3m` or a fresh, deliberately-named project should be
production. The user confirmed `sept-1e2g3m` on 2026-08-25. Section 40
below is kept as-is for the historical discussion, but is no longer an
open question.

**Today's full todo list, in the agreed order** (the user's own list,
sequenced together after discussing dependencies — see section 35 for
the full reasoning on why this order):
1. ✅ **Remove Ask Issy** — done, see section 37
2. ✅ **Update the calendars/agenda for every member** — done, see
   sections 38 (Day 1 + Day 2 timing/wording changes, Day 3 fully
   rebuilt) and 39 (real Walk the Floor personalized schedule for all
   8 members, including a generated fill-in for Peter/Maria/Maciej).
   **Day 3 exclusion question RESOLVED**: user confirmed "No" —
   Peter/Maria/Maciej do **not** skip any of Day 3's 3 EGM Meeting
   blocks, which matches what was already seeded (no `excludeMembers`
   was set on any of them, confirmed via a direct check before the
   user answered) — **no code/data change was needed**, this was
   already correct by not guessing earlier.
   **Still open — see section 40**: dev-project (`sept-1e2g3m`)
   re-seed still blocked on credentials (user is generating a service
   account key now, not yet provided). Also still worth a native-
   speaker translation check and a sanity check on the AI-generated
   Peter/Maria/Maciej Walk the Floor rotation (room capacity, trainee
   availability, etc.) before the real event — unchanged from before.
3. ✅ **Change story-card functionality** — done, see section 35
   (cards now accumulate across all 3 days instead of vanishing at the
   day rollover, plus auto-scroll-to-today; a card's first slide is now
   cover-only, excluded from the browsable story).
4. 🟡 Add real story-card content (per category, per day) — Day 1 (6
   cards) and Day 2 (5 cards) done 2026-08-25; Day 3 has only its
   opening banner, rest coming from the user "the day before" the
   event — see the 2026-08-25 section above
5. ✅ Build the "goodbye / see you soon" end-of-experience screen —
   done 2026-08-25, see above
6. ✅ Extend the session ending by 2 days (production `EVENT_END`:
   Sept 3 18:00 → Sept 5 18:00 — access-window only, confirmed with the
   user this does **not** mean adding new agenda days) — done
   2026-08-25, see above (not yet deployed anywhere, source-only until
   production exists)
7. ⬜ Pre-production cleanup (remove DUMMY test members, verify all 8
   real members' language fields, plus whatever else surfaces)
8. ⬜ Create the Dutch monitoring account (one shared account, seeded on
   production once it's live, confirmed with the user)
9. ⬜ **Push to production** — last, only once everything above is
   built/verified on staging, with explicit go-ahead before executing
10. ⬜ Create member login + "add to home screen" instructions (after
    production is live, so they reference the real URL/pincodes)

**Bonus, not on the original list — see section 36:** found and fixed
a real bug while committing item 1 — `functions/.gitignore` was
silently excluding real source files (`functions/src/lib/hash.ts`,
`rateLimit.ts`) from git entirely, meaning a genuinely fresh clone of
this repo would never have built. Fixed given today's production push
is coming up. Worth remembering as a "discovered during building" item
under item 7 (pre-production cleanup / "any other open points"), not
item 10 — corrected here after an earlier mis-reference.

**Execution note:** item 3 (story-card functionality) ended up done
before item 1 (remove Ask Issy), even though 1 was agreed as the first
step — trust the ✅/⬜ marks above and the section numbers below for
what's actually done, not the original list order.

**Clean handoff state as of section 40 (last section landed, discussion-
only, no files changed):** `git status` clean except two pre-existing
untracked files (`AGENTS.md`, `CLAUDE.md` — not part of any session's
work, leave alone). `origin/main` HEAD is `a662af5` (section 40 added no
commit, pure conversation). No local dev server or Firebase emulators
running. Staging fully deployed and matches `origin/main` (bundle-hash
confirmed) — **note for whoever continues this**: this session hit a
real stale-cached-JS-bundle issue on the *test browser* right after
deploying, **twice** (sections 35 and 37) — if a just-deployed change
doesn't seem to be live when checking staging, check the browser's
actual loaded bundle hash (`document.scripts`) against the latest
deploy before concluding something's wrong; a `?_cb=N` query string on
the URL forced a fresh load when a plain reload didn't.

**Expect a service account key for `sept-1e2g3m` to arrive from the
user soon** (they said they'd generate one, per section 40) — once it
does, the very first thing to do with it is re-run `npm run seed:agenda`
(and, if member data ever changes too, `npm run seed`) against
`sept-1e2g3m` to bring the real dev project's Firestore up to date with
everything in sections 38-39 that only reached staging so far.

**Earlier this same day:** the 3-day staging test window closed on
schedule (Aug 23 18:00 CEST) and staging was reverted back to its
normal always-on "Day 1 live" ad-hoc-testing config — see section 34.

**Shipped 2026-08-20 session, two rounds:**
1. Real-device testing feedback said app text was too small. Bumped the
   root font-size 16px → 18px (`web/src/styles/global.css`) — every
   font-size in the app is already `rem`-based (83/83, verified), so
   this one line scales the whole type scale proportionally. The
   follow-up visual pass this change explicitly called for caught 2
   real overflow bugs it introduced: VisitPass's top bar (brand + theme
   toggle + 6 language pills) no longer fit on one line (fixed with
   `flex-wrap`), and Ask Issy's chat input pushed its Send button past
   the row edge (a classic flex `min-width` gotcha, fixed). See section
   32 — **still needs the user's own device check for actual
   readability**, this session's tooling can verify layout/overflow via
   computed styles but still can't produce a real screenshot.
2. Set up the full 3-day real-time staging test described above. Found
   and fixed two real gaps that would have silently broken it (day
   boundaries and seeded session times were both disconnected from the
   `EVENT_START_OVERRIDE` mechanism — see section 33), caught a real
   timezone bug in the fix itself via local-emulator dry-run before it
   touched real data, then deployed + re-seeded staging for real and
   confirmed via an actual real-clock login that the countdown and
   event dates are genuinely correct (not mocked). Login credentials
   for the test are listed at the end of section 33.
3. **Investigated, not a bug:** the user reported staging didn't
   require login at all. Reproduced it, then proved it was a leftover
   persisted Firebase Auth session (this app never calls
   `setPersistence()`, so it uses Firebase's default indefinite
   browser-local persistence — same as almost any website's "remember
   me") rather than an access-control bypass: explicitly signed out on
   the same browser profile and confirmed navigating to `/` correctly
   bounced to `/login` and required a pincode again. No code change —
   confirmed this is the same code path in production too (`firebase.ts`/
   `AuthContext.tsx` have zero environment branching for this), without
   needing to touch any of the 5 real members' actual credentials to
   prove it. If a fresh-login-every-time behavior is ever wanted instead,
   that would need an explicit `setPersistence()` change — not done,
   wasn't asked for once explained.

**User's stated plan for after the 3-day test window closes** (also
saved to this AI's cross-session memory, so a future session should
already have this context without being told again): story-card content
per category, Ask Issy (the actual AI content Q&A — Task #6 below, not
yet built, only the deterministic logistics keyword-matcher exists
today), some small agenda/programme timing changes, **then push to
production**. Worth treating the next round of work with extra care on
verification given how close that puts it to go-live.

**The one thing genuinely waiting on the user, from the previous
session (2026-08-16), still true today:** which real story cards belong
in which category (start/mid/end of day) per section 29-31's mechanism
— the user said they'll send this "in the background." Until then,
every day/category slot except Day 1's Start (which has the 3 migrated
real+placeholder cards) is a single generic "Coming soon" placeholder.
No code changes needed to add real content — just edit
`functions/scripts/agenda-draft.json`'s `storyCards` array and re-run
`npm run seed:agenda` (see section 29 for the exact format).

**Older still-open items, unchanged by recent sessions** (see section
10 for full detail, and the "Still open" line a few paragraphs below
for the original short version): Task #6 (Issy AI content Q&A), Task #8
(My EGM recap screen), Task #9 (language switcher visibility bug — not
reproducing), most agenda items still need real story-slide content,
agenda is still `DRAFT/CONCEPT`, Windows desktop PWA install still not
reconfirmed, the 3 newer members (Peter/Maria/Maciej) still aren't
seeded on the dev project (`sept-1e2g3m`, missing credentials), and
their reduced-schedule `excludeMembers` list is still placeholder
pending the user's real session list.

---

⚠ **Date-labeling note, corrected 2026-08-16:** sections 23–25 below were
originally drafted mid-session mislabeled as "2026-08-06" / "same day as
the new-members work" — that was wrong, caught and fixed at the very end
of the 2026-08-16 session via a real `date` check. The 3 fixes in
sections 23–25 (login screen, visit-pass screen, ScreenHeader) all
happened in one continuous working session on **2026-08-16**, ten days
after the new-members/languages work (section 22, genuinely 2026-08-06).
Section headers and in-body text for 23–25 have been corrected below; if
anything still reads "this day" meaning 08-06 in relation to those three
fixes, it's stale and should say 2026-08-16.

**✅ All 3 fixes below (sections 23–25) are confirmed working by the user
on their real device** — after section 25 was deployed, the user tested
on their phone and reported "everything looks great." So the "needs the
user's own device check to fully close out" notes inside sections 23–25
are now historical (accurate for what this AI could verify with its own
tooling at the time of writing), not an open item — real-device
verification has since happened and passed for all three.

## Quick summary for whoever picks this up next

Everything below is committed and pushed to `origin/main` (latest commit
to check: run `git log -1` — this doc is updated continuously through
the session now, not just at the end, so don't assume the hash quoted in
old prose above is still HEAD) **except sections 26 and 28's staging
phase flips**, which are staging-only config changes with nothing to
commit (the changed file is gitignored by design). Local dev server and
Firebase emulators were stopped at the end of each round. Staging
(`egm-experience-staging`) hosting/functions/Firestore rules were
redeployed **fourteen** times total this session with these changes —
**live now**.

**Shipped this session, tenth round — ✅ built and verified, second
follow-up on the story-cards feature, same day:** round 9's
"reorder watched cards to the front" turned out to be the wrong call —
members can scroll back to a watched story, so moving it disrupted
that. Reverted to a stable, never-reshuffled row order, and watched
state is now shown by turning the card's blue ring light grey
(`var(--color-border)`, the app's own neutral-grey token, correct in
dark mode too) and stopping its pulse animation, rather than changing
position. See section 31 (new) — verified via real computed-style
checks (`borderColor`/`boxShadow`/`animationName`) on both local and
staging, plus caught a CDN-propagation-lag red herring right after
deploying (resolved itself, not a real bug — see that section for how
it was diagnosed).

**Shipped this session, ninth round — ✅ built and verified, follow-up
to round 8 based on the user's own screenshot feedback:** the 3-category
visual layout from round 8 was reverted — no more separate Start/Mid/
End sections in the UI, back to a single flat "What to expect" row
(the unlock-timing *mechanism* is unchanged, this was purely a
display-layer reversion, `functions/` untouched this round). Added new
behavior on top (**superseded by round 10 above** — cards no longer
reorder, see section 31): opening a story card now marks it watched
(`members/{uid}/progress/{cardId}`, reusing `SessionDetail.tsx`'s exact
existing pattern, no rules change needed) and watched cards visually
move to the front of the row, so the boundary between watched/unwatched
makes "what's next" obvious. Verified the reorder is immediate and
genuinely persists (confirmed via a real page reload, not just
in-memory state), on both the local emulator and live staging. Hit one
more real gotcha worth remembering: after redeploying, an already-open
browser tab needs an actual reload to pick up new code — this project's
established SPA-navigation workaround for the external-nav-timeout issue
does **not** refetch the JS bundle. See section 30 (new).

**Shipped this session, eighth round (used Plan Mode — see
`C:\Users\Natas\.claude\plans\crispy-twirling-hummingbird.md` for the
full design writeup):** decoupled story cards from agenda sessions
entirely, reorganizing them into 3 time-gated categories per day (Start
05:00 / Mid 11:00 / End 16:00, cumulative unlock, server-enforced). New
`storyCards` Firestore collection, new unlock-threshold logic in
`functions/src/config.ts` — **this mechanism is still live and unchanged
by round 9 above**, only its UI presentation changed. The 3 sessions
that used to carry story content migrated into Day 1's Start-of-day
category (real photos + placeholders preserved); every other (day,
category) got 1 placeholder card so the mechanism is fully exercisable
everywhere, not just day 1. Also removed real dead code (6 icon
components + `activityType.ts`) that this change orphaned. Hit and
fixed a real gotcha mid-verification: `firebase emulators:start`
doesn't auto-rebuild functions (that's a deploy-only predeploy hook),
so the first test run crashed against stale compiled JS — rebuilding
before each restart fixed it. See section 29.

**Shipped this session, seventh round — ✅ confirmed by the user, fully
closed out:** added the user-supplied looping background video to Visit
Pass's countdown screen (autoplay/muted/loop/playsInline, `object-fit:
cover`, dark-navy overlay + several card/text color changes so existing
content stays legible, video only loaded when `phase === "countdown"`).
Thoroughly verified via real rendering — confirmed the video actually
plays and genuinely loops (not just that the attributes are set),
caught and fixed a real React gotcha along the way (the `muted` JSX prop
doesn't set the literal HTML attribute, which iOS Safari's autoplay gate
checks for). Also verified the supplied video file has no audio track at
all (parsed the actual MP4 container structure — one `trak`, handler
type `vide`, no `soun` track). Staging was temporarily flipped from "Day
1 live" to the pre-event countdown phase so the user could check it on
their phone, they confirmed it ("Super!! It looks amazing!!"), and
staging was then reverted back to "Day 1 live" and re-confirmed via a
real browser check. See section 28 for the full timeline — nothing left
open on this one.

**Shipped this session, sixth round — ✅ confirmed by the user, closed
out:** a real tester found that losing in Issy the Runner sprays small
red dots that read as blood — removed the particle burst on
obstacle-hit (kept the character shake/flash, which the user explicitly
wanted kept). Could not be visually confirmed in this AI's own tooling
(Browser pane's `document.hidden: true` throttles the game's
`requestAnimationFrame` loop too heavily for a hit to ever trigger in
testing), but the user has since done a real play-through and confirmed
it: "Confirmed and approved." See section 27 for the technical detail —
its "needs the user's own device check" note is now historical, not
open, same pattern as sections 23–25.

**Shipped this session, fifth round:** the user reported
staging pincodes failing with "This experience has ended." — not a real
bug, staging's debug `EVENT_END_OVERRIDE` (a simulated "today" so testers
see live content) had simply expired 3 days earlier. Fixed by extending
the override to 2026-12-31 **and** re-seeding staging members so their
Firestore-stored `sessionExpiresAt` picks up the new date too — the
second step turned out to be required and wasn't obvious until real-UI
testing (a functions-only redeploy alone left logins still failing at the
Firestore-rules layer, one step past the login call itself). See section
26 (new) for the full two-part root cause and fix. All 7 staging
pincodes work again as of this session.

**Shipped this session, fourth round:** closed out the
missing-safe-area-padding pattern for good (see sections 23–24 below) —
the user explicitly asked to proactively fix `ScreenHeader.module.css`
(the shared chrome for every authenticated tab screen: Home, Day
Planning, Ask Issy, Games, Session Detail, and the game screens) rather
than wait for a fourth bug report, since it was the third confirmed
occurrence of the identical gap. Same one-line
`calc(env(safe-area-inset-top, 0px) + 14px)` fix as the previous two.
Verified via a full real end-to-end pass: real login → checked every
`ScreenHeader`-based route individually → real sign-out → re-confirmed
`Login` and `VisitPass` both still correct with no regression. See
section 25 (new), which also has a short "how to spot this again" note
for future sessions — three unrelated screens have now independently hit
this exact bug, so a fourth is plausible if a new top-of-viewport
component is ever added without checking the existing ones first.

**Shipped this session, third round:** fixed the same root-cause
category on a second screen — the visit-pass screen (the personal card
shown right after login) had its top bar (brand label, theme toggle,
language switcher) overlapping the status bar/notch, because
`VisitPass.module.css` also had no top safe-area padding. Verified via a
**real end-to-end login** through the actual UI rather than just DOM
inspection — see section 24.

**Shipped this session, first and second rounds:**
1. Fixed a real bug the user found on a real device — the PWA login
   screen, opened as an installed app before signing in, rendered pinned
   to the very top of the viewport, overlapping the status bar and
   cramming the label/input/button into one row, because `Login.tsx` had
   never had a CSS module at all.
2. Follow-up in the same round: the user confirmed they wanted the
   missing "ISS from the Heart" banner + "ISS · 125 Years" logo added to
   the login screen (every other screen already has it) — done, matching
   the shared header treatment used elsewhere.

See section 23 for that fix, what was verified and how, and a real latent
bug spotted at the time but deliberately **not** fixed yet in that round:
the shared `ScreenHeader` used on every authenticated screen had no
top-safe-area padding at all — that gap was then closed later this same
session, see section 25 above.

**From 2026-08-06 (ten days earlier, a separate day's work):** 3 new EGM
members (Peter/Maria/Maciej, bringing
the group to 8) + Finnish and Polish as new supported languages, with a
placeholder reduced-schedule mechanism for the 3 new members. See section
22 for everything — two real bugs found and fixed during
verification (a Unicode regex boundary bug and a missing Polish keyword),
fully verified against the real deployed staging backend for all 3 new
members. **⚠ One real gap: the dev project (`sept-1e2g3m`) was NOT
seeded with these 3 members** — no credentials available in that session
(only staging's service account key exists locally) — see section 22's
"Not done" note for exactly what still needs running and by whom.

**From the previous day, 2026-08-05, four rounds on the same feature:**
1. The first real story-card content — "Arrival ISS HQ NL" (Day 1, De
   Meern) — replacing its DRAFT/CONCEPT placeholder with 4 real photos the
   user supplied. Also fixed a real bug this surfaced: the story viewer was
   cropping full-screen photos to the device's portrait ratio, mangling
   landscape source photos (all 4 supplied here are 1000x563) — a baked-in
   text caption on one got cut mid-sentence under the old crop. Replaced
   with a letterbox treatment (full photo via object-fit:contain over its
   own blurred backdrop), and added a real, app-rendered image-caption
   feature (heading + body text, not baked into the photo) as the reusable
   pattern for future story slides. See section 18.
2. Follow-up: the user asked for the story's cover photo to show as the
   "What to expect" card's own preview (not just icon + ring/badge) — done,
   photo bled to the card's top edges with time/title still below it. See
   section 19 (now superseded by 3, kept for history).
3. Follow-up to the follow-up, after seeing 2 live: the user wanted the
   photo to fill the **whole** card edge-to-edge with the time/title text
   removed entirely (an Instagram/WhatsApp-style story preview), keeping
   only the ring + play badge as the tappable-story signal. Done. See
   section 20 (now the current layout).
4. Follow-up to that: with the text label gone, the user asked (as an
   open question first, not a direct request — see the two exploratory
   exchanges before this) whether a continuously-playing photo carousel
   was feasible, decided against it as likely-unnoticeable/more complexity
   than needed, and asked instead for a lighter-weight subtle pulse on the
   photo + a more vivid ring glow. Done, CSS-only, no JS state — **and a
   real stacking-context bug was caught and fixed during verification**
   (the pulse's `transform` was making the photo cover the badge). See
   section 21 (new).
**None of these are yet confirmed on a real device** — see section 21 for
the current checklist (supersedes 19's and 20's now-outdated checkpoints
for the same card — check the *current* live state on staging, not the
earlier top-bleed or non-pulsing versions).

**Also this session, informational only (no code change):** answered a
question about staging login/access — 4 dummy accounts exist, one per
language, not one-per-person; gave the user a share-ready message for test
users, including a note that Ask Issy's AI isn't wired up yet.

**From the previous day, 2026-08-04 — two Snyk findings addressed:**
1. Fixed a moderate `uuid@9.0.1` finding in `functions/` by upgrading
   `firebase-admin` 13.10.0 → 14.2.0, which required bumping the Cloud
   Functions runtime from Node 20 → Node 22 (now GA on Firebase) and
   `firebase-functions` 6.6.0 → 7.3.2. See section 16 for the full
   reasoning — chose this over an npm-`overrides` approach that would have
   forced a Google-untested `google-auth-library` version split in the
   Firestore/Auth code path. `npm audit`: 0 vulnerabilities (was 8).
   Verified for real against both the local emulator and, notably, the
   **actual deployed staging Cloud Functions** (login → custom token → ID
   token exchange → `getToday` Firestore read, all working).
2. A moderate `react-router@7.18.0` CSRF finding in `web/` (CWE-352, via
   React Router's unstable RSC APIs) — confirmed **false positive for this
   app**, no code change made. See section 17 (new): no remediation exists
   upstream yet, but this app doesn't use RSC, server components, or any
   `unstable_`-prefixed router API anywhere — it's a plain client-side SPA
   (`BrowserRouter`) with no server runtime to execute the vulnerable code
   path at all.

**From the previous day, 2026-08-03 (six sessions — all now confirmed
working on the user's real device):** three Issy the Runner fixes (duck
hold, collectible reachability, hit-flash color + canvas/overlay
stacking — sections 11–13, "it looks perfect now") and the real PWA
home-screen icon (sections 14–15, iOS icon-cache fix, "it looks great!").
Home screen spacing/layout fixes (section 8) are unrelated older work,
still not visually confirmed — see that section.

**Shipped the previous session** (2026-07-31, a big one — 7 commits, still
all accurate/current, see sections 1–7): real 5-member EGM group +
personalized Walk the Floor schedules, Day Planning activity titles
localized into nl/da/no, a host-splitting display fix, the Visit Pass
countdown redesign, `firebase-admin` 12.7.0→13.10.0 (Snyk fix), a full
staging environment set up and deployed (**https://egm-experience-staging.web.app**
— see section 6, still the single most important section if you don't
already know about it), and an iOS standalone-mode zoom fix confirmed on a
real device.

**Still open** (see section 10): Task #6 (Issy AI content Q&A), Task #8 (My
EGM recap screen), Task #9 (language switcher visibility — not
reproducing, cause still unconfirmed), most agenda items still need real
story-slide content, agenda is still `DRAFT/CONCEPT`, Windows desktop PWA
install still not reconfirmed (only iPhone was).

---

## 1. Real EGM member data + personalized Walk the Floor schedules

Commit `21ddda2`.

**The 5 real members** are now seeded in `functions/scripts/seedMembers.ts`
(`REAL_MEMBERS` array), alongside the existing `DUMMY_MEMBERS` (kept for
continued testing — remove before go-live). Member IDs are slugs
(`member-kasper`, `member-mads`, `member-troels`, `member-carl-frederik`,
`member-liz`), not sequential numbers, so they're visually distinct from
the dummies in Firestore.

| Name | Role | Language | Pincode | Token |
|---|---|---|---|---|
| Kasper | CEO | da | `2385` | `aMe9Nev36oYdm7gFXIpKUV6L` |
| Mads | CFO | da | `5997` | `Nw4dT8-OIKGicv4lNThPx_jb` |
| Troels | COO | da | `5307` | `4gx3l2yX92MzCk_Iz82hLBjI` |
| Carl-Frederik | CCO | no | `9904` | `a2igr57h9XJ853o9rXgIA4VM` |
| Liz | CPTO | en | `3732` | `n7cdoOwJb8GN6SPNav3NVX-Y` |
| Peter | TBD | da | `2497` | `eYLck14w7MnGxENodO7q_xv0` |
| Maria | TBD | fi | `6071` | `gMFszbjIMO80hMsgY8WX82Hq` |
| Maciej | TBD | pl | `4487` | `Jm_nF5ZQkBhdCCK-DJ6W4Jtw` |

**These are real credentials for real people** — this table should not end
up anywhere public. Role is genuinely unknown for the last 3 (added
2026-08-06, see section 22) — "TBD" here is documentation only, there's no
role field in the actual member schema. **⚠ Peter/Maria/Maciej are NOT
yet actually seeded into the dev project** (`sept-1e2g3m`) — this session
had no credentials to do it, see section 22's "Not done" note. The
original 5 above are seeded there; these 3 aren't yet, despite being in
this table and in `seedMembers.ts`. (Once seeded, dev project only —
explicitly **not** on staging, see section 6.)

**Personalized Walk the Floor:** Day 1's 14:15 "Personalized Walk the
Floor" session gained a `personalizedStops` map keyed by memberId
(`functions/scripts/agenda-draft.json` → `functions/src/agenda.ts`).
`getToday()` extracts only the signed-in member's own order server-side —
nobody can see anyone else's schedule, verified by checking Kasper's and
Liz's session responses directly. Dummy members (no entry in the map)
gracefully see nothing extra, no crash.

**Security rule genericized:** the login Cloud Function was already reading
"however many members exist" dynamically (`collection("members").get()`,
no hardcoded count) — but comments across `auth.ts`, `firestore.rules`,
`README.md`, `CLAUDE.md`, `AGENTS.md` used to say "the 6 members" as if it
were a fixed number. Updated to describe the real 5 + dummies instead, so
nothing needs to change again as the dummy set shrinks toward go-live.

---

## 2. Day Planning activity titles localized (nl/da/no)

Commit `c5c2fbb`. Session titles (and the "Day 1/2/3" header labels) were
English-only. Now authored per-language in `agenda-draft.json`, same
pattern as the rest of the app's copy.

**How it flows:** `SessionDoc.title` (and `NextDayPreview.title`,
`day.title`) are now `Record<"en"|"nl"|"da"|"no", string>` end to end,
server and client. The server sends **all four variants** — the client
picks one via `localize(text, lang)` (`web/src/lib/agenda.ts`), matching
the currently active display language (which can differ from the member's
stored language via the header's language switcher — this is why the
choice isn't made server-side).

**Translation rules followed:** proper nouns, person names, hotel/city
names, and team/department codes (ISS HQ NL, CLT, EGM, P&C, IT, Commercial,
Finance/I&M) stay untranslated across all four languages; ordinary words
translated naturally. The full translated agenda was written to
`handover/agenda-translation-review.md` for review before seeding — worth
keeping as a reference for the judgment calls made (e.g. "Townhall" and
"Deepdive" kept as loanwords, "EGM Meeting"'s "Meeting" translated but
"EGM" kept).

**Side fix:** `activityType()` (icon-selection heuristic) now always reads
the English variant regardless of active display language, so icon choice
doesn't flip depending on the switcher.

---

## 3. Host-splitting display bug fixed (Townhall entry)

Commit `056c7eb`. `DayPlanning.tsx`'s `splitActivityHost()` treats anything
after " — " in a title as a host name. "Townhall — meet ISS NL colleagues"
isn't really activity+host, just one phrase, so it was showing a bogus
"Host: meet ISS NL colleagues" line. Fixed by rephrasing that one entry to
use a colon instead of a dash (across all 4 languages) — no code change,
just content, since the splitting heuristic is correct for the many
entries that really are "activity — host name".

**Known remaining instances of the same pattern**, not yet fixed (flagged
to the user, only this one entry was actually requested): "Personalized
Walk the Floor" shows "Host: P&C, Finance, Operations, Commercial & IT",
"Meet the management trainees" shows "Host: subject leadership", and
likely every Day 3 item ending in "— CLT" shows "Host: CLT" (CLT marks a
track, not a host). Same fix pattern (rephrase to avoid the dash) would
apply if/when asked.

---

## 4. Visit Pass countdown redesigned

Commit `a427ebe`. The countdown-phase Visit Pass used to show small inline
text ("32d 09h 30m 58s") near the top of the card. Now it's the dominant
visual element: large centered digits (days/hours/minutes/seconds,
colon-separated, `2.75rem`/44px, tabular-nums), a "We start in..." label
above (translated per language), centered both horizontally and vertically
within its own section of the ticket stub, replacing the date/barcode row
entirely for that phase.

`Countdown.tsx` gained a `variant: "inline" | "hero"` prop — the small
inline version on Home/Day Planning's countdown-phase screens is untouched
(default `"inline"`); only Visit Pass uses `variant="hero"`.

---

## 5. firebase-admin 12.7.0 → 13.10.0

Commit `47f37f3`. Snyk flagged a transitive `uuid` CVE (CVE-2026-41907 /
CWE-1285) via firebase-admin's own direct `uuid@10.0.0` dependency. Fixed
by the upgrade. Deliberately pinned to the `^13.x` line, not latest
(`14.x`) — v14 requires Node ≥22, which would break our Node 20 Cloud
Functions runtime; v13.x only needs Node ≥18.

No breaking changes affect us (checked v13's release notes: FCM API
removal, Remote Config hashing, Node engine bump, internal credentials
plumbing — none of it touches Auth/Firestore/custom tokens, which is all
we use). Clean `tsc`/`build`.

**A residual `npm audit` finding remains** (nested `@google-cloud/firestore`
/`storage` → `google-gax`/`gaxios`/`teeny-request`, all still pulling old
`uuid@9.0.1`, unrelated to the firebase-admin version and not fixable
without an unsupported major bump). Traced every actual call site in the
compiled source — all three call **only** `uuid.v4()`, which the advisory
itself excludes (only `v3()`/`v5()`/`v6()` lack bounds checking). Confirmed
non-exploitable, same reasoning pattern as the earlier react-router RSC
finding.

**Superseded 2026-08-04 (section 16):** the Node-22-avoidance reasoning
above no longer holds — Node 22 is now GA on Firebase Cloud Functions, and
a follow-up Snyk finding on this same `uuid` chain got fixed by actually
making that jump (firebase-admin → 14.2.0, Cloud Functions runtime → Node
22). See section 16 for why the tradeoff flipped.

---

## 6. Staging environment — set up, deployed, verified (READ THIS SECTION)

**Live at: https://egm-experience-staging.web.app**

A brand-new Firebase project, `egm-experience-staging`, fully separate from
the dev project `sept-1e2g3m`. Built because real-device testing was coming
up and a shared local emulator isn't reachable from a phone.

### What exists there
- **Blaze plan** enabled (user did this manually — required for Cloud
  Functions).
- **Firestore** (europe-west4, Native mode) and **Firebase Auth** both
  manually enabled once via the console — neither is enabled by default on
  a brand-new project, and neither can be enabled via the CLI/Admin SDK
  (confirmed both fail with `403`/`auth/configuration-not-found` until
  clicked once in the console). If this project ever needs recreating, or
  a THIRD environment gets created later, budget for these two manual
  clicks.
- **Hosting + Cloud Functions (`ping`/`login`/`getToday`) + Firestore
  rules** all deployed.
- **4 dummy members only** — one per language, seeded via a new,
  deliberately narrow script (see below). **None of the 5 real members'
  credentials exist on this project.**
- **Agenda** seeded (same `agenda-draft.json` as dev).

### Test links (dummy data, safe to share for phone testing)

| Language | Pincode | Full link |
|---|---|---|
| English | `1101` | https://egm-experience-staging.web.app/login?t=3_EGQ9blPa4e-sMzuPIRiaEs |
| Dutch | `1102` | https://egm-experience-staging.web.app/login?t=Po1I63HGUU87wQnxcmePNFQF |
| Danish | `1103` | https://egm-experience-staging.web.app/login?t=hNzqpUar90EvHHc1aeqQcu_V |
| Norwegian | `1104` | https://egm-experience-staging.web.app/login?t=eVFHEIyLrZU27dsYN8eTTZHz |

**Named test accounts for the 3 new members** (section 22, 2026-08-06) —
separate from the generic per-language dummies above, has a reduced
schedule (placeholder, see section 22):

| Name | Language | Pincode | Full link |
|---|---|---|---|
| Peter | da | `8824` | https://egm-experience-staging.web.app/login?t=gotUzlqtSi1vF3jRDDHYzVco |
| Maria | fi | `9216` | https://egm-experience-staging.web.app/login?t=4BMAJvkToywNLREZyHlGWJ7w |
| Maciej | pl | `4136` | https://egm-experience-staging.web.app/login?t=c-MkYo3zYi0LpivPULk5rZ-a |

### Code changes that enabled this (commit `beac6d1`)

- **`.firebaserc`** gained a `"staging": "egm-experience-staging"` alias
  alongside `"default": "sept-1e2g3m"`.
- **`seedMembers.ts` / `seedAgenda.ts`** used to hardcode
  `projectId: "sept-1e2g3m"` in `initializeApp()` — this would have
  silently targeted the wrong project even with different credentials
  loaded. Now reads `process.env.FIREBASE_PROJECT_ID`, defaulting to
  `sept-1e2g3m`.
- **New: `functions/scripts/seedStagingMembers.ts`** — staging-only,
  seeds *only* 4 dummy members (one per language) and refuses to run
  (throws) unless `FIREBASE_PROJECT_ID=egm-experience-staging` is set. It
  has no access to the real member data at all, by design, so it can't
  accidentally seed real credentials onto a public URL. `npm run
  seed:staging-members` in `functions/`.
- **`functions/src/config.ts`** — deployed Cloud Functions never used to
  honor the `EVENT_START_OVERRIDE`/etc. debugging env vars (only the
  emulator did, via `FUNCTIONS_EMULATOR`). Without a change, staging would
  only ever show the pre-event countdown until the real Sept 1 date. Added
  a second, narrow opt-in: `STAGING_OVERRIDE=true`. This is **only** ever
  set via `functions/.env.egm-experience-staging` (gitignored, not
  committed), which Firebase Functions v2 loads automatically **only**
  when the deploy target is exactly that project ID — production can never
  accidentally pick this up.

### Credentials / local-only files (NOT in git, all correctly gitignored — confirmed)

- `functions/staging-service-account.json` — Admin SDK service account key
  for `egm-experience-staging`. Needed because `firebase login` alone does
  **not** produce Application Default Credentials usable by Admin SDK
  scripts outside the CLI itself (confirmed by testing — no ADC file
  exists anywhere on this machine even after a successful `firebase
  login`). Get a fresh one from: Project Settings → Service Accounts →
  Generate new private key, if this one is ever lost.
- `functions/.env.egm-experience-staging` — contains `STAGING_OVERRIDE=true`
  plus `EVENT_START_OVERRIDE`/`EVENT_END_OVERRIDE`/`DAY_NUMBER_OVERRIDE`
  (currently forcing Day 1 live, valid through 2026-12-31 as of the
  2026-08-16 session — see section 26, which is what "valid through"
  actually means in practice: both a functions redeploy **and** a
  `seedStagingMembers.ts` re-run are required to extend it, not just
  editing this file). Update the dates if staging needs to simulate a
  different day, or extend `EVENT_END_OVERRIDE` again if testing
  continues past 2026-12-31 — after that it reverts to showing
  "experience has ended".
- `web/.env.staging` — the staging Firebase Web SDK config (not secret,
  just parameterized per environment, consistent with `.env.local`).

### A real bug this whole exercise caught

`login`'s `getAuth().createCustomToken(uid)` **silently failed** on the
freshly deployed staging functions (`500 INTERNAL`, which the client
displayed as a generic "invalid pincode" — very misleading). Root cause:
minting a custom token requires the Cloud Functions runtime's service
account to hold the **Service Account Token Creator** IAM role on itself
(to sign via Google's `signBlob` API), and the default compute service
account a brand-new project uses doesn't have that granted by default.
This is invisible in the **local emulator forever**, because the Auth
emulator fakes custom-token creation and never touches real IAM — this was
the first time this exact code path had ever run for real. Fixed by
granting the role via IAM console
(`660547218887-compute@developer.gserviceaccount.com` → add "Service
Account Token Creator"). **This will bite again on any future new Firebase
project** (including eventual production) unless that role is granted
there too — worth adding to a pre-launch checklist.

### Verification performed (on the real deployed URL, not the emulator)

- noindex header (`X-Robots-Tag: noindex, nofollow`) confirmed present.
- HTTPS/HSTS confirmed automatic.
- Rate limiter (15/15min) exercised directly against the deployed `login`
  function via raw `fetch` — 15 requests succeeded/failed normally, 16th
  and 17th got `429 RESOURCE_EXHAUSTED`. Test data cleared afterward
  (`firebase firestore:delete authRateLimits --recursive --force`).
- Full real flow — sign-in → Visit Pass → Home → Day Planning → Ask Issy
  (asked a real question, got the correct localized answer) → Games
  (opened Sudoku, real puzzle rendered) — walked end to end for the Danish
  dummy member, zero console errors. Visit Pass content spot-checked
  correct for all 4 languages.

### Re-seeding staging later

```bash
cd functions
GOOGLE_APPLICATION_CREDENTIALS="./staging-service-account.json" \
FIREBASE_PROJECT_ID="egm-experience-staging" \
STAGING_OVERRIDE=true \
EVENT_END_OVERRIDE="2026-08-13T18:00:00+02:00" \
npx ts-node --transpile-only scripts/seedStagingMembers.ts

GOOGLE_APPLICATION_CREDENTIALS="./staging-service-account.json" \
FIREBASE_PROJECT_ID="egm-experience-staging" \
npx ts-node --transpile-only scripts/seedAgenda.ts
```

### Redeploying staging after a code change

```bash
cd web && npx vite build --mode staging
cd .. && npx firebase-tools deploy --only hosting --project egm-experience-staging
# or --only functions / --only firestore:rules as needed
```

---

## 7. PWA / iOS standalone-mode zoom bug — fixed, confirmed on a real device

Commit `ebf3955`. User reported: installing the app to a Windows desktop
(browser's "Install" option) and opening it standalone rendered fully
zoomed in — not how it looked in a normal tab. Investigated and fixed in
three layers, deployed to staging and iterated against real-device
screenshots until confirmed fixed:

1. **There was no `manifest.json` at all.** Added one
   (`web/public/manifest.json`, `display: "standalone"`, brand colors,
   deliberately no `orientation` lock) plus a simple placeholder square
   icon (`web/public/icon.svg` — ISS navy + a ring mark; a real designed
   icon would be a nice follow-up, not urgent). Without a manifest,
   Chrome's desktop install falls back to a generic "create shortcut"
   path rather than a real PWA install.
2. **iOS Safari's "Add to Home Screen" doesn't reliably honor the
   standard manifest** — it predates web-manifest support and uses its
   own separate `apple-mobile-web-app-*` meta tags plus
   `apple-touch-icon`. Added those, plus a real 180×180
   `apple-touch-icon.png` (generated with a small dependency-free Node
   script, `web/scripts/generateIcon.mjs`, using only built-in `zlib` —
   `apple-touch-icon` specifically has unreliable SVG support even on
   modern iOS, unlike regular favicons).
3. **The actual fix.** Diagnostic screenshots + follow-up questions
   narrowed it down precisely: a normal Safari tab rendered fine, only
   the standalone/home-screen launch was zoomed, and it wasn't a stale
   cache (confirmed via a clean reinstall — remove then re-add). That
   points specifically at how iOS computes initial scale for standalone
   launches. Expanded the viewport meta from the bare
   `width=device-width, initial-scale=1` to
   `width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no, viewport-fit=cover`
   — the fuller set iOS standalone mode needs, which a plain tab
   tolerates without.

**Confirmed fixed by the user on a real iPhone** after this final change,
following a clean reinstall.

**Known tradeoff, not yet revisited:** `user-scalable=no` disables manual
pinch-zoom everywhere in the app, not just standalone mode. Reasonable for
a small internal tool, but worth keeping in mind if accessibility ever
becomes a concern — flagged to the user, no objection raised yet.

**Not yet tested:** the original Windows desktop install scenario that
started this — all confirmation so far is from the iPhone screenshot. Worth
a quick recheck on Windows next time it's convenient, though the manifest
fix (item 1) directly addresses the mechanism that was different there
(Chrome's generic-shortcut fallback vs. real PWA install).

---

## 8. Home screen spacing/layout fixes (real-device/iPhone testing)

Commits `264d5e2`. Four related fixes, all on `web/src/screens/Home.tsx` /
`Home.module.css` / `web/src/components/ScreenHeader.module.css`, from real
iPhone testing.

**1. Header/Up-next overlap** — the floating "Up next" card's negative
top-margin (-34px) overlapped past the header's own bottom padding (30px),
clipping the "Day 1" subtitle underneath it on a real device (never showed
up in any of this project's automated testing at any viewport size — only
surfaced on the actual phone). Fixed by increasing the header's bottom
padding to 34px and reducing the card's overlap to -24px, leaving a clear
~10px gap while keeping the floating/overlapping visual effect. Since
`.floatingCardWrap` is only ever rendered by Home (the only screen using
`ScreenHeader`'s `floatingCard` prop), this was safe to adjust without
affecting any other screen's header.

**2. Story card styling** — cards that actually have story content (see
last session's Story viewer work) now get a 2px ring in `var(--color-chat-chip)`
(the app's existing azure accent token — deliberately used the semantic
token, not the raw `--brand-azure-blue`, per `tokens.css`'s own convention)
plus a small circular corner badge (22px, azure background, white
play-triangle icon via new `PlayBadgeIcon` in `icons/index.tsx`) signalling
tappable story content, similar to how Instagram/WhatsApp visually
distinguish stories from regular posts. Deliberately **only** applied to
story-enabled cards (conditional class + badge in the JSX), not every
"What to expect" card — a plain link card doesn't have story content
behind it, so it doesn't get the signal. Also added a bit more breathing
room between the row and the floating card above it.

**3. Tomorrow-teaser placement** — moved out of being loose paragraphs
cramped directly under the story row into its own distinct, deliberately
quiet card (`--color-card-bg` background, border, 28px top margin) —
confirmed correctly theme-aware in dark mode too.

**4. Follow-up fix (user caught it after the first round):** the story
row's horizontal scrollbar became visible after fix #2's spacing changes.
Hidden via `scrollbar-width: none` (Firefox) + `::-webkit-scrollbar { display: none }`
(Chrome/Safari/newer Edge) on `.expectRow` — no existing scrollbar-hiding
pattern existed elsewhere in the app to follow (this is the only
horizontally-scrolling element in the codebase), so this is now the
reference pattern if another one is added later. Verified scrolling still
genuinely works, not just that the CSS property is present: set
`scrollLeft = 200` programmatically and confirmed it settled near there
(162px, correctly snapped to the nearest card per `scroll-snap-type`).

**Verification note:** the screenshot tool was completely non-functional
this entire session (consistent "Browser pane is not displayed" timeout,
tried fresh tabs / explicit tab-select / multiple retries, never once
succeeded). All verification was done via computed-style/geometry checks
through `javascript_exec` instead (exact pixel gaps, border colors, badge
offset-from-corner, dark-mode computed colors, scroll-settle behavor) —
thorough, but the user has not seen an actual screenshot of this work, only
descriptions + the numbers. Worth an actual screenshot or a quick look on a
real device next session if that tool is working again.

---

## 9. Task #10 — Language switcher visibility (untouched this session, still open)

Unchanged since 2026-07-29 — not touched this session. Still "not
reproducing, cause unconfirmed, could recur." Full history and the
DevTools debugging plan (never yet executed) are preserved below since
they're still accurate; not re-summarized here to avoid drift between two
copies. See the previous version of this file in git history
(`git show 5d3638f:handover/STATUS.md`) for the complete original
writeup if needed, or just know: **if it recurs, go straight to the
DevTools joint debugging session, don't re-investigate from scratch** —
capture the user's real Console/Network/Elements output while they
reproduce it, since automated testing has never once reproduced this bug
in two full investigation sessions.

**Relevant files:** `web/src/lib/LanguageContext.tsx`,
`web/src/components/LanguageSwitcher.tsx`,
`web/src/components/ScreenHeader.tsx`.

---

## 10. Open / not started — for whoever picks this up next

- **⚠ Peter/Maria/Maciej need seeding to the dev project.** See section
  22 — added to `seedMembers.ts` and fully verified on staging, but
  `npm run seed` against `sept-1e2g3m` failed this session for lack of
  Application Default Credentials (only staging has a local service-account
  key). Needs either the user running it themselves or a future session
  with dev credentials. Until then only the original 5 real members
  actually work on the dev project.
- **Reduced schedule for Peter/Maria/Maciej is a placeholder** (section
  22) — 5 sessions excluded to demonstrate the mechanism works, not the
  user's real intended list. Replace via `agenda-draft.json`'s
  `excludeMembers` arrays + `npm run seed:agenda` once they send it.
- **fi/pl agenda content translation** — session titles across all ~30
  agenda-draft.json entries are still English-only for Finnish/Polish
  members (graceful fallback, not broken — see section 22) — the user
  said they're handling this translation pass separately.
- **Task #6 — Issy AI content Q&A.** Not started. Current Issy chat
  (`web/src/components/IssyLogisticsChat.tsx`) is deterministic/
  logistics-only — no AI, no Claude API wired up.
- **Task #8 — My EGM recap screen.** Not started at all.
- **Task #10 — Language switcher.** See section 9.
- **Story viewer content.** Mechanism is done, and as of sections 18–21 one
  item (day-1-item-01, "Arrival ISS HQ NL") has real photos + a real
  caption + a full-bleed, pulsing photo-only collapsed card — **not yet
  confirmed on a real device**, see section 21's checklist (supersedes
  19/20's earlier, now-outdated checkpoints for the same card). The other 2 of the
  original 3 placeholder Day 1 items (and
  every other agenda item) still need real story content authored (or
  none, which is supported). Section 18 also fixed a real crop bug in the
  viewer itself (landscape photos were losing content/text to cropping) —
  worth knowing about before authoring more photo content: landscape
  source photos now letterbox instead of cropping, see that section for
  why, and note the open design question about whether that's the right
  final look.
- **Host-splitting display bug** — only the one flagged "Townhall" entry
  was fixed; the same pattern is known to affect a handful of other
  entries (see section 3) but wasn't asked for yet.
- **Agenda content** still `DRAFT/CONCEPT` (`agenda-draft.json`'s
  `_status` field) — times/hosts, especially Day 2 10:00, flagged likely
  to change.
- **Real member data verification.** All 8 real members' (5 original +
  3 from section 22) `language` fields should be double-checked against
  their actual assigned language before go-live (this was the original
  reason for that reminder — now more relevant since the real members are
  actually seeded — well, 5 of the 8, see this section's first bullet).
- **Real PWA home-screen icon (sections 14 & 15) — needs real-device
  confirmation, for the second time.** First attempt (section 14) deployed
  correctly but the user's reinstall still showed the old placeholder —
  diagnosed as iOS's icon cache being keyed to the exact URL (section 15),
  fixed with content-hashed filenames. Needs another remove-and-reinstall
  to confirm. If it's *still* wrong a third time, don't re-guess — see
  section 15's closing note about a joint debugging session instead.
- **Windows desktop PWA install** — the original bug report was about
  Windows; only iPhone was actually confirmed fixed this session (see
  section 7). Worth a quick recheck.
- **DUMMY test members on dev project** (`sept-1e2g3m`) — still present
  alongside the 5 real members, per plan (remove before go-live).
- **Home screen layout fixes need an actual screenshot/real-device look.**
  See section 8 — the screenshot tool didn't work all session, so this was
  verified via computed geometry only, never actually seen visually by
  either the user or a fresh Claude session.
- ~~Issy the Runner fixes (sections 11, 12, and 13) need real-device
  confirmation~~ — **confirmed working** by the user on a real device
  ("it looks perfect now") after this session's stacking fix. Sections
  11–13 are left as-is for the historical record (what was wrong, why, how
  it was found) but are no longer open items.

---

## 11. Issy the Runner — duck-hold + collectible reachability fixes (this session)

Commit `ff8fbd6`, deployed to staging. User-reported bugs, both in
`web/src/screens/IssyRunner.tsx`:

**Bug A — jump/duck not responsive, duck especially "doesn't hold".** Root
cause: the duck button treated `onPointerLeave` as a release trigger
alongside `onPointerUp`/`onPointerCancel`. On a touchscreen, a thumb drifts
off a small button's edge almost every hold — `pointerleave` fires the
instant that happens, releasing duck while the finger is still down. No
`setPointerCapture` was used, so the button had no way to keep receiving
the pointer once it wandered outside its bounds. Jump also used `onClick`
(fires only after the browser synthesizes a click from touch-end, a real
but small added delay), not `onPointerDown`.

**Fix:** dropped `onPointerLeave` entirely (duck now only releases on
`onPointerUp`/`onPointerCancel`, matching a real press-and-hold). Added
`e.currentTarget.setPointerCapture(e.pointerId)` on duck's pointerdown so
drift no longer matters — the button keeps getting pointerup/cancel
regardless of where the finger ends up. Order matters here: `setDuck(true)`
is called *before* the capture attempt, and the capture call is wrapped in
try/catch — confirmed while testing that a synthetic/inactive pointerId
makes `setPointerCapture` throw, and (before this fix) that exception would
have silently skipped `setDuck(true)` entirely since it came after. On a
real device the pointer is always active so capture should succeed, but the
fallback ordering means duck still engages even if it doesn't. Jump switched
from `onClick` to `onPointerDown` for the same immediacy.

**Bug B — some collectibles positioned on obstacles that must be jumped,
making them unreachable.** In `spawnWave()`, ~50% of ground-obstacle waves
place a collectible directly above the obstacle at
`groundY - obstacle.height - 36`. Worked through the jump physics
(`GRAVITY`/`JUMP_VELOCITY` give a max jump height of ~111px) by hand: this
was geometrically always *technically* reachable (never inside the
obstacle's own hitbox — confirmed with margin) but for a tall obstacle
required getting to roughly half the player's maximum jump height at the
right instant, i.e. a deliberately higher, more precisely-timed jump than
the one needed to simply survive the obstacle. Combined with Bug A's input
lag, this is what made it feel "impossible" in real play. Reduced the
offset to `- 24`, which aligns the collectible with the height a jump
*already needs to reach* to clear the obstacle — grabbing it should now be
close to automatic for any jump that successfully clears the obstacle,
rather than a taller extra one. Verified algebraically that the pickup
radius (r=9 + half player width=13 = 22px) still never overlaps the
obstacle's own solid hitbox at this new offset, so grabbing it can never
coincide with a collision. Also checked (and ruled out): cross-wave overlap
between one wave's collectible and the next wave's obstacle — the spacing
math (`MIN_SPAWN_GAP` vs. scroll speed) guarantees one wave's obstacle/
collectible always fully passes the player before the next wave spawns
off-screen, so that's not a contributing factor. Left the "duck gap"
collectible (under overhead obstacles, `groundY - 12`) and the free-floating
style untouched — both checked out fine geometrically.

**Verification performed — and a real limitation hit doing it:** `tsc
--noEmit` and `vite build` both clean. Ran the local Firestore/Auth/
Functions emulator, logged in as a dummy member (`1001`), and reached
`/games/runner` in the Browser pane to test live. **The Browser pane failed
to composite this entire session** (`document.hidden === true` even after
explicitly fronting the tab; `computer{action:"screenshot"}` errored with
"Browser pane is not displayed"; ref-based `computer` clicks landed on
wrong elements entirely — e.g. a click aimed at the Duck button, confirmed
by `elementFromPoint` to be the correct coordinate, was actually delivered
to the canvas element instead, confirmed via capturing DOM events globally).
This is the same underlying tool issue flagged in section 8 last session,
but worse this time (it broke click targeting, not just screenshots) — **no
Claude session has yet gotten a real screenshot or working click-based
interaction with this app.** Worked around it by dispatching real
`PointerEvent`s directly at the button DOM nodes via `javascript_exec`
(bypasses coordinate/compositing issues entirely): confirmed the
pointerdown → pointerup sequence reaches the button, fires cleanly, and
throws no errors (specifically confirmed the try/catch around
`setPointerCapture` absorbs the expected failure for a
non-real/non-"active" pointerId without breaking `setDuck`). This proves
the code path executes without crashing, but **did not and could not
prove the actual game-feel fix** (duck genuinely surviving a drift, jump
latency, collectible catches) — that requires real touch input, which
this session's tooling could not deliver. Confirmed the production build
deployed to staging contains the fix (`grep`'d the built bundle for
`setPointerCapture`, matched the freshly-built hash).

**What the user should specifically test on their phone, staging
(https://egm-experience-staging.web.app, dummy pincodes in section 6):**
1. Open Issy the Runner, start a run, hold Duck for varying durations
   (including a "sloppy" hold where your thumb isn't perfectly still) —
   confirm the character stays ducked the whole time you're pressing, and
   only stands back up when you actually lift your finger.
2. Confirm Jump feels immediate on tap, not delayed.
3. Play a few runs and see whether coins/coffee/lightbulbs sitting above
   ground obstacles are now reliably grabbable when you jump the obstacle
   normally (not requiring a noticeably higher/more careful jump than
   clearing it).
4. General regression check: obstacles still correctly end the run on
   collision, ducking under overhead obstacles still works, no visual
   glitches in the character sprite while ducking/jumping.

**Follow-up for next session if the Browser pane issue persists:** worth
raising directly with the user/tooling — `document.hidden` staying `true`
even after `tabs_select`, plus ref-based clicks resolving to the wrong
element, is a step worse than last session's "screenshots don't work" and
blocks basically all interactive verification, not just visual. Don't
waste a full session rediscovering this — try a fresh tab
(`tabs_create`/`navigate`) early and check `document.hidden` immediately;
if still `true`, fall back to the `javascript_exec`-dispatched-event
technique used here rather than `computer` coordinate clicks.

---

## 12. Issy the Runner — hit-flash freezing the canvas solid rust (this session)

Commit `2bd2498`, deployed to staging. User reported (with a real-device
screenshot): instead of the game, the whole canvas area showed a solid
orange/rust block, with a blue button peeking out cut off underneath.

**Root cause, confirmed (not just theorized) via direct reproduction:**
`web/src/screens/IssyRunner.tsx`'s hit-flash effect (drawn while `g.hit` is
true, meant to fade from a 35%-opacity rust tint down to nothing over
`HIT_DURATION` = 0.45s):

```js
ctx.globalAlpha = (g.hitTimer / HIT_DURATION) * 0.35;
```

`g.hitTimer` is decremented by `dt` every frame, and only checked against
`<= 0` (to end the run) *after* this draw call. So on the exact frame it
crosses zero, `g.hitTimer` is reliably slightly negative (e.g. `-0.01`) —
essentially every single hit, on any device, since a floating-point
decrement basically never lands exactly on 0. Per the Canvas 2D spec, a
`globalAlpha` assignment outside `[0, 1]` is **silently ignored**, leaving
`globalAlpha` at whatever it was previously — which, left over from earlier
draw calls in the same frame (`drawFloor`/`drawParticle` both explicitly
reset it to `1` after their own use), is `1` — fully opaque. So the
intended-to-be-almost-invisible final fade frame instead filled the entire
canvas with the raw, undiluted `hitFlash` color. And since nothing redraws
the canvas once `phase` leaves `"playing"` (`step()` early-returns for any
non-"playing" phase), **that one opaque frame stays frozen on screen
indefinitely** — until the player taps "Play Again", which is why a
screenshot taken right after dying (a very natural moment to want to report
a bug) shows a static solid-color canvas instead of a game-over screen.

**Fix:** clamped the calculation — `Math.max(0, g.hitTimer / HIT_DURATION) *
0.35` — the same defensive pattern already used for particle alpha
elsewhere in this same file (`Math.max(0, p.life / p.maxLife)`), just
missed here originally.

**Verification performed (real reproduction, not just code reading):** hit
the exact same tool wall as recent sessions — the Browser pane's tab stays
`document.hidden === true` even after explicitly fronting it (confirmed via
`tabs_select` + a fresh `tabs_create`), which pauses `requestAnimationFrame`
entirely, so normal gameplay never draws a single frame in this
environment. Worked around it with a **temporary debug hook** added to the
main-loop `useEffect` in dev only (`window.__issyDebug = { gameRef,
colorsRef, ctx, draw, ... }`), which let `draw()` be called directly and
`getImageData`'d without needing rAF or real touch input — removed again
before committing (`git diff` before commit confirms only the one clamped
line remains). With it: reproduced the exact bug by setting
`g.hitTimer = -0.01` (and -0.001/-0.05/-0.1 for good measure) and calling
`draw()` — sampled canvas pixel came back as `rgb(179,84,63)`, an *exact*
match for `hitFlash` (`#b3543f`) with zero blending, confirming `globalAlpha`
really was stuck at 1. Re-ran the identical test after the fix: all
negative `hitTimer` values now correctly render back at the baseline
(untinted) color, while a legitimate small **positive** `hitTimer` (e.g.
`0.01`, the real near-end-of-fade case) still shows a faint tint as
intended — confirming the clamp doesn't overcorrect and kill the fade
itself. Also confirmed the flash still shows its intended partial tint at
the moment of impact (`hitTimer = HIT_DURATION`, full value). `tsc --noEmit`
and `vite build` both clean before and after.

**What the user should specifically test on their phone, staging
(https://egm-experience-staging.web.app):** deliberately get hit by an
obstacle a few times (don't dodge one on purpose) and confirm the
game-over screen (score, high score, "Play Again") shows up normally
afterward instead of a frozen solid-color canvas. Since this session's fix
and last session's duck/jump/collectible fixes are both live and both still
unconfirmed on a real device, worth testing everything from section 11's
checklist too in the same pass.

**Recurring tooling note, now three sessions running:** the Browser pane
has not successfully rendered a real screenshot or driven a truly
interactive session with this app across this and the prior two sessions
(section 8: screenshots timed out; last session: `document.hidden` stuck
`true` blocking rAF *and* click coordinates resolved to the wrong element
entirely; this session: same `document.hidden` issue, worked around only by
calling internal draw logic directly via a temporary debug hook). If this
is still happening next session, it's worth raising with the user/tooling
directly rather than re-discovering it — a `document.hidden` check
immediately after opening a tab is a fast way to confirm before investing
in it.

---

## 13. Issy the Runner — canvas stacking above the game-over/ready overlay (this session)

Commit `8def2ea`, deployed to staging. Direct follow-up to section 12 — the
user tested that fix on a real device and reported it was incomplete: the
canvas no longer showed solid rust, but it was **still frozen on top of the
game-over screen** after dying, showing a normal last gameplay frame (score
HUD, player, background all correctly rendered) instead of transitioning
to "Game over / score / Play Again". Only the game-over overlay's own
"Play Again" button was visible, peeking out below the frozen canvas, cut
off — everything else about the overlay (title, score text) was hidden
behind it. A live screenshot the user sent mid-session confirmed this
exactly: a perfectly normal frozen gameplay frame (score "66" visible) with
just a blue pill button sliver at the bottom.

**Root cause, this time a genuine second bug, not a residual of section
12's:** `.canvasFrame` and `.overlay` in `IssyRunner.module.css` share one
CSS Grid cell (`grid-area: 1/1`) with **no explicit `z-index`** — relying
entirely on DOM/JSX order (the overlay JSX comes after the canvas) for the
overlay to visually stack on top, which is what the file's own top comment
claimed happens. On a normal (desktop) browser, that's true. But an
actively `requestAnimationFrame`-animated `<canvas>` is a strong candidate
for its own GPU compositing layer on mobile WebKit — and once a canvas is
promoted to its own layer, browsers can composite it above a later,
non-promoted sibling regardless of DOM order. This is a well-documented,
real-device-only class of Safari bug that a desktop browser's Browser pane
simply doesn't reproduce (confirmed: testing this exact scenario in the
Browser pane, both before and after the fix, always resolved DOM order
correctly — the pane cannot be used to catch or verify this specific class
of bug, only the state/content logic around it).

**Fix:** explicit `z-index: 1` on `.canvasFrame` and `z-index: 2` on
`.overlay`, so the paint order is pinned regardless of any GPU layer
promotion, instead of depending on implicit DOM-order stacking. Both
values are only ever compared against each other (siblings within
`.stage`'s own stacking context), so this can't leak out and affect
z-index elsewhere in the app (header, bottom nav, etc.).

**Verification performed:** Since this bug class can't be reproduced in
the Browser pane (see above), verification focused on what *can* be
confirmed there — that the state transition and DOM content are correct,
so the z-index fix is pinning the paint order of the *right, fully-formed*
overlay rather than papering over some other problem. Added a temporary
debug hook (`window.__issyDebugEnd = endGame`, dev-only, removed before
commit — `git diff` on the `.tsx` file came back empty) to force the
game-over transition directly rather than needing a full real playthrough.
Confirmed via `document.elementFromPoint()` at the coordinate where the
overlay's title/score text sits (previously the exact spot the bug hid
content behind the canvas) that it now resolves to the `.overlay` div with
its full expected text (`"Game over! Score: 0 Best: 0 Play again"`), both
for the ready screen (before starting) and the game-over screen (after
`endGame()`), confirming no regression either. `tsc --noEmit` and
`vite build` both clean.

**What the user should specifically test on their phone, staging
(https://egm-experience-staging.web.app):** die on purpose again (same as
section 12's checklist) — confirm the full game-over screen now actually
appears (title, score, high score, and the "Play Again" button all
visible, not just a button sliver under a frozen frame), and confirm
tapping "Play Again" correctly starts a fresh run. Since sections 11, 12,
and 13 are all live now and none confirmed on a real device yet, this is a
good point to test everything from section 11's checklist too in the same
session.

**Tooling note:** unlike sections 8/11/12's `document.hidden`/rAF-pausing
issue, the Browser pane worked normally this session for DOM/state
inspection (no `document.hidden` problem hit this time) — but this
specific bug class (GPU compositing layer stacking on real mobile WebKit)
is inherently outside what *any* desktop-based browser automation can
verify, regardless of pane health. Don't spend time trying to reproduce
compositing-layer bugs in the Browser pane going forward — verify the
surrounding state/logic there, and treat explicit `z-index` (or other
paint-order-pinning fixes) as the correct remedy on theory + real-device
confirmation, not pane reproduction.

---

## 14. Real PWA home-screen icon (this session)

Commit `d80b365`, deployed to staging. Previously, installing the app to a
home screen showed a generic "E" placeholder instead of ISS artwork —
`manifest.json` only declared `icon.svg` (a bare navy circle+ring
placeholder), which some Android/Chrome install flows fail to resolve into
a usable icon at all, falling back to a generic letter tile. That's the
actual bug; using real artwork is also a visual upgrade but wasn't the only
reason for doing this.

**Source artwork:** the user pasted the "ISS from the Heart" hero image
directly in chat (navy gradient background, orange tulip line art, "ISS
FROM THE HEART" wordmark, ISS + 125 Years logo — the same line-art assets
already used in the app's own header, `src/assets/iss-heart-banner.png` /
`iss-125-logo.png`, just composited together on a square navy background).
**How it was retrieved:** pasted images aren't handed to Claude Code as a
file path — they're embedded as base64 in the session's own JSONL
transcript (`~/.claude/projects/.../<session-id>.jsonl`). Extracted it from
there with a small one-off Node script (not saved to the repo, scratch
only), matching the exact request text to find the right message and
distinguish it from earlier images in the same conversation and from tool
results. Saved as-received (1092×1092, lossy WebP → converted to PNG) to
**`web/src/assets/app-icon-source.png`** — this is now the canonical source
file in the repo for regenerating icons later if needed.

**New: `web/scripts/generateAppIcons.mjs`** (uses `sharp`, added as a
`web/` devDependency — the existing placeholder-icon script deliberately
avoided an image library since it only drew a flat circle with raw zlib,
but resizing/compositing a real photographic-ish source isn't practical
that way). Generates, all into `web/public/`:
- **`icon-192.png` / `icon-512.png`** — full-bleed resize of the source,
  `purpose: "any"` in the manifest.
- **`icon-maskable-512.png`** — Android home screens (and some other
  launchers) crop up to ~20% from every edge into an arbitrary shape
  (circle, squircle, etc.) for maskable icons. The source's tulip sits in
  the upper third and the ISS/125-years logo in the lower third, so it was
  scaled down to an **82% safe zone** and centered on a 512×512 canvas —
  keeping both elements safely inside the guaranteed-visible region
  regardless of mask shape. The padding is filled with the **artwork's own
  mean color** (sampled via `sharp().stats()`, not a flat brand color) —
  using the literal brand navy (`#030037`) left a visibly harder-edged
  square seam against the source's diagonal gradient stripes; the
  mean-color fill blends noticeably better, though not perfectly (the
  gradient's own directionality means no single flat color can match all
  four edges at once — a `purpose: "maskable"` icon this size, and a
  variable-direction gradient, may always have some tension). Worth
  revisiting if the user wants it pixel-perfect — the two options are:
  1. ask ISS/whoever owns the artwork for a version with the tulip/logo
     positioned closer together and more centered specifically for icon
     use, or 2. accept the current (much-improved-but-not-flawless)
     mean-color blend as good enough for a home-screen icon size where
     this seam is genuinely subtle.
- **`apple-touch-icon.png`** (180×180) — iOS applies its own rounded-square
  mask automatically; Apple's guidance is a full-bleed square with no
  pre-rounded corners or transparency, which a direct resize already is.
- **`favicon-32.png`** — browser-tab icon. The source's fine line art and
  small text are illegible at this size regardless of technique — this is
  really just a resized crop, not a meaningfully different design; nothing
  more to do here without a from-scratch redesign, which wasn't asked for.

**`manifest.json`**'s `icons` array now lists all three PWA-relevant sizes
(192/512 `any` + 512 `maskable`) instead of the single SVG placeholder.
**`index.html`**'s `<link rel="icon">` now points at `favicon-32.png`
(`apple-touch-icon` link tag was already correct — same filename, just
regenerated content). Removed **`web/scripts/generateIcon.mjs`** (the old
placeholder generator — left in place, it would have been a footgun: running
it again would silently overwrite the new real icon at
`apple-touch-icon.png` with the old navy-ring placeholder) and
**`web/public/icon.svg`** (confirmed fully unreferenced after the above).

**Verification performed:** `tsc --noEmit` and `vite build` both clean.
Served the built output locally and, via the dev server: fetched
`/manifest.json` and every icon URL directly, confirmed each responds `200`
with the correct `content-type` and — decoded via
`createImageBitmap()` — the correct pixel dimensions (192/512/512/180/32).
Confirmed the actual rendered page's `<link rel="icon"/apple-touch-icon
/manifest">` tags resolve to the new files, with no new console errors.
Visually inspected every generated size directly (all icons, plus the
master source, opened and eyeballed for correct content/cropping/legibility
at each size). Confirmed the exact same build was what got deployed
(`curl`'d staging directly post-deploy, byte sizes match the local build
output exactly for all 5 files). **What could not be verified from here:**
actual on-device home-screen icon rendering and OS mask behavior (circular/
squircle cropping, corner rounding) — this is inherently outside anything a
desktop-based tool can confirm (same category of limitation as section 13's
canvas-stacking bug); needs the user's real device.

**What the user should specifically test on their phone:** the installed
PWA almost certainly needs a **full remove-and-reinstall** to pick up the
new icon — home screens cache install-time icons and don't reliably refetch
`manifest.json` just because the site redeployed. Remove the existing
"EGM Experience" icon from the home screen first, then revisit
https://egm-experience-staging.web.app and re-add to home screen (iOS:
Share → Add to Home Screen; Android: browser menu → Install app / Add to
Home screen). Confirm: the real ISS artwork shows (not the old placeholder
ring or a generic "E"), the tulip and ISS/125-years logo aren't cropped off
by the OS's icon mask, and it still looks reasonable in a partially circular
mask if the launcher applies one (Android specifically — iOS always uses a
rounded square).

---

## 15. Real PWA icon still not showing after reinstall — iOS touch-icon URL caching (this session)

Commit `ed63632`, deployed to staging. Direct follow-up to section 14 —
the user removed and re-added the PWA to their iPhone home screen and the
OLD placeholder icon (plain navy square, white ring — the icon *before*
last session's change) still appeared, screenshot attached as proof.

**First ruled out a deployment failure:** `curl -I` against the exact
staging URL for `apple-touch-icon.png` returned the new file's correct
byte size (31104, matching the local build output exactly) with `HTTP
200`. So the server was never the problem — the new artwork was live and
correctly served the whole time.

**Actual root cause:** this is a well-documented iOS Safari behavior —
`apple-touch-icon` is cached by the OS keyed to its **exact URL**, and
that cache is known to survive a user removing the home-screen icon and
re-adding it (it's not the same as clearing Safari's browsing data/HTTP
cache). It's also well documented that appending a `?v=2`-style query
string to the same URL often does **not** reliably bust this specific
cache on iOS, unlike normal web resource caching — Apple's icon cache in
some iOS versions keys more coarsely than the full URL+query. The only
reliable fix is a genuinely different **filename**.

**Fix:** `web/scripts/generateAppIcons.mjs` now computes a short SHA-256
hash (first 8 hex chars) of `src/assets/app-icon-source.png`'s bytes and
suffixes every output filename with it (e.g.
`apple-touch-icon.8dc5afe6.png`), then rewrites `manifest.json`'s `icons`
array and `index.html`'s `<link rel="icon">` / `<link
rel="apple-touch-icon">` hrefs to match — no more manually keeping these
in sync. It also deletes the public/ files from any previous run
(differently-hashed or the original un-hashed names) so regenerating
doesn't leave orphaned icon files behind. This means the exact same
problem can't recur even if the artwork changes again later — any future
content change automatically gets a new hash and therefore a URL no
device has ever cached, with zero manual steps.

**Verification performed:** confirmed via `curl` that the server was
already correct *before* concluding this was a client-side caching issue
(important — jumping straight to "must be a cache bug" without ruling out
a real deploy problem first would have been the wrong instinct). After
the fix: `tsc --noEmit` and `vite build` both clean; served the rebuilt
app from the dev server and fetched every `<link>` tag's resolved URL and
every `manifest.json` icon entry directly, confirming `200` responses
with the new hashed filenames and correct pixel dimensions. Deployed to
staging and `curl`'d the live hashed URLs directly to confirm they
100% match the local build (same byte count). **What still can't be
verified from here:** whether iOS actually respects the new URL and shows
the right icon post-reinstall — needs the user's real device again. Given
this is now a genuinely new URL iOS has never seen, there's no plausible
reason left for it to still show stale content, but "no plausible reason"
isn't the same as a confirmed fix — flag this clearly if it happens a
third time, since that would mean the theory here is wrong and something
else is going on.

**What the user should specifically test on their phone:** same as
section 14 — remove the existing home-screen icon (if still present) and
re-add via https://egm-experience-staging.web.app (iOS: Share → Add to
Home Screen). Should now show the real ISS artwork. If it's *still* the
old placeholder after this, that's a strong signal the URL-hash theory is
incomplete and worth a joint debugging session (e.g. checking Safari's
own cache/history for the exact icon URL being requested) rather than
guessing again.

**Minor, not acted on:** noticed while investigating that Firebase
Hosting is serving `Cache-Control: max-age=3600` on every file including
`index.html` (no override in `firebase.json`) — this is Firebase's
default, not something this project explicitly set. Not the cause of this
specific bug (the hash-renamed URLs bypass it entirely, and an hour had
already passed since the user's earlier test), but worth knowing about:
plain content updates to non-icon files (agenda content, etc.) could
theoretically be up to an hour stale on a client that already cached
them. Not worth changing pre-emptively — flagging only in case a future
"my change isn't showing up" report turns out to be this instead of
something more interesting.

---

## 16. Snyk uuid@9.0.1 finding fixed — firebase-admin 13.10.0 → 14.2.0, Node 20 → 22 (this session)

Commit `a53f751`. Snyk flagged `uuid@9.0.1` (CWE-1285, moderate) in
`functions/`, pulled in transitively through `firebase-admin` →
`@google-cloud/firestore`/`@google-cloud/storage` → `google-gax`/`gaxios`/
`teeny-request`. Fixed in `uuid@11.1.1`+.

**Investigated in this order (per the user's request):**
1. `firebase-admin@13.10.0` (current) is the **last** version in the 13.x
   line — no patch exists there that resolves this.
2. Relocking the lockfile doesn't help either — every intermediate package
   (`@google-cloud/firestore`, `google-gax`, `gaxios`, `teeny-request`) was
   already resolved to the maximum version allowed within
   `firebase-admin@13.10.0`'s own declared semver ranges. The fix requires
   a major-version bump of `google-gax`/`gaxios`/`teeny-request`
   specifically — all three dropped `uuid` entirely in favor of
   `crypto.randomUUID()` in their next major, confirmed by checking each
   package's dependency list directly (not by guessing from version
   numbers).
3. `firebase-admin@14.2.0` (latest) pulls all three fixed majors through
   its own declared dependency chain — no override needed for Firestore.
   But 14.x requires Node ≥22, dropping 18/20.

**The real decision — two viable paths, asked the user which to take:**
- **A (chosen): upgrade to Node 22 + firebase-admin 14.2.0.** Confirmed via
  web search that Node 22 is now GA on Firebase Cloud Functions (not an
  experimental/risky runtime choice). This uses firebase-admin's own
  Google-tested dependency chain throughout — no version mismatches
  anywhere.
- **B (rejected): npm `overrides` forcing `gaxios@^7`/`google-gax@^5`/
  `teeny-request@^10` while staying on `firebase-admin@13.10.0` + Node 20.**
  Smaller diff, no runtime bump — but `google-gax@5.0.0`'s own GitHub
  release notes explicitly list "Update `google-auth-library` to v10" as a
  ⚠ BREAKING CHANGE. Forcing that via override would have put our
  **Firestore traffic** (used on literally every request this app makes)
  through a `google-auth-library` v9/v10 split that Google never tested —
  our own explicit auth code stays on v9.x while gax's *internal* auth
  calls would jump to v10. This is exactly the kind of credentials/token
  code path that already caused one real production bug (section 6's IAM
  `signBlob` permission issue) — not a hypothetical risk, a repeat of a
  category of bug this project has already been bitten by once. Checked
  `gaxios@7` and `teeny-request@10`'s own breaking-change notes too — both
  clean (Node-version-only), which is why one narrow override (see below)
  was still fine to keep.

**What actually changed** (`functions/package.json`):
- `engines.node`: `"20"` → `"22"`; `firebase.json`'s functions `runtime`:
  `"nodejs20"` → `"nodejs22"`.
- `firebase-admin`: `^13.10.0` → `^14.2.0`.
- `firebase-functions`: `^6.1.0` → `^7.3.2` — required separately, since
  `firebase-functions@6.x`'s own peer-dependency range only allowed
  `firebase-admin` up to `^13.x`; `7.x` is the first version whose peer
  range includes `^14.0.0`. Checked `firebase-functions` v7's own breaking
  changes too (Node 16 drop, removed the long-deprecated
  `functions.config()`, TS5/ES2022 target) — this codebase uses none of
  the affected APIs (confirmed: no `functions.config()`, no
  `firebase-functions/v1` imports, no `onRequest` handlers — everything is
  `firebase-functions/v2/https`'s `onCall`).
- `@types/node`: `^20.16.11` → `^22.20.1` (matching typings for the new
  runtime).
- **One narrow `overrides` entry remains**, and is intentional:
  `gaxios: "^7.3.0"`, `teeny-request: "^10.1.4"`. Reason: `firebase-admin`'s
  `@google-cloud/storage` *optional* dependency (this app has **zero**
  Storage usage anywhere in `functions/src` — grepped to confirm) has no
  release yet that drops its own vulnerable `uuid`, so without this
  override the finding would persist via that one unused path. Low risk
  specifically *because* it's unused — confirmed both `gaxios` and
  `teeny-request` only ever call `uuid.v4()` (same "not exploitable"
  reasoning already on record for a prior residual finding, see section 5)
  even before considering that the code path never runs.
- **New: explicit `@firebase/app` dependency**, needed for an unrelated
  reason surfaced by this upgrade: `firebase-admin`'s required
  `@firebase/database-compat` dependency does an *unconditional*
  `require("@firebase/app")` despite marking it as an **optional** peer
  dependency — without installing it explicitly, the Functions codebase
  discovery step (which eagerly loads every v2 provider module, including
  Realtime Database, regardless of what a given function actually uses)
  throws `Cannot find module '@firebase/app'` and **no functions load at
  all**. This app has no Realtime Database usage anywhere; the dependency
  exists purely to satisfy that eager `require`. Diagnosed by reading the
  actual emulator stack trace, not guessed.

**Verification performed — real, not just `tsc`:** `npm audit` → 0
vulnerabilities (was 8), confirmed no `uuid` package remains anywhere in
`package-lock.json` at all. `tsc` clean. Ran the local emulator (which
itself failed once before the `@firebase/app` fix, then succeeded) and
called all three functions directly via `curl`:
- `login` with a valid pincode → real signed custom token returned (the
  historically fragile IAM `signBlob` path).
- `login` with a wrong pincode → correct `UNAUTHENTICATED` error, confirms
  `firebase-functions@7`'s "Error Handling Revamp" (v14) didn't change our
  error shapes in a way that matters here.
- `getToday` (exchanged the custom token for a real ID token via the Auth
  emulator's REST API first, then called with it) → correct, fully
  personalized/localized Day 1 agenda returned — confirms the
  Firestore read path.
- `ping` → correct.

Then **deployed to staging and repeated the entire flow against the real
deployed Cloud Functions** (not the emulator) — `firebase deploy --only
functions` confirmed all three functions redeployed as "Node.js 22 (2nd
Gen)", then `login` → real RS256-signed custom token → real ID token via
the actual `identitytoolkit.googleapis.com` REST API → `getToday` → correct
11-session Day 1 response, all against
`https://europe-west4-egm-experience-staging.cloudfunctions.net/*`
directly. This is stronger verification than most recent fixes have had —
no device-dependent behavior involved, so nothing here needs the user to
separately confirm on their phone.

**Not touched:** the dev project's (`sept-1e2g3m`) deployed Cloud
Functions weren't redeployed this session (only staging was, per the
task). The fix is in the source code itself, so the **next** deploy to
dev (or eventual production) picks it up automatically — nothing extra to
remember.

**Also not touched, and not urgent:** `functions/package.json`'s `lint`
script (`eslint src --ext .ts`) fails with "'eslint' is not recognized" —
`eslint` was never actually added as a devDependency, pre-existing and
unrelated to this session's changes. Flagging in case it's confusing to
find next time; not fixed since it wasn't part of this task.

---

## 17. Snyk react-router@7.18.0 CSRF finding — confirmed false positive, no fix applied (this session)

No commit — investigation only, no code changed. Snyk flagged
`react-router@7.18.0` (`web/package.json`) for CWE-352 (CSRF, CVSS 5.9
moderate) via React Router's unstable RSC (React Server Components) APIs.
Snyk itself reports no remediation path exists yet (no patched version
published upstream). The finding is explicit that it's **only exploitable
if the unstable RSC APIs are actually enabled/used**.

**Checked directly, not assumed:**
- Grepped all of `web/src` for `unstable_`, `RSC`, `ServerRouter`,
  `createFromReadableStream`, `react-server`, `server-dom` (case-
  insensitive) — zero real matches (the only hits were unrelated
  `"runnerScore"` i18n strings coincidentally containing "rsc").
- Listed every single `react-router-dom` import across the app (11 files):
  `BrowserRouter`, `Navigate`, `Route`, `Routes`, `NavLink`, `Link`,
  `useParams`, `useNavigate`, `useSearchParams`. All plain, stable,
  long-established client-side router APIs — none of React Router's
  `unstable_`-prefixed RSC surface (`unstable_RSCStaticRouter`,
  `unstable_RSCHydratedRouter`, `createCallServer`, etc.) appears anywhere.
- Confirmed `App.tsx` roots the whole app in `<BrowserRouter>` specifically
  — the classic fully-client-side router, not `unstable_createStaticRouter`
  or any RSC/streaming entry point.
- Checked `web/package.json` and `vite.config.ts` for any RSC-adjacent
  packages or config (`react-server-dom-*`, `@vitejs/plugin-rsc`, `ssr`/
  `rsc` settings) — none present.

**Conclusion:** false positive for this specific app. This is a Vite SPA
built to static files and served from Firebase Hosting (see section 6) —
there is no server runtime here at all that could ever execute React
Server Components or the vulnerable RSC code path, regardless of what
exists in the installed `react-router` package on disk. Per the task's own
instructions, no downgrade or workaround was attempted (none exists to
attempt, and none is needed — there's nothing to fix in how *this app*
uses the library).

**Action for next time:** no code change, nothing to redeploy. Just
periodically re-check whether react-router has shipped a patched version
(Snyk will keep flagging this until they do) — if a fix becomes available,
a plain `npm update react-router react-router-dom` in `web/` should be a
low-risk, drop-in upgrade whenever convenient, not urgent given the
confirmed non-exploitability here.

---

## 18. First real story content ("Arrival ISS HQ NL") + story viewer landscape-photo crop fix (this session)

Commit `ef72b0f`, deployed to staging (hosting rebuilt + Firestore
reseeded — no Cloud Functions redeploy needed, this was purely
content/frontend). The user supplied 4 edited photos (warm cover, a "fade"
photo with dark-gradient-and-caption already baked in as a design
reference, two vivid-filtered photos) to fill in the first real story card
as a test, replacing day-1-item-01's ("Arrival ISS HQ NL" / Dutch:
"Aankomst ISS HQ NL", the "De Meern" HQ location) DRAFT/CONCEPT
placeholder.

**How the photos were retrieved:** same technique as the PWA icon session
(14) — pasted images live in the session's own JSONL transcript, extracted
with a one-off Node script matched against the request's own text to find
the right message. All 4 are 1000×563 JPEGs.

**A real bug found and fixed along the way:** `StoryViewer`'s image slides
used `object-fit: cover` to fill the full-screen portrait overlay
(~9:19.5 on a phone). Simulated the exact crop with `sharp` before writing
any component code (`resize(390, 844, {fit:'cover'})` — matches CSS
`cover` behavior) and found it's a real, high-severity problem for
landscape source photos: cropping a 1.78:1 photo into a ~0.46:1 frame
keeps only the center ~26% of the width. For the reference photo with
baked-in text ("Meet the De Meern Team..."), this cut the heading and both
body lines off mid-word — the photo was **unusable as supplied** in the
app's actual full-screen frame, something no amount of code review would
have caught (this is exactly why CLAUDE.md's "verify with real rendering"
rule exists). Group photos lost more than half their people too. Tried
`sharp`'s content-aware "attention" crop strategy as a middle ground —
better than blind center-crop, but still cut through the caption's full-
width text (confirmed with another rendered simulation) and couldn't
recover a person-only sub-crop wide enough to reframe as a portrait
without going nearly single-person-close.

**Fix:** replaced the crop entirely with a letterbox treatment —
`object-fit: contain` (shows the complete photo, no cropping, ever,
regardless of source aspect ratio) layered over a full-bleed blurred/
darkened copy of the *same* photo as the backdrop (`blur(40px)
brightness(0.55)`, sized `inset:-40px` + `scale(1.1)` so the blur's own
soft edge sits outside the viewport). Verified this specific fix by
re-running the identical crop simulation with the new treatment and
visually confirming the previously-cut caption is now fully intact and
legible, and that group photos keep everyone visible (traded some "full-
bleed hero photo" boldness for guaranteed content-safety — a deliberate,
disclosed tradeoff, not a compromise made silently).

**New, reusable: image captions rendered by the app.** Extended
`StorySlide`'s `image` variant with an optional `caption: { heading,
body? }` (duplicated in both `functions/src/agenda.ts` and
`web/src/lib/agenda.ts`, matching this codebase's existing pattern of not
sharing types between server and client). Rendered as a bold heading +
subtext over a bottom dark-gradient scrim, sitting in the blurred pad area
*below* the letterboxed photo (confirmed via computed geometry: at 375×812,
a 1000×563 photo contains to 375×211 vertically centered — top 300.5,
bottom 511.5 — well clear of the caption's 663.9–812 band, so they never
overlap). This is deliberately **not** baked into the photo file: baked-in
text is exactly what broke under cropping above, and separately can't be
localized like every other piece of copy in this app (`story` slides
aren't per-language today — a pre-existing gap, not something changed or
fixed this session, just newly relevant given baked-in text would make it
worse, not better).

**The 4-slide sequence actually shipped** (`web/public/stories/
day-1-item-01/`, referenced from `functions/scripts/agenda-draft.json`):
1. `01-cover-warm.jpg` — warm-graded, no caption (the entry point, per the
   user's instruction).
2. `02-team-fade.jpg` — the reference photo, used as supplied. Its baked-in
   "Meet the De Meern Team..." text is short/central enough that it reads
   fine under the new letterbox treatment (re-verified after the fix, not
   assumed) — kept as-is rather than re-extracting a caption-free crop
   (tried; the clean top region is too short vertically to reframe as a
   portrait photo without losing most of the group, verified with another
   rendered simulation before abandoning that path).
3. `03-truck-vivid.jpg` — vivid filter, no caption.
4. `04-pizza-vivid.jpg` — vivid filter, **with the new app-rendered
   caption** ("Arrival at De Meern" / "The ISS Netherlands headquarters —
   and a warm welcome to start the week.") — deliberately included so the
   user can compare the baked-in-text slide (2) against the app-rendered
   one (4) side-by-side on their actual phone, since choosing between
   those two approaches for future slides was explicitly left to this
   session's judgment.

**Verification performed:** `tsc`/`build` clean on both `functions/` and
`web/`. Seeded the local emulator with the new content and drove the
*actual* React `StoryViewer` component in the Browser pane — opened the
real story card (a genuine button click via a found-by-text DOM lookup,
not a coordinate click; the pane's `document.hidden` issue from sections
8/11/12 recurred, so coordinate-based `computer` clicks landed on the
wrong element again — same known workaround applied, see those sections),
stepped through all 4 slides, and for each confirmed via computed
styles/DOM: correct image `src`, `object-fit: contain` applied, blur
filter + darken + scale on the backdrop, the caption's gradient/position/
text content on slide 4, and — critically — confirmed the **older**
placeholder slides (plain text-only, and the old placeholder SVG image
with no caption) still render exactly as before with no regression.
Checked the browser console for errors throughout — none. Then redeployed
`web/dist` to staging and reseeded staging's Firestore with the same
content, and confirmed live via `curl`: all 4 image URLs return `200` from
`egm-experience-staging.web.app`, and `getToday` against the real deployed
Cloud Function returns the exact correct story array including the
caption, for the actual staging login flow (pincode → custom token → ID
token → `getToday`), not just the emulator. **What could not be verified
from here:** how the letterbox/blur treatment and the new caption actually
look and feel on a real phone — pixel-level rendering (screenshot) is
outside what this session's tooling could confirm, same limitation as
prior sessions.

**What the user should specifically test on their phone, staging
(https://egm-experience-staging.web.app):** open Home, tap the "Arrival
ISS HQ NL" card (it should show a small azure ring + play badge, per
section 8's story-card signal), and step through all 4 slides. Look for:
whether the letterboxed photo + blurred backdrop looks intentional/good on
a real screen (vs. feeling like "the photo is too small") — this is the
one thing that genuinely can't be judged from a computed-style check, and
is the main open design question from this session; whether slide 2's
baked-in text is legible and well-composed at real size; how slide 4's
app-rendered caption compares to it directly — which one they prefer as
the pattern going forward; and whether the vivid filter (slides 3 and 4)
reads as intended against the warm/fade slides.

**Not done, deliberately out of scope:** no other agenda item's story
content was touched (still placeholders, per section 10's existing note).
No change to the collapsed "What to expect" card itself (no thumbnail
there — tapping opens straight to slide 1; a home-card photo preview would
be a bigger, separate feature). `story` slides still aren't localized
per-language — flagging again since it's now slightly more relevant with
real authored copy in the mix, but still not something this session was
asked to fix.

---

## 19. Story cover photo shown on the "What to expect" card itself (this session, follow-up to 18)

Commit `2d62155`, deployed to staging. Direct follow-up — after seeing
section 18's work live, the user asked for the story's first photo to
show as the card's own preview (not just the icon + colored ring/badge),
so it's immediately obvious a story is waiting behind the card.

**What changed** (`web/src/screens/Home.tsx` / `Home.module.css`): the
"What to expect" card now uses `story[0]`'s photo as its cover, replacing
the generic activity icon, whenever that first slide is a real image.
Bleeds to the card's own edges (negative margin cancelling the card's own
padding) with only the top corners rounded, nesting inside the story
ring's 2px border. Deliberately **excludes** the placeholder SVG
specifically (`/placeholders/story-placeholder.svg`) from being shown as a
thumbnail even though it's technically an `image`-type first slide: that
graphic is a tall portrait image sized for the full-screen story viewer,
and `object-fit: cover` on this small, landscape-ish thumbnail box would
crop it into an unrecognizable sliver rather than reading as "photo coming
soon" — worth remembering if any other full-screen-only placeholder
graphic is ever added, same exclusion logic would need to cover it too.
Falls back to the existing icon for both cases (no story, or story with a
placeholder-only first slide) — no visual change for the 2 remaining Day 1
placeholder story cards or any plain (non-story) card.

**Verification performed:** live in the local emulator (seeded, real
Home.tsx render, not just code reading) — confirmed via DOM/computed
styles: day-1-item-01 shows its actual cover photo
(`01-cover-warm.jpg`, `object-fit: cover`, rounded top corners, `144.8×84`
box against a `1000×563` source — close enough to the source's own ~16:9
ratio that cropping is minor, unlike the full-screen story-viewer case
section 18 had to fix); the two still-placeholder story cards (whose first
slide is placeholder text or the placeholder SVG) correctly still show the
icon, no regression; plain non-story cards unaffected; the story badge
(top-right corner circle) still renders on top of the photo, confirmed via
`elementFromPoint` at the badge's own coordinates resolving to the badge/
icon, not the image underneath. No console errors. `tsc` clean. Deployed
to staging, confirmed the live bundle hash matches this exact build.

**What could not be verified from here, same as section 18:** how this
actually looks on a real phone — small-thumbnail image cropping and the
story ring/badge sitting against a busy photo (vs. the previous plain
white-background icon card) is a genuine visual judgment call that needs
real-device eyes, not a computed-style check.

**What the user should specifically test on their phone, staging
(https://egm-experience-staging.web.app):** on Home's "What to expect"
row, confirm the "Arrival ISS HQ NL" card shows the actual warm cover
photo (not the icon), that it looks like a deliberate photo card rather
than a stretched/cropped mistake, and that the play badge in the corner is
still clearly visible against the photo. Confirm the other two
still-placeholder story cards look unchanged (plain icon, no photo) — they
shouldn't have changed at all.

---

## 20. Story card photo now fills the whole card, no text label (this session, follow-up to 19)

Commit `024ea2d`, deployed to staging. Direct follow-up — after seeing
section 19's top-bleed photo card live (screenshot: photo filling the top
~half, time/title still in a white block below), the user asked for the
card to *be* the photo, full-bleed edge to edge with the text label
removed entirely, matching an Instagram/WhatsApp story-tray preview —
explicitly only for cards with a real photo; placeholder story cards keep
whatever they already show.

**What changed** (`web/src/screens/Home.tsx` / `Home.module.css`): for a
card whose first story slide is a real photo, the button now renders
*only* the `<img>` — no icon, no time, no title — with `padding: 0` on the
card and the image at `width/height: 100%`, `object-fit: cover`,
`border-radius` on all 4 corners (previously only the top 2, from
section 19's top-bleed version). The ring + play badge are unchanged and
are now the *only* visible "this is tappable" signal for these cards.
Height is **not** a fixed value — it comes from `.expectRow`'s existing
flex `align-items: stretch` (the default, already there), so the photo
card automatically matches whatever height the tallest icon+text sibling
in the row renders at. Added a `min-height: 150px` fallback on the photo
card only for the edge case where a row has no icon+text card left to set
that height (not hit today — always at least one placeholder card in the
row currently — but cheap insurance).

**Accessibility, not asked for but necessary:** removing the visible time/
title text would otherwise leave the `<button>` with no accessible name at
all (screen readers would announce nothing useful). Added `aria-label`
(`"{title} — {time}"`) to the button specifically when it's a photo card,
leaving non-photo cards unchanged (they still have their own visible text,
no separate label needed).

**Verification performed:** live in the local emulator, not just code
reading — confirmed via computed styles that the photo card and its
icon+text siblings render at the *identical* height (180.8px, proving
flex-stretch is doing the sizing rather than my min-height fallback, which
never engaged), the image fills to within ~2px of the card's own edge on
all sides (that gap is the existing 2px story-ring border, expected), all
4 corners now rounded (`border-radius: 14px` uniformly, vs. section 19's
top-only rounding), zero time/title DOM nodes present on the photo card,
and the badge still resolves as the topmost element at its own coordinates
(not covered by the photo). Functionally: clicked the photo card and
confirmed the story viewer still opens on the correct session — the
interaction wasn't touched, only removed the visible label, so this was a
"did I break the click handler" sanity check rather than an expected risk
area. Confirmed the 2 still-placeholder story cards and plain non-story
cards are pixel-for-pixel unchanged. No console errors, `tsc` clean.
Deployed to staging, confirmed the live bundle hash matches this exact
build.

**What could not be verified from here, same pattern as every session on
this feature:** whether a text-free, full-bleed photo card actually *reads*
as "tap this for a story" on a real phone without the time/title as a
backup cue — this is the core design question this round is testing, and
it's inherently a real-device judgment call, not something a computed-
style check can answer.

**What the user should specifically test on their phone, staging
(https://egm-experience-staging.web.app):** confirm the "Arrival ISS HQ
NL" card is now the photo edge-to-edge with no visible text under it, the
ring + play badge alone read clearly as "tap for more," and — the actual
open question — whether losing the time/title on the card face feels like
missing information they want back (e.g. "what time is this again, without
tapping in?") or whether the photo-only look is exactly what was wanted.
Also worth a comparison across light/dark mode, since the ring color and
badge shadow were tuned against a white card background originally, not a
busy photo.

---

## 21. Story card pulse + glow, and a real stacking-context bug caught during verification (this session, follow-up to 20)

Commit `05ce749`, deployed to staging. Direct follow-up — after seeing
section 20's text-free full-bleed photo card live, the user asked (as an
open exploratory question, not a direct request) whether a continuously-
playing photo carousel was feasible instead, as another way to make the
"there's a story here" signal land without a text label. Talked through it
briefly: technically not a lot of work (the images are already in the
story data, just needs a per-card interval + crossfade), but decided
together it probably wouldn't be noticeable/worth the added complexity
(JS state, timers, `prefers-reduced-motion` handling for a moving
carousel) for the same signal a much lighter change could give. Settled
instead on: a subtle pulse on the photo + a more vivid ring glow — asked
"how much work is that," confirmed it's CSS-only (no JS/state needed at
all), and built it.

**What changed** (`web/src/screens/Home.tsx` / `Home.module.css`), only
for cards with a real photo (`.expectCardPhoto`):
- The photo gently scales (`1 → 1.035 → 1`) on a ~2.4s loop.
- The ring's glow (a `box-shadow` in the same azure brand color as the
  border — deliberately not a new hue, per CLAUDE.md's design-system rule)
  brightens and softens on the same loop (`0 0 10px 1px rgba(0,132,255,.45)
  → 0 0 16px 3px rgba(0,132,255,.8)`).
- A **static** (non-animated) version of the brighter glow is always
  present as the baseline — `prefers-reduced-motion` users still get the
  more vivid ring the user asked for, just without the pulsing motion; the
  animations themselves are gated behind `@media (prefers-reduced-motion:
  no-preference)`.
- Placeholder story cards and plain cards are completely untouched.

**A necessary structural change:** the pulse's `transform: scale()` needed
a new clip wrapper (`<span class="expectThumbClip">`, `overflow: hidden`)
around the `<img>`, rather than putting `overflow: hidden` on the button
itself — the button already has the story badge as a child, deliberately
positioned half outside the card's box (`top: -7px; right: -7px`), and
`overflow: hidden` on the button would have clipped the badge along with
the photo.

**A real bug found and fixed during verification, not hypothetical:**
forced the animation to its 50% keyframe state (inline style overrides,
since — see below — the animation couldn't be observed running naturally
in this session's tooling) and checked `document.elementFromPoint()` at
the badge's own coordinates. Found the **photo**, not the badge, on top.
Root cause: any non-`none` CSS `transform` makes an element establish its
own stacking context, which then competes with the absolutely-positioned
badge in the same "positioned, z-index:auto" paint layer — since the photo
comes *after* the badge in DOM order, it was winning and covering the
badge for as long as it's mid-transform (i.e. most of every pulse cycle,
not just the exact peak instant). Fixed with an explicit `z-index: 1` on
`.expectStoryBadge`; re-verified at the same forced peak state afterward
and confirmed the badge (specifically hit-tested via its inner SVG path)
is topmost again.

**Verification note — the recurring `document.hidden` tooling issue, and
how it was worked around productively this time:** this session's Browser
pane had the same issue documented in sections 8/11/12/18
(`document.hidden === true`, even after fronting the tab), which throttles
CSS animations exactly like it throttles `requestAnimationFrame` —
confirmed directly by sampling the card's computed `box-shadow` and the
photo's computed `transform` every 400ms across more than one full 2.4s
cycle: the values never changed from their 0%/resting state. Rather than
treating this as a hard verification stop (as prior sessions reasonably
did for canvas/game rendering), forced the animation to its 50% keyframe
state via inline style overrides and inspected the DOM/computed-style/
hit-test results *there* — this is what actually caught the badge-covering
bug above. Also independently confirmed the parsed CSSOM `@keyframes`
rules contain exactly the intended values (both keyframes' `cssText`
printed and checked), as a second, tooling-independent confirmation that
the declarative CSS itself is correct even though it couldn't be watched
running live. `tsc` clean, no console errors throughout. Deployed to
staging, confirmed the live bundle hash matches this exact build.

**What could not be verified from here:** how the pulse *feels* in motion
on a real phone — timing, subtlety, whether 2.4s reads as "alive" or
"distracting" — is inherently a real-device, real-time judgment call that
static computed-style snapshots and forced-keyframe checks can approximate
structurally but can't actually assess as motion.

**What the user should specifically test on their phone, staging
(https://egm-experience-staging.web.app):** watch the "Arrival ISS HQ NL"
card for a few seconds — confirm the photo and ring glow are both
pulsing smoothly (not janky/stuttering), that the play badge stays clearly
visible and on top of the photo throughout the whole cycle (not just at
rest — this is exactly the bug that got fixed, worth specifically watching
through a couple of full pulses), and whether the pulse speed/intensity
feels right or should be tuned (faster/slower, more/less scale, more/less
glow intensity). If the device has "Reduce Motion" enabled in iOS
accessibility settings, also worth a quick check that the ring is still
visibly brighter than a plain story card even without the pulsing motion.

---

## 22. 3 new members (Peter/Maria/Maciej) + Finnish/Polish languages + reduced-schedule mechanism (this session)

Commit `e98921f`, deployed to staging (hosting + functions) and reseeded
(members + agenda). The group grows from 5 to 8 attendees: Peter (Danish,
language already existed), Maria (Finnish, new), Maciej (Polish, new).

### Members

Added to `functions/scripts/seedMembers.ts`'s `REAL_MEMBERS` (dev project,
`sept-1e2g3m`) as `member-peter` / `member-maria` / `member-maciej`, same
shape as the existing 5 (name, language, token, pincode — 18-byte
base64url tokens, collision-checked 4-digit pincodes, generated the same
way as the originals). **Job titles are not stored anywhere** — there's no
role/title field in the member schema at all; the "Role" column in this
doc's own member tables (section 1) is handover documentation only, never
sent to the app, so "use a placeholder" didn't require inventing or
storing anything.

Also added to `functions/scripts/seedStagingMembers.ts` as a **new,
separate** `STAGING_NEW_MEMBERS` array — `staging-peter` / `staging-maria`
/ `staging-maciej` — deliberately named per-person (unlike the existing
`staging-dummy-<lang>` generic-per-language pattern) so the user can
verify these 3 specifically by name on staging, not just "some Finnish
account." Still fully isolated dummy credentials, no relation to the dev
project's real tokens/pincodes.

**These are two different Firebase projects with two different sets of
memberIds for the same 3 conceptual people** — unavoidable given dev and
staging are fully separate projects (see section 6). `agenda-draft.json`'s
`excludeMembers` entries (below) list both ID sets for each person so the
reduced schedule works correctly regardless of which project a request
hits.

### Finnish + Polish languages

`web/src/i18n/index.ts`: `Language` type, `LANGUAGES` array, and
`translations` map extended with `fi`/`pl`. Two new full dictionaries,
`fi.json` and `pl.json` (165 keys each) — verified programmatically to
have **exactly** the same key set as `en.json` (no missing/extra keys)
before considering the translation work done. Also updated:
- `web/src/lib/formatEventDateRange.ts` — added `fi-FI`/`pl-PL` to the
  locale map (used for the "1, 2, 3 September"-style date range via
  `Intl.DateTimeFormat`).
- `web/src/lib/issyLogistics.ts` — added Finnish and Polish keyword sets
  for Ask Issy's deterministic logistics matching (next/location/host).
  This goes beyond "UI strings" narrowly read, but Ask Issy's quick
  questions are core interactive UI in the new languages, not agenda
  content — leaving it English-only would have made the feature silently
  non-functional for these two languages specifically.
- **`LocalizedText`'s shape changed** (both `functions/src/agenda.ts` and
  `web/src/lib/agenda.ts`, which duplicate this type by existing
  convention — see section 18's StorySlide note for the same pattern):
  from `Record<4-or-6-langs, string>` (all keys required) to `{ en: string
  } & Partial<Record<other langs, string>>` — only English is guaranteed.
  This was necessary, not optional: agenda *content* (day/session titles
  in `agenda-draft.json`, ~30 entries) is explicitly **not** being
  translated into fi/pl this session (the user is handling that
  separately), and `localize()` already falls back to `text.en` for a
  missing key at runtime — the type just needed to stop requiring keys
  that the data doesn't have. Confirmed live: a Finnish/Polish member sees
  "Day 1" (the day title, untranslated) and every session title in
  English, with zero errors, exactly the intended graceful fallback.

`LanguageSwitcher.tsx` and `LanguageContext.tsx` needed **no changes** —
both already worked generically off the `LANGUAGES` array / `isLanguage()`
type guard rather than hardcoding 4 languages, so fi/pl "just worked" once
the array grew. Confirmed the `showAllLanguages` 6-button pill (Visit Pass
screen) fits its container without overflow (216.5px pill vs. 375px
mobile viewport) — worth a real-device look anyway since that's still a
computed-geometry check, not an eyeballed one.

### Reduced schedule (placeholder)

New optional `excludeMembers?: string[]` on `SessionDoc`
(`functions/src/agenda.ts`), `SessionEntry` (`seedAgenda.ts`), and in
`agenda-draft.json` itself. A **deny-list**, not an allow-list, and
deliberately so: absent/empty means everyone sees the session (the
default every one of the ~30 existing entries already has, untouched),
so this only needed touching on the specific sessions someone is
*skipping* rather than added to all 30 for everyone else. Filtered in
`getToday()` — `sessionsSnap.docs.filter(d => !excludeMembers?.includes(uid))`
— **before** serialization, so an excluded session is never sent to the
client at all, same treatment as `personalizedStops`' other-members'
entries getting stripped out.

**Placeholder exclusions applied to 5 of the ~30 sessions** (not a final
list — the user will send the real one): Day 1's "Personalized Walk the
Floor" (no personal-stop data exists for these 3 anyway) and "Meet the
management trainees"; Day 2's "Deepdive Commercial" and "Deepdive Smart
FM"; Day 3's second "EGM Meeting — CLT" block. Picked to demonstrate the
mechanism works correctly end-to-end (same days, same general flow, ~17%
fewer sessions) — **replace with the user's real session list once sent,
by editing the `excludeMembers` arrays in `agenda-draft.json` and
re-running `npm run seed:agenda`, no code changes needed** (matches the
existing "edit the JSON, reseed" pattern for all agenda content).

### Two real bugs found and fixed during verification, not hypothetical

1. **JS regex `\b` is ASCII-only.** It's defined off `\w`
   (`[A-Za-z0-9_]`), which doesn't include letters like ä/ö/ą/ł — so a
   keyword *ending* in one, e.g. Finnish "missä", silently never matches
   with a trailing `\b` (the boundary check between "ä" and the following
   whitespace fails, since neither side counts as `\w` to the regex
   engine). Caught by actually clicking Ask Issy's Finnish "Missä se on?"
   quick-question button and getting the generic "I didn't understand"
   fallback instead of a location answer — not something code review would
   have caught. Fixed by switching the `fi`/`pl` keyword sets from `\b` to
   an explicit Unicode-aware boundary: `(?<!\p{L})(word1|word2)(?!\p{L})`
   (`\p{L}` = any letter in any script, requires the `u` flag). The 4
   pre-existing languages (en/nl/da/no) don't have this problem — none of
   their keywords start or end in a non-ASCII letter — so they were left
   on plain `\b`, not touched.
2. **Polish "next" quick-question button text didn't match its own
   keyword list.** The button says "Co dalej?" (`pl.json`'s
   `issyLogisticsQuickNext`) but the keyword regex only had
   next/kolejny-style words, missing "dalej" entirely — same class of bug
   as #1 (silently wrong, not a crash), caught the same way (clicked the
   actual button, got the wrong response). Fixed by adding "dalej" to the
   Polish `next` keyword set. **Then went further than just fixing the one
   instance found**: wrote a small script cross-checking all 6 languages'
   3 quick-question button labels against their own keyword regex
   programmatically, rather than trusting further manual spot-checks — all
   18 combinations pass now, including a re-confirmation that the 4
   pre-existing languages were never broken.

### Verification performed

`tsc`/`build` clean on both `functions/` and `web/`. Local emulator,
seeded fresh, then for real: called `login` → `getToday` via `curl` for
all 3 new members (`member-peter`/`maria`/`maciej`) and confirmed 9
sessions each (11 − 2 excluded on Day 1) plus a regression check that
Kasper (existing real member) still sees the full 11 — no accidental
narrowing of the unrelated 5. Then drove the actual React app in the
Browser pane: logged in as all 3 new dev-project members in turn,
confirmed via full-page text extraction that name/greeting/date-range/nav
copy render correctly in Danish/Finnish/Polish (not just that the data
loaded — the actual rendered strings, e.g. "1, 2, 3 syyskuu" / "1, 2, 3
wrzesień" from `Intl.DateTimeFormat`), confirmed the reduced 9-session
Home list, and confirmed/fixed Ask Issy's quick questions as described
above. No console errors throughout.

Redeployed **both** hosting and Cloud Functions to staging (the
`excludeMembers` filtering is real server-side logic, not just data) and
reseeded staging's members (including the 3 new named accounts) and
agenda. Verified against the **real deployed staging Cloud Functions**
via `curl` (not the emulator): login → token exchange → `getToday` for
`staging-peter`/`staging-maria`/`staging-maciej`, each correctly showing
9 sessions, plus a regression check on `staging-dummy-en` (still 11).
Confirmed the deployed hosting bundle's hash matches the exact build that
was tested locally in the Browser pane, so the (thoroughly tested) local
frontend and the (thoroughly tested) deployed backend are provably the
same code running together.

**What could not be verified from here:** an actual live check of
`https://egm-experience-staging.web.app` itself in the Browser pane — it
started timing out on external-URL navigation partway through this
session (300s timeout, reproduced on both the existing tab and a freshly
created one; `localhost` navigation worked fine throughout the same
session). This is a tooling gap, not a functional unknown — the deployed
backend and the identical frontend build were each separately confirmed
working, just never in combination through an actual browser hitting the
real URL. Worth trying again fresh next session before assuming it's still
broken.

**Not done — a real, actionable gap:** the 3 new members were **not**
seeded to the dev project (`sept-1e2g3m`), where the 5 existing real
members' data lives. `npm run seed` failed with "Could not load the
default credentials" — this session has no Application Default
Credentials configured for that project (only
`functions/staging-service-account.json` exists locally; there's no dev
equivalent). Section 6 implies previous sessions used
`gcloud auth application-default login` interactively, which isn't
something this session could do. **To finish this**: either the user runs
`npm run seed` themselves from `functions/` (after `gcloud auth
application-default login` if needed), or a future session gets a dev
service-account key and runs it. Until then, Peter/Maria/Maciej exist in
code and on staging, but **not** as real accounts on the dev project — if
anyone tries the real member flow there, only the original 5 will work.

**What the user should specifically test on their phone, staging
(https://egm-experience-staging.web.app):**
1. Log in as Peter (pincode `8824`), Maria (`9216`), and Maciej (`4136`) —
   confirm each shows the right name, and Danish/Finnish/Polish UI text
   throughout (not just the visit pass — Home, Day Planning, Ask Issy,
   the bottom nav).
2. Confirm each sees a **shorter** agenda than the original 5 dummy
   accounts — Day 1 should be missing "Personalized Walk the Floor" and
   "Meet the management trainees" specifically.
3. Try Ask Issy's quick-question buttons in Finnish and Polish — should
   get real answers (next session name/time), not the generic fallback.
4. On the Visit Pass screen, confirm all 6 language pills (EN/NL/DA/NO/
   FI/PL) fit on one line without wrapping or overflowing, and that
   switching to each one actually changes the visible language.

---

## 23. Login screen pinned to top in installed-PWA standalone mode — fixed (2026-08-16 session)

**Bug report** (from the user, with a real-device screenshot attached,
`IMG_0472.PNG`): opening the app as an installed PWA before signing in, the
login screen — "Enter your 4-digit pincode" label, the input, and the
Continue button — rendered pinned to the very top of the viewport, cramped
into what looked like one row, overlapping the device status bar. Login was
effectively impossible on a real device in standalone mode.

**Root cause:** `web/src/screens/Login.tsx` never had a corresponding CSS
module — there was no `Login.module.css` at all, and no `className` was
applied anywhere in the component. The label/input/button rendered as raw,
unstyled, default-inline-flow HTML. In a normal mobile browser tab, the
browser's own address-bar chrome happens to push that content down enough
to still be marginally usable; in an installed PWA's standalone display
mode there's no browser chrome at all, so the unstyled content sits flush
against (or behind) the status bar/notch — confirmed by the user's
screenshot.

**Fix:** added `web/src/screens/Login.module.css` (new file) and wired it
into `web/src/screens/Login.tsx`:
- `.page`: `display:flex; flex-direction:column; align-items:center;
  justify-content:center;` with `min-height:100vh` / `100dvh`, which
  centers the card vertically and horizontally in the viewport (fixes
  requirement 1).
- `.form`: `display:flex; flex-direction:column; gap:14px;` — the form's
  children (label, input, button) are now a real vertical stack in DOM
  order label → input → button, instead of default inline flow bunching
  them together (fixes requirement 2).
- `.page` padding on all four sides uses
  `calc(env(safe-area-inset-*, 0px) + 24px)`, matching the existing pattern
  already used in `StoryViewer.module.css` and `BottomNav.module.css`
  elsewhere in this app (fixes requirement 3). This didn't need any
  `display-mode: standalone` media-query branching — `index.html`'s
  viewport meta tag already has `viewport-fit=cover` set app-wide (added in
  the section 7 iOS zoom fix), which is what makes `env(safe-area-inset-*)`
  resolve to real values instead of always `0px` in *both* standalone PWA
  and regular browser-tab contexts. So this fix behaves consistently in
  both, not just standalone.
- Rest of the module: card styling (`--color-card-bg`, `--radius-lg`,
  `--shadow-card`), pill-shaped input/button matching the
  `IssyLogisticsChat` input/button pattern, using design tokens throughout
  so it's on-brand rather than a bare centering patch.

**Verified this session (Browser pane, `npm run dev`, no emulators needed
since the login screen renders before any Firebase call resolves):**
- `npx tsc --noEmit -p .` — clean, no errors.
- DOM order inside `<form>`: `LABEL, INPUT, BUTTON` — confirmed via a live
  `getComputedStyle`/DOM query against the running dev server at
  `http://localhost:5173/login`, mobile viewport (375×812).
- `.page`: computed `display:flex`, `alignItems:center`,
  `justifyContent:center`, `minHeight:812px` (=100dvh at this viewport),
  `padding:24px` (the `env()` term correctly resolves to `0px` in this
  desktop-based tool, which has no real device inset to report).
- `.form`: computed `display:flex`, `flexDirection:column`.
- Confirmed via `document.styleSheets` that the **actual served CSS rule
  text** for `.page`'s padding is
  `calc(env(safe-area-inset-top, 0px) + 24px) ...` etc. — i.e. the `env()`
  expressions are genuinely present in the shipped CSS, not stripped by the
  build, so they'll resolve to the real device inset on an actual phone.
- Confirmed `index.html` still has `viewport-fit=cover` in its viewport
  meta tag (unchanged, pre-existing from section 7).

**Could not verify this session (tooling limitation, same as noted in
earlier sessions):**
- Could not take an actual rendered screenshot in the Browser pane this
  session (`computer` screenshot action failed: "the Browser pane is not
  displayed, so the page is not compositing frames") — verification above
  is DOM/computed-style-based instead of visual.
- Could not load the **live staging URL**
  (`https://egm-experience-staging.web.app/login`) in the Browser pane —
  `navigate` timed out after 300s, the same external-HTTPS-navigation
  issue noted in the previous session's handover. Deploy correctness was
  instead confirmed by comparing hashed bundle filenames
  (`index-BMlDWQAA.js` / `index-DB5uklgw.css`) between the local
  `web/dist/index.html` and a `curl` of the deployed
  `https://egm-experience-staging.web.app/` — they match exactly, so the
  fix is genuinely live.
- Cannot simulate a **real device's actual safe-area-inset pixel values**
  or true `display-mode: standalone` rendering in this tooling at all —
  the reasoning above (viewport-fit=cover is global, so env() behaves
  identically in both contexts) is sound but not a substitute for the
  user's own device check.
- Did not verify the error-message rendering path (wrong pincode →
  `.error` text) — typed input didn't register in the Browser pane this
  session (a separate, known `document.hidden`-related input-event quirk
  in this tooling, not a code issue), and it wasn't part of the bug
  report's 3 numbered requirements. The `.error` class itself is unchanged
  in substance from before (just now has a CSS rule instead of none), so
  this is low-risk, but worth a glance during the user's device check.

**What the user should check on their phone (per their own instruction to
verify by fully logging out, reinstalling/reopening the PWA):** open the
installed PWA fresh (not a browser tab) while signed out, and confirm the
label, pincode input, and Continue button appear as a centered card in the
middle of the screen, clear of the status bar, in that vertical order.

**Follow-up, same session — banner added after the user said yes:** asked
the user whether they wanted the missing ISS banner/logo added; they said
yes. Added a header block above the pincode card: same
`--header-gradient`/`--header-glow` tokens, banner, and "ISS · 125 years"
logo as `ScreenHeader` (the shared chrome on every authenticated screen),
but as a **local copy in `Login.module.css`**, not a reuse of
`ScreenHeader` itself — that component requires a non-optional `title`
heading, always renders a theme toggle, and its `.body` padding reserves
space for the bottom nav (`calc(var(--nav-height) + 20px)`), none of which
fit this pre-auth, nav-less screen. `.page` is now a 2-row flex column:
`.header` (fixed height, top-only `env(safe-area-inset-top)` padding,
`border-radius: 0 0 28px 28px`, matches `StoryViewer`'s top-only
safe-area pattern) followed by `.content` (`flex:1`, centers the existing
card, keeps the left/right/bottom safe-area padding from the first part of
this session).

**⚠ Found but deliberately not touched — worth flagging to the user:**
while building this, confirmed `ScreenHeader.module.css`'s `.header` (the
shared header used on **every authenticated screen** — Home, Day
Planning, Ask Issy, Games, Visit Pass, Session Detail, the game screens,
etc.) has **no `env(safe-area-inset-top)` padding at all** — just
`padding: 14px 16px 34px;`. That means the theme-toggle button and the
ISS logo in the header's top-right corner likely sit under/behind the
status bar or notch in standalone PWA mode on every one of those screens
too, the same root cause as this session's login bug, just less visually
broken because the header background is a solid dark gradient rather than
the page background. Not fixed here — it touches every authenticated
screen's header padding, well beyond today's ask, and deserves its own
explicit go-ahead and real-device check rather than being bundled in
silently.

**Files changed (both rounds this session):** `web/src/screens/Login.tsx`,
`web/src/screens/Login.module.css` (new file). Two commits: `1fa337c`
(centering/stacking/safe-area fix) and `8e36735` (banner/logo header
addition). Both pushed to `origin/main`, both deployed to staging hosting
only (no Cloud Functions or Firestore rules changed, so `--only hosting`
was sufficient each time). Bundle hash after the second deploy:
`index-DmnlJEHC.js` / `index-DRDGZcQE.css` — confirmed to match the
deployed site via `curl`.

---

## 24. Visit-pass top bar overlapping the status bar in standalone PWA mode — fixed (2026-08-16 session, follow-up to 23)

**Bug report** (from the user, with a real-device screenshot,
`IMG_0476.PNG`): the screen right after login — the personal visit-pass
card ("TWOJA OSOBISTA KARTA WIZYTY" in the screenshot, since that test
member's language was Polish) — had its top bar (brand label "ISS · EGM
NETHERLANDS", theme toggle, EN/NL/DA/NO/FI/PL language switcher)
overlapping the device status bar/notch (time, battery, signal icons
drawn right through the label and language pills) when opened as an
installed PWA. User explicitly called this "the same root cause category
as the earlier login-screen bug."

**Root cause — confirmed exactly that:** `web/src/screens/VisitPass.tsx`
renders its own `.page` / `.topBar` (this screen predates `ScreenHeader`
and has always had its own bespoke layout — see the code, not
`ScreenHeader`). `VisitPass.module.css`'s `.page` had
`padding: 14px 16px 40px;` with **no `env(safe-area-inset-top)`** at all —
the identical gap as the pre-fix login screen, just on a different
component. Note: the previous session's end-of-turn message already
flagged this *category* of gap on `ScreenHeader` (used by Home/Day
Planning/Ask Issy/Games/etc.) as worth checking — this bug report turned
out to be a **different, third component** (`VisitPass`) with the same
missing-safe-area root cause, not the one already flagged.
`ScreenHeader.module.css` itself is **still unfixed** — see this
section's last paragraph.

**Fix:** `web/src/screens/VisitPass.module.css`'s `.page` padding changed
from `14px 16px 40px` to
`calc(env(safe-area-inset-top, 0px) + 14px) 16px 40px` — top-only, same
pattern as `StoryViewer` and this session's earlier `Login` fix. One-line
change, no layout restructuring needed here (unlike `Login`, `VisitPass`
already had its content in the right stacking order — just needed the
padding).

**Verified this session — real end-to-end flow, not just DOM inspection,
per the user's explicit instruction:** started the local Firebase
emulators (functions/firestore/auth against `sept-1e2g3m`, with
`EVENT_START_OVERRIDE`/`EVENT_END_OVERRIDE`/`DAY_NUMBER_OVERRIDE` set to
today), ran `npm run seed` (members) and `npm run seed:agenda`, started
the Vite dev server, and drove a **real login** through the actual UI —
filled the pincode field, submitted the form, landed on `/` (VisitPass)
as `DUMMY Member One`. Confirmed via `getComputedStyle` and the raw served
CSS rule text that `.page`'s padding genuinely includes
`calc(env(safe-area-inset-top, 0px) + 14px)` (not stripped by the build).
Then **signed out for real** (clicked Sign out, not a direct URL) and
confirmed landing back on `/login` with the previous session's fix still
fully intact — header (banner+logo) then content (card → form → label →
input → button in that order) — no regression from this change, directly
answering the user's requirement 3. Type-check (`tsc --noEmit`) clean.
Build hash `index-DSg3c0j9.js` / `index-DZhQsuJ_.css` confirmed matching
between local `dist/` and a `curl` of the deployed
`https://egm-experience-staging.web.app/`.

**Could not verify this session (same tooling limitations as section
23):** no actual screenshot (Browser pane screenshot API still fails —
"the Browser pane is not displayed, so the page is not compositing
frames"); true on-device safe-area-inset pixel values and real
`display-mode: standalone` rendering still can't be simulated in this
tooling. The DOM/CSS/real-login verification above is as far as this
tooling can go — needs the user's own device check to fully close out.

**Emulators were stopped and staging was redeployed at the end of this
verification** — local dev state does not persist between sessions per
CLAUDE.md.

**⚠ Still open, not fixed here — same root-cause category, third time
now:** `ScreenHeader.module.css`'s `.header` (shared by every
authenticated tab screen — Home, Day Planning, Ask Issy, Games, Session
Detail, the game screens) **still has no top safe-area padding**, flagged
at the end of the previous session and not yet acted on. Between this
session and the last, the same missing-`env(safe-area-inset-top)` pattern
has now been found and fixed on 2 different screens (`Login`,
`VisitPass`) independently — `ScreenHeader` is the one shared component
still carrying it, affecting the largest surface area (every tab screen).
Worth asking the user for explicit go-ahead to fix it in one pass rather
than waiting for a fourth bug report on a fourth screen.

**Files changed:** `web/src/screens/VisitPass.module.css` only. Committed
as `de03f5e`, pushed to `origin/main`, deployed to staging hosting only.

---

## 25. ScreenHeader safe-area fix — the pattern's third and (for now) final occurrence, applied proactively (2026-08-16 session)

**What happened:** at the end of section 24, the user was asked whether to
proactively fix `ScreenHeader`'s missing safe-area padding rather than
wait for a fourth bug report. They said yes explicitly ("go ahead and fix
ScreenHeader too, proactively"). This section is that fix.

**Fix:** `web/src/components/ScreenHeader.module.css`'s `.header` padding
changed from `14px 16px 34px` to
`calc(env(safe-area-inset-top, 0px) + 14px) 16px 34px` — identical
top-only pattern to the `Login` and `VisitPass` fixes in sections 23–24.
One-line change. `ScreenHeader` is the shared chrome for **every**
authenticated tab screen: Home, Day Planning, Ask Issy, Games, Session
Detail, and the individual game screens (Issy Runner, 2048, Sudoku, Word
Search, Meditation, the generic game placeholder) — all of them render
through this one component, so this single change fixes all of them at
once.

**Verified this session — real end-to-end login again, checked every
route that uses `ScreenHeader`, not just one:** started the local
emulators fresh (functions/firestore/auth against `sept-1e2g3m`, same
`EVENT_START_OVERRIDE`/etc. as before), reseeded (emulator state doesn't
persist across restarts), started the dev server, and:
1. Checked `/login` first — header/content structure intact, no
   regression.
2. Logged in for real through the UI (typed pincode `1001` for `member-01`,
   submitted) — landed on `/` (VisitPass); confirmed its `.page` padding
   still has the `env(safe-area-inset-top)` calc from section 24, no
   regression.
3. Navigated to each `ScreenHeader`-based route in turn — `/home`,
   `/day-planning`, `/issy`, `/games`, `/session/day-1-item-01` — and for
   each one, confirmed via the actual served CSS rule text that
   `.header`'s padding is
   `calc(env(safe-area-inset-top, 0px) + 14px) 16px 34px` (computed value
   `14px 16px 34px` in this desktop tool, since it reports a `0px` inset —
   same as every other `env()` check this project has done, the point is
   confirming the calc expression is genuinely present in the shipped
   CSS, not evaluating what a real device would show).
4. Signed out for real (clicked the actual Sign out button) and landed
   back on `/login` one more time — confirmed intact again.
- Type-check (`tsc --noEmit -p .`) clean throughout.
- Build hash `index-eS5eqsqi.js` / `index-B2Pc58zs.css` confirmed matching
  between local `dist/` and a `curl` of the deployed
  `https://egm-experience-staging.web.app/`.
- Emulators stopped and local dev server stopped at the end of
  verification, per CLAUDE.md.

**Could not verify this session (same tooling limitation noted in
sections 23 and 24):** no actual screenshot — the Browser pane's
screenshot action still fails in this environment ("the Browser pane is
not displayed, so the page is not compositing frames"). All verification
above is real-login-plus-DOM/CSS-inspection, not visual. True on-device
safe-area-inset pixel values and actual `display-mode: standalone`
rendering still can't be simulated in this tooling — needs the user's own
device check across the tabs to fully close out.

**For future reference — this was the third occurrence of the identical
gap, worth knowing if a similar bug surfaces again:** three unrelated
screens (`Login`, `VisitPass`, `ScreenHeader`) each independently had
`padding: <fixed-px-value> ...` with no `env(safe-area-inset-top)` term,
because each screen was built with its own bespoke top section rather
than sharing one. The fix is always the same one-line pattern:
`calc(env(safe-area-inset-top, 0px) + <existing-top-padding>)`,
top-only, wherever a screen's outermost container renders flush to the
top of the viewport. If a new top-overlap bug is reported on yet another
screen, check that screen's own CSS module for this exact pattern first —
`grep -n "safe-area" web/src/**/*.module.css` currently shows it present
on `BottomNav` (bottom-only, always had it), `StoryViewer` (top and
bottom, always had it), `Login`, `VisitPass`, and now `ScreenHeader`. Any
screen *not* in that list that renders its own top-of-viewport chrome is
a candidate for the same gap.

**Files changed:** `web/src/components/ScreenHeader.module.css` only.
Committed as `71430dd`, pushed to `origin/main`, deployed to staging
hosting only (no Cloud Functions or Firestore rules changed).

---

## 26. Staging pincodes stopped working — expired `EVENT_END_OVERRIDE`, not a real bug (2026-08-16 session)

**Report:** the user asked for staging pincodes to share with testers,
then sent a screenshot of pincode `1101` failing with "This experience
has ended." on the (correctly-fixed, per section 23) centered login card.

**Root cause — config staleness, not a code bug:** staging's Cloud
Functions run with a debug override
(`functions/.env.egm-experience-staging`, gitignored) that simulates
"today" so testers see the live Day 1 agenda instead of the real
countdown to the actual Sept 1 event. That file's `EVENT_END_OVERRIDE`
was `2026-08-13T18:00:00+02:00` — set during the 2026-08-06 session (see
section 6) and never revisited. Once the real wall clock passed that
point, `functions/src/auth.ts:33-34`'s login check
(`if (Date.now() >= EVENT_END.getTime()) throw failed-precondition
"This experience has ended."`) started correctly rejecting every login,
regardless of pincode. Confirmed by the user's screenshot showing exactly
that message.

**Two-part fix — both parts were necessary, the first alone wasn't
enough:**
1. Edited `functions/.env.egm-experience-staging`:
   `EVENT_END_OVERRIDE` → `2026-12-31T23:59:59+01:00` (generously past
   the real Sept 1-3 event so this doesn't recur mid-testing).
   `EVENT_START_OVERRIDE` (`2026-07-30`) and `DAY_NUMBER_OVERRIDE=1`
   left unchanged. Rebuilt and redeployed
   (`firebase deploy --only functions --project egm-experience-staging`).
   **This alone was not sufficient** — see next point.
2. Each member document in Firestore carries its own `sessionExpiresAt`
   timestamp, written **once, at seed time**, from whatever `EVENT_END`
   resolved to when `seedStagingMembers.ts` last ran (see
   `functions/scripts/seedStagingMembers.ts:83` and
   `firestore.rules`'s `sessionActive()` function, which reads that
   stored field directly rather than recomputing it). Redeploying
   functions does **not** touch already-written Firestore data, so every
   staging member's `sessionExpiresAt` was still frozen at the old
   2026-08-13 cutoff even after step 1. Firestore security rules then
   denied the member-profile read right after a successful login,
   which `web/src/lib/AuthContext.tsx` treats as a session-expired
   signal and force-signs-out back to `/login` with the same "This
   experience has ended" message — so step 1 alone looked like it hadn't
   worked at all when tested through the real UI. Fixed by re-running
   `scripts/seedStagingMembers.ts` (`{ merge: true }`, so it only updates
   fields, doesn't wipe `progress`/`gameScores` subcollections) with the
   new `EVENT_END_OVERRIDE` in its environment, which re-stamped all 7
   staging members' `sessionExpiresAt` to the new date.
   **Anyone extending `EVENT_END_OVERRIDE` on staging in the future must
   do both steps — redeploy functions AND re-seed members — or logins
   will keep failing even though the Cloud Functions check itself now
   passes.**

**Verified — real end-to-end, on the actual live staging URL, not the
emulator:**
- `curl -X POST` directly against the deployed `login` callable
  (`https://europe-west4-egm-experience-staging.cloudfunctions.net/login`)
  with `{"data":{"pincode":"1101"}}` — got a valid `customToken` back
  (confirmed step 1 alone fixed the *login* check).
- Real browser navigation to `https://egm-experience-staging.web.app/login`
  (external HTTPS navigation worked this time, unlike prior sessions'
  timeouts), typed pincode `1101`, submitted — **still showed "This
  experience has ended"** after step 1 alone, which is what surfaced the
  Firestore `sessionExpiresAt` issue (step 2) rather than it being caught
  by code inspection.
- After step 2 (re-seed), repeated the same real browser login — landed
  on the Visit Pass screen as "STAGING DUMMY (EN)" with no error.
  Navigated to `/home` — full live Day 1 agenda rendered correctly
  (11 sessions, "Up next" card, tomorrow-teaser footer), no console
  errors.

**Files changed:** `functions/.env.egm-experience-staging` only (not
committed — gitignored, local-only config, consistent with how this file
has always been handled). No application code changed. Firestore data
updated directly via the re-seed script (`staging-service-account.json`
credentials), not via a deploy. Nothing to commit/push for this fix
beyond this handover note.

**All 7 staging pincodes now valid again** — see section 6 for the
table (accounts and pincodes themselves are unchanged, only their
expiry moved out).

---

## 27. Issy the Runner — red "blood" particles on hit removed (2026-08-16 session)

**Report:** a real tester found that losing in Issy the Runner (hitting
an obstacle) spawns a burst of small red dots radiating from the
character, which read as blood spatter — not an intended effect for
this audience. User's explicit ask: keep the character-shake feedback,
remove anything blood-suggestive, nothing more.

**Root cause:** `web/src/screens/IssyRunner.tsx`'s collision handler
(previously line ~446) called
`spawnParticles(g, ..., colors.obstacleGround)` on every obstacle hit —
7 small circles (`drawParticle` draws each via `ctx.arc` + `fill`)
launched radially from the impact point in the obstacle's reddish-brown
palette color (`#b3543f` light / `#d9694f` dusk), fading out over 0.45s.
The same `spawnParticles` helper is also used for collectible pickups
(coin/coffee/lightbulb, different color, unrelated to losing) — that
call site was **not** touched, only the hit-collision one.

**Fix:** deleted the single `spawnParticles(...)` call inside the
obstacle-collision branch. Confirmed nothing else in that branch
depends on it: `g.hit = true` / `g.hitTimer = HIT_DURATION` (drives both
the screen-shake in `draw()` — `shake = g.hit ? (g.hitTimer /
HIT_DURATION) * 5 : 0`, and the brief reddish `hitFlash` full-canvas
tint at 0.35 max opacity) are set independently and untouched, so the
character-shake feedback the user explicitly wanted to keep is
unaffected. `g.particles` stays declared/used (still needed for the
collectible-pickup path) so no dead code. One-line removal, no other
changes.

**Deliberately left alone, since the user didn't flag it:** the
full-canvas `hitFlash` tint (a translucent rectangle, not "dots") uses
the same reddish palette color but wasn't what the tester described
("red dots" — plural, small, circular — matches the particle burst, not
a screen-wide flash). Left as-is; a fairly standard "you got hit" game
convention on its own, not particle-based, not raised as an issue.

**Verified:**
- `npx tsc --noEmit -p .` — clean.
- Built and deployed to staging
  (`index-BzdoaOSW.js`/`index-B2Pc58zs.css`, confirmed matching via
  `curl` against the deployed site).
- Logged in for real on the live staging URL (pincode `1101`) and
  started a real run of Issy the Runner.
- **Could not confirm the fix visually in this tooling session** — the
  Browser pane tab reports `document.hidden: true` / `visibilityState:
  "hidden"` even while fronted (a previously-documented limitation in
  this project, see earlier sessions' notes on canvas/rAF work), which
  throttles `requestAnimationFrame` so heavily that the game clock
  barely advances in real time (the game's own frame-delta is capped at
  50ms per rAF callback, so a throttled-to-~1fps hidden tab yields
  roughly a 20x slowdown) — waited a combined ~14 real seconds without
  the player ever reaching the first obstacle, so no collision was
  triggered to observe. Screenshot capture also failed in this session
  ("the Browser pane is not displayed, so the page is not compositing
  frames"), same as prior sessions' canvas-related work.
- Verification instead rests on the code change being small and
  provably scoped: grepped every `spawnParticles` call site (exactly 2
  — the removed hit case and the untouched collectible case) and traced
  the shake/hitFlash logic to confirm it reads only `g.hit`/`g.hitTimer`,
  never `g.particles`.
- **✅ Confirmed by the user after a real play session, same day:** "Confirmed
  and approved great job." No longer an open item.

**Files changed:** `web/src/screens/IssyRunner.tsx` only.

---

## 28. Looping background video on Visit Pass's countdown screen (2026-08-16 session)

**Ask:** the user supplied `countdown_bg_orange.mp4` (18s, 720×1280
portrait, H.264, no audio, already orange-color-graded) and asked for it
as a full-screen, autoplaying, looping, muted background specifically on
"the countdown screen" — with existing content still legible on top,
`object-fit: cover`, and PWA-sensible loading.

**Scope clarification asked up front:** this app has two distinct
countdown views (Home's small inline countdown inside `ScreenHeader`,
and Visit Pass's large "hero" countdown card) and neither was previously
a dedicated full-viewport screen. Asked the user which one; they picked
**Visit Pass** (matches this project's own code comment: `Countdown.tsx`
calls "hero" the variant "used on Visit Pass, where the countdown is the
whole point of the screen") and confirmed the video should sit behind
the **entire page** (top bar, ISS banner, language switcher, the ticket
card itself) rather than just the small countdown card section.

**Implementation, `web/src/screens/VisitPass.tsx` /
`VisitPass.module.css`:**
- Video file copied to `web/src/assets/countdown-bg-orange.mp4`
  (kebab-case, matching this project's asset-naming convention).
  Imported like the existing PNG assets — Vite's default
  `assetsInlineLimit` (4KB) means a 6.4MB file is never inlined into the
  JS bundle; it's copied to `dist/assets/` as its own
  content-hashed file and only referenced by URL (confirmed in the
  actual build output: JS bundle grew by ~1KB, not 6.4MB; the video
  shipped as a separate `countdown-bg-orange-CSzGEh7g.mp4`).
- `<video>` + a `.bgVideoOverlay` tint div are **only rendered when
  `data.phase === "countdown"`** — outside that phase neither element
  enters the DOM at all, so the 6.4MB file is never fetched by members
  who are past the countdown (the vast majority of the event window).
  This is the "lazy load" answer to requirement 3 — no manual
  IntersectionObserver/lazy-loading library needed, React's own
  conditional rendering already does it. No service worker/PWA-precache
  plugin exists in this project (`vite-plugin-pwa` etc. — checked, none
  installed), so there was also no precache config that could have
  eagerly downloaded it for every user; confirmed this by inspecting
  `public/` and `package.json`.
- `<video>`: `autoPlay muted loop playsInline preload="auto"`, `position:
  fixed; inset: 0; object-fit: cover; z-index: 0;`, `pointer-events:
  none`, `aria-hidden="true"` (purely decorative).
- **Real gotcha caught during verification, not by inspection:** React's
  `muted` JSX prop only sets the DOM *property*, never the literal HTML
  *attribute* — confirmed live (`video.muted === true` but
  `hasAttribute('muted') === false` on first render). iOS Safari's
  autoplay gate is known to check for the attribute specifically, so
  added a `useEffect` that explicitly calls
  `video.setAttribute("muted", "")` (plus `video.muted = true` and a
  `.play()` retry, swallowing any rejection) as a belt-and-braces fix on
  top of the JSX props. Re-verified after the fix: all four attributes
  (`autoplay`, `loop`, `muted`, `playsinline`) confirmed present via
  `hasAttribute()` on the real rendered element.
- `.bgVideoOverlay`: `rgba(3, 0, 55, 0.42)` (the brand's own dark navy,
  not plain black) at `z-index: 1`, sitting between the video and a new
  `.content` wrapper (`z-index: 2`) that now holds everything the page
  used to render directly — this is what makes "content renders on top
  of the video" true for every existing element without touching their
  own layout.
- **Legibility required touching more than just the overlay**, since
  `.card`'s own opaque `background: var(--color-card-bg)` sat directly
  behind `.cardBottom` (where the actual countdown digits live) and
  would have fully blocked the video no matter how transparent
  `.cardBottom` was made on its own. Added a matched set of
  countdown-phase-only class variants, applied via
  `${styles.x} ${isCountdown ? styles.xOnVideo : ""}`: `.cardOnVideo`
  (background → transparent, so the video shows through),
  `.cardBottomOnVideo` (sand → `rgba(3, 0, 55, 0.48)`, same dark-navy
  family as the overlay), `.notchOnVideo` (the ticket's "punched hole"
  circles, light page-bg color → the same dark navy, so they don't look
  like a stray bug floating between now-dark sections), `.dashedLineOnVideo`
  (dark divider → light, for contrast against the new dark
  `.cardBottom`), `.brandOnVideo` / `.eyebrowOnVideo` (both were plain
  text with no backdrop of their own, mid-grey → light, relying on
  `.bgVideoOverlay` alone wasn't judged sufficient for these). `.cardTop`
  (name + greeting) was deliberately left untouched — it already uses
  the opaque brand gradient with white text, which reads fine
  unconditionally regardless of what's behind it, so leaving it alone
  avoided an unnecessary edit.
- `Countdown.module.css`'s `"hero"` variant colors (`.number`,
  `.unitLabel`, `.separator`) changed from dark-navy to white/light
  **unconditionally** (not a second variant) — traced that `"hero"` is
  exclusively used inside this one countdown-video context (grepped
  every usage), so there's no other call site whose legibility this
  could break.

**Verified — real rendering, not just code inspection, per the user's
explicit ask:**
- `npx tsc --noEmit -p .` clean.
- Started local emulators with `EVENT_START_OVERRIDE` set to a **future**
  date specifically to reach the countdown phase (staging currently
  can't show it at all — see the open question below), reseeded, logged
  in for real through the UI.
- Confirmed via the live rendered `<video>` element: `autoplay/muted/
  loop/playsInline` all `true`, `paused: false` (actually playing, not
  just configured to), `readyState: 4` (fully loadable), `videoWidth/
  videoHeight: 720×1280` (matches the source exactly), `duration:
  18.03s` (matches "18 seconds"), computed `position: fixed`,
  `object-fit: cover`, `z-index: 0`.
- **Confirmed the loop is real, not just configured:** sampled
  `video.currentTime` twice a few seconds apart — `17.04s` then, after
  waiting, `11.04s` — i.e. it played past the 18.03s end and wrapped
  back around while still `paused: false, ended: false`. This is actual
  observed looping playback, not an attribute check.
- Confirmed via computed styles on the real render: `.card` background
  `rgba(0,0,0,0)` (transparent, video shows through), `.cardBottom`
  `rgba(3,0,55,0.48)`, `.brand` color `rgba(255,255,255,0.85)`,
  `.eyebrow` color `rgba(255,255,255,0.75)`, `Countdown` `.number` color
  `rgb(255,255,255)`, notch backgrounds `rgba(3,0,55,0.48)`, dashed-line
  border `rgba(255,255,255,0.28)` — every conditional class confirmed
  actually applied and resolving to the intended value, not just present
  in the CSS file.
- Built for staging; confirmed in the actual build output that the video
  shipped as its own hashed asset file (`countdown-bg-orange-CSzGEh7g.mp4`,
  6,399.65 kB) separate from the JS bundle. Deployed to staging hosting;
  confirmed via `curl` that the deployed bundle hash matches the local
  build, and that the video asset itself is reachable at its deployed
  URL (`200 OK`, `Content-Length: 6399653`, `Content-Type: video/mp4`).

**Could not verify this session (tooling limitation, consistent with
every prior session's canvas/video work):** no actual screenshot — the
Browser pane's screenshot action still fails ("the Browser pane is not
displayed, so the page is not compositing frames"). Real iOS Safari/PWA
autoplay behavior specifically (the user's stated main worry, "this can
be finicky on iOS") can't be tested from this tooling at all — the
`muted`-attribute fix above is a known, standard mitigation for exactly
this class of problem, but only a real iPhone can confirm it actually
autoplays in installed-PWA standalone mode.

**✅ RESOLVED — fully closed out, same session.** Timeline:
1. User confirmed they wanted to see it on their phone.
   `functions/.env.egm-experience-staging`'s `EVENT_START_OVERRIDE` was
   changed from `2026-07-30` (past — "Day 1 live") to `2026-09-01` (the
   real event date, future relative to today) and Cloud Functions
   redeployed — this temporarily made staging show the pre-event
   countdown to every visitor, not "Day 1 live" content.
   `EVENT_END_OVERRIDE` (2026-12-31) was left unchanged, so no member
   re-seed was needed this time (unlike section 26's fix — that one
   specifically needed a re-seed because it changed `EVENT_END`, which
   is what `sessionExpiresAt` is derived from at seed time; `EVENT_START`
   has no equivalent stored-per-member field).
2. Could not get a final live-browser visual re-check on staging itself
   at that point — the Browser pane's external-HTTPS-navigation issue
   (noted in earlier sessions too) came back mid-verification: `navigate`
   and even a same-tab `location.reload()` both hung for 300s against
   `egm-experience-staging.web.app` specifically, while a same-origin
   `localhost:5173` tab responded instantly in the same moment,
   confirming it was connectivity to the external site, not the tool
   itself. Relied instead on the identical code already fully verified
   locally via emulator, a direct `curl` against the redeployed `login`
   function succeeding, and the deploy log confirming the new env values
   loaded — then had the user check on their own real phone, which is
   the verification that actually matters here.
3. **User confirmed on their phone: "Super!! It looks amazing!!"**
4. `EVENT_START_OVERRIDE` reverted back to `2026-07-30T00:00:00+02:00`
   and Cloud Functions redeployed again. Confirmed via `curl` (login
   still succeeds) and a real browser check (fresh tab, real navigation
   — the external-navigation issue had cleared by this point — showing
   "VALID / 1, 2, 3 September / Enter my day →", i.e. the ticket/barcode
   view, not the countdown) that staging is genuinely back to "Day 1
   live" for everyone. No open items remain from this round.

**Files changed:** `web/src/screens/VisitPass.tsx`,
`web/src/screens/VisitPass.module.css`,
`web/src/components/Countdown.module.css`,
`web/src/assets/countdown-bg-orange.mp4` (new binary asset, 6.4MB).

---

## 29. Story cards decoupled from agenda sessions into 3 time-gated categories (2026-08-16 session)

**Ask:** story cards (the Instagram-Stories-style photo/caption viewer,
previously one card per agenda session that happened to carry a `story`
field) were restructured into 3 independent categories per event day —
**Start of day** (unlocks 05:00), **Mid-day** (11:00), **End of day**
(16:00), cumulative (by 16:00 all 3 categories are visible). Exact card
counts per category are explicitly undecided — this session built the
mechanism with placeholder content, real content to follow.

**Two decisions confirmed with the user before implementing** (see the
plan file this session used, `C:\Users\Natas\.claude\plans\crispy-
twirling-hummingbird.md`, for the full writeup): (1) this **replaces**
Home's "What to expect" row entirely — the full agenda stays reachable
on the Day Planning tab regardless; (2) the 3 sessions that had `story`
content before this (Day 1, 11:15–11:30: "Arrival ISS HQ NL" real
photos + 2 placeholder-only) **migrated into Day 1's Start-of-day
category**, keeping their original titles/content.

**Data model — new `storyCards` Firestore collection**, flat top-level
(matches `sessions`' convention: a `dayId` field, not a subcollection),
doc ID `${dayId}-${category}-${order}` (e.g. `day-1-start-01`):
`{dayId, category: "start"|"mid"|"end", order, title, slides, updatedAt}`.
Security rule identical to `days`/`sessions` (`allow read, write: if
false` — only `getToday` ever reads it, via the Admin SDK).

**Server-side unlock logic** (`functions/src/config.ts`): new
`storyUnlockThresholds(boundary)` derives each day's 05:00/11:00/16:00
as plain ms arithmetic off `boundary.start` (always local midnight,
Europe/Amsterdam — true in production and in the emulator/staging
override convention) — no new hardcoded date literals, no timezone
library. Cumulative behavior falls out for free: thresholds are strictly
increasing, so checking each category independently against its own
threshold already means "past end ⇒ past mid and start too", no
special-case OR-ing needed. `DayBoundary` is now exported (was
previously module-private) so `agenda.ts` can type against it.
`functions/src/agenda.ts`'s `getToday` fetches today's `storyCards`,
groups by category, sorts by `order`, and returns a fixed 3-entry
`storyCategories` array — locked categories still report `unlocksAt`
(so the client can show "unlocks at HH:MM") but always `cards: []`,
same minimal-disclosure shape `nextDayPreview` already uses for
tomorrow's teaser. `Session`/`SessionDoc` no longer carry a `story`
field at all — grepped every reference project-wide first to confirm
only `Home.tsx` and `serializeSession` ever read it, so the removal was
safe.

**Seed data**: extended `seedAgenda.ts` (not a new script — same
Admin SDK init, same `"seed"` composite, same wipe-then-reseed
idempotency pattern via a new `clearExistingStoryCards()`) and
`agenda-draft.json` gained a top-level `"storyCards"` array. Migrated
the 3 existing stories into `day-1/start`; added 1 placeholder card
(`/placeholders/story-placeholder.svg` + "Coming soon" title/text,
same convention as existing placeholder content) to every other
(day, category) pair — `day-1/mid`, `day-1/end`, and all 3 categories
on `day-2`/`day-3` — so the mechanism is fully testable/demoable across
every day, not just day 1.

**Client**: `web/src/lib/agenda.ts` gained `StoryCategory`, `StoryCard`,
`StoryCategorySection` types and `TodayResult`'s `"live"` variant gained
`storyCategories`; `Session.story` removed. `web/src/components/
StoryViewer.tsx` needed **zero changes** — it was already fully
decoupled from `Session` (`{slides, title, onClose}` only).
`web/src/screens/Home.tsx`'s "What to expect" block now maps over
`data.storyCategories` instead of `data.sessions`: locked categories
show a quiet, non-interactive "unlocks at HH:MM" placeholder (reusing
`.nextDayHeadsUp`'s muted/italic/dashed visual language); an unlocked
category with zero cards (any day/category with nothing authored past
the placeholders) is hidden entirely rather than shown as an empty
section.

**Dead-code cleanup, caused directly by this change**: `ACTIVITY_ICONS`
(session-title-based icon inference) and its 6 backing icon components
(`TravelIcon`/`WelcomeIcon`/`TourIcon`/`PresentationIcon`/`LunchIcon`/
`MeetingIcon`) plus the whole `web/src/lib/activityType.ts` file were
Home.tsx's only consumer — confirmed via grep after the restructure,
then removed rather than left as orphaned dead code. Story cards now
use the existing generic `SparkleIcon` as their no-photo-yet fallback
face (same icon `ACTIVITY_ICONS.generic` already pointed to).

**i18n**: 4 new keys (`storyCategoryStart`/`Mid`/`End`,
`storyCategoryLocked` with a `{time}` placeholder) added to all 6
language files — verified all 6 still have exactly matching key counts
(169 each) after the edit.

**Verified — real end-to-end, not just code inspection**, via the local
emulator, restarting with a different `NOW_OVERRIDE` for each threshold
(re-seeding after each restart, since the Firestore emulator doesn't
persist across restarts):
- Hit a **real crash on the first attempt** (`Cannot read properties of
  undefined (reading 'map')` in Home.tsx) — `firebase emulators:start`
  does **not** auto-run the functions build step (that's a
  `predeploy` hook, `deploy`-only), so the emulator was serving stale
  pre-change compiled JS. Fixed by explicitly `npm run build` before
  every subsequent emulator start — worth remembering for next time
  this trips someone up again.
- `04:00` (before all thresholds): all 3 categories correctly locked,
  each with the correct "unlocks at" time.
- `06:00`: **only Start unlocked** — all 3 migrated cards render
  correctly (confirmed via the accessibility tree: the real-photo
  "Arrival ISS HQ NL" card has no visible label, per the by-design
  photo-only face, but a correct `aria-label`; the 2 placeholder cards
  show their titles). Opened both the real-photo card and a placeholder
  card through `StoryViewer` — both work identically to before
  (slide nav, correct title, close button).
- `12:00`: Start+Mid unlocked, End still locked.
- `17:00`: **all 3 unlocked simultaneously** — concrete proof of
  cumulative behavior, not just each threshold working in isolation.
- Day Planning tab confirmed unaffected throughout — the 3 migrated
  sessions render as plain time+title rows, no story UI (never had any).
- Spot-checked `DAY_NUMBER_OVERRIDE=2`: Start+Mid unlocked, End locked,
  using day 2's own placeholder cards and its own boundary — confirms
  the mechanism isn't accidentally day-1-specific.
- `tsc --noEmit` clean on both `functions/` and `web/` throughout.
- Deployed to staging (Firestore rules, functions, re-seeded agenda,
  hosting) and re-verified live on the actual staging URL: logged in
  for real (pincode `1101`), confirmed Home shows all 3 categories
  unlocked (staging's simulated day is far enough past 2026-07-30 that
  every threshold has passed) with the correct cards, and confirmed Day
  Planning is unaffected there too. Deployed bundle hash confirmed
  matching via `curl`.

**Files changed:** `functions/src/config.ts`, `functions/src/agenda.ts`,
`functions/scripts/seedAgenda.ts`, `functions/scripts/agenda-draft.json`,
`firestore.rules`, `web/src/lib/agenda.ts`, `web/src/screens/Home.tsx`,
`web/src/screens/Home.module.css`, `web/src/icons/index.tsx` (removed
dead code), `web/src/lib/activityType.ts` (deleted), all 6
`web/src/i18n/*.json`.

---

## 30. Story cards: flattened back to one row + watched-state reordering (2026-08-16 session, follow-up to 29)

**Feedback on section 29, same session:** after seeing the 3-category
layout on a real screenshot, the user asked for two changes: (1) the
visual "look and feel must remain the same as before" — no separate
Start/Mid/End sections shown in the UI at all, just one row under "What
to expect", same as pre-section-29; the start/mid/end **mechanism**
(server-side unlock timing) stays exactly as built, they'll just decide
card-to-category assignment "in the background" going forward — this
is a **display-layer-only** reversion, nothing in `functions/` changed.
(2) New behavior: cards the member has already opened should visually
move to the left, so the boundary between "already watched" and "not
yet watched" makes it obvious what's next.

**Layout change:** `Home.tsx`'s per-category `.map()` (3 headed
sections, one `.expectRow` each, a locked "unlocks at HH:MM"
placeholder for not-yet-unlocked categories) replaced with a single
flatten step — `data.storyCategories.flatMap((section) => section.cards)`
— feeding one `.expectRow`, exactly matching the pre-section-29 DOM
shape. Since a locked category's `cards` array is always `[]` (enforced
server-side, unchanged), flattening naturally only ever lists what's
actually available right now — no client-side unlock check needed, and
nothing about locked categories is shown or hinted at anymore.

**Watched-state, new mechanism:** reused the exact pattern
`SessionDetail.tsx` already established for session attendance —
direct client writes to `members/{uid}/progress/{docId}` (no Cloud
Function, no `firestore.rules` change needed; the existing
`match /progress/{sessionId} { allow read, write: if isOwner(memberId)
&& sessionActive(memberId); }` rule already covers any doc ID under
that subcollection, and session IDs like `day-1-item-01` can never
collide with story card IDs like `day-1-start-01`). Opening a card
(`openCard()`) writes `{completedAt: serverTimestamp()}` to
`progress/{card.id}` if not already watched; a `onSnapshot` on the
whole `progress` collection (not a single doc, since Home needs every
card's watched-state at once) keeps a `watchedIds` Set in React state,
live. The row order is a stable partition —
`[...watched-in-original-order, ...unwatched-in-original-order]` — so
watching a card later in the row doesn't reshuffle the rest, it just
moves that one card into the watched block while everything else keeps
its relative position.

**Verified — real end-to-end, both locally and on staging:**
- Local emulator: confirmed single-row layout (no section headers, no
  locked placeholders) with `NOW_OVERRIDE=17:00` (all 3 real thresholds
  unlocked → 5 cards in one row, start→mid→end order, matching
  pre-section-29 visuals exactly).
- Clicked a card **not** at the front (3rd of 5) — confirmed via the
  accessibility tree that it moved to the front of the row
  **immediately**, before even closing the `StoryViewer` dialog (the
  `onSnapshot` listener picks up Firestore's local-write echo
  instantly). `StoryViewer` itself opened and behaved identically to
  before (slide nav, close button).
- **Confirmed persistence is real, not just local React state**: did a
  full page reload (not SPA navigation) after closing the dialog —
  the watched card was still first, proving the Firestore write
  genuinely landed, not just an optimistic in-memory reorder.
- Watched a 2nd card (originally 1st in the row) — confirmed it
  landed as the 2nd item in the watched block (after the
  already-watched 3rd-original card, before the still-unwatched
  cards) — i.e. watched cards keep their **original authored order**
  among themselves, not "most-recently-watched-first". Deliberate
  choice over a recency-based order: calmer, doesn't reshuffle
  previously-watched cards relative to each other every time a new one
  is watched.
- Day Planning tab reconfirmed unaffected.
- `tsc --noEmit` clean on both `functions/` and `web/` (no `functions/`
  changes this round, so no rebuild/redeploy of Cloud Functions or
  Firestore rules was needed — hosting-only deploy).
- Deployed to staging; **hit and worked around a real "stale tab"
  gotcha during this specific verification**: SPA-style navigation
  (`history.pushState` + `popstate`, the workaround this project has
  used all session for the external-navigation timeout issue) does
  **not** pick up a newly deployed JS bundle in an already-open tab —
  the tab kept showing the OLD 3-category layout after deploy until an
  actual `location.reload()` (full page reload) was forced. Worth
  remembering: after any deploy, a tab that was already open needs a
  real reload, not just a client-side route change, to see the new
  code. After reloading, re-verified single-row layout and immediate
  watched-reordering both work correctly on the live staging URL too
  (real login, pincode `1102`).

**Files changed:** `web/src/screens/Home.tsx`,
`web/src/screens/Home.module.css`, all 6 `web/src/i18n/*.json` (removed
the 4 now-dead `storyCategory*` keys added in section 29 — back to 165
keys each, still matching across all 6). No `functions/` or
`firestore.rules` changes this round.

---

## 31. Story cards: order stays stable, watched shown via grey ring instead of moving (2026-08-16 session, follow-up to 30)

**Feedback on round 9/section 30, same session:** the reorder-to-the-
left behavior was wrong — members can still scroll back through the row
to a story they've already watched, so moving cards around actively
worked against that. Two changes requested: (1) card order must stay
exactly as returned by the server (start→mid→end, never reshuffled);
(2) watched state should instead be shown by turning the card's blue
ring light grey and stopping its pulse animation.

**Change:** removed the `[...watched, ...unwatched]` partition entirely
— `availableStoryCards` (the flattened list from section 30) is now
rendered directly, in server order, full stop. Watched state still
comes from the same `watchedIds` Set (unchanged — still
`members/{uid}/progress/{cardId}`, still a live `onSnapshot`), but now
drives a new `.expectCardWatched` class instead of sort position: sets
`border-color: var(--color-border)` (the app's standard neutral
grey — same token used everywhere else in the app, correctly resolves
to a different, appropriate grey in dark mode too, not a hardcoded
light-mode-only hex), `box-shadow: var(--shadow-card)` (reverts to the
plain default card shadow, replacing the blue glow), and
`animation: none` on both the card itself (stops the glow-pulse
keyframe) and `.expectThumbFull` (stops the photo's scale-pulse) via a
descendant selector. Placed after `.expectCardStory`/`.expectCardPhoto`
in the stylesheet so it wins the cascade at equal selector specificity.

**Verified — real computed-style checks, not just visual inspection,
both locally and on live staging:**
- Captured baseline computed styles (`borderColor`, `boxShadow`,
  `animationName`) for all 5 unlocked cards before watching anything —
  confirmed all blue, only the one real-photo card animating.
- Watched the real-photo card specifically (the one with an active
  pulse) — confirmed via `getComputedStyle` that `animationName`
  flipped from `expectCardGlowPulse...` to `none`, `borderColor`
  flipped from `rgb(0, 132, 255)` to `rgb(230, 230, 236)` (exactly
  `--color-border`'s light-mode hex, `#e6e6ec`), and the thumbnail
  `<img>`'s own `animationName` also flipped to `none` — and confirmed
  **row order was completely unchanged** (same 5 labels, same
  positions).
- Confirmed the grey state **persists across a full page reload** (not
  just in-memory) — same as before, this is a real Firestore write.
- **Hit a second real "stale content" issue this round, different from
  section 30's stale-tab one**: even a **brand-new** browser tab
  (`tabs_create`, not a reused one) initially rendered the OLD 3-
  category layout with the pre-deploy bundle hash, despite `curl`
  already confirming the new bundle was live — resolved itself after
  one `location.reload()` a few seconds later. Read as CDN edge-cache
  propagation lag right after a Firebase Hosting deploy, not a bug in
  the shipped code — confirmed by checking `document.scripts[].src`
  directly against the known-correct hash after reloading. Worth
  building in a short pause (or a reload-and-recheck step) immediately
  after a deploy before treating a fresh tab's first render as ground
  truth.
- Reconfirmed on staging with a genuinely fresh member (Peter, pincode
  `8824`, never touched by this feature before): single flat row,
  watched a card, confirmed grey + stopped pulse + unchanged position,
  all live on `egm-experience-staging.web.app`.

**Files changed:** `web/src/screens/Home.tsx`,
`web/src/screens/Home.module.css`. No `functions/`, `firestore.rules`,
or i18n changes this round.

---

## 32. App-wide base font size increased for readability + 2 overflow bugs it exposed (2026-08-20 session)

**Report:** real-device testing feedback — text throughout the app is
too small / hard to read. Explicit ask: a fixed CSS bump (not tied to
any OS-level Dynamic Type/accessibility text-size setting — this is a
PWA and doesn't follow those anyway), scaling proportionally through
the whole type scale, then a visual pass to catch any overflow the
larger text causes.

**Root cause / why this was a one-line fix:** confirmed via
`grep -rn "font-size" --include="*.css"` across the whole `web/src`
tree that **every single font-size declaration in the app (83 of 83)**
is already authored in `rem`, zero `px`. No `html { font-size: ... }`
was set anywhere, so the app was running on the plain 16px browser
default. Added `html { font-size: 18px; }` to `web/src/styles/
global.css` — a 12.5% increase — which cascades proportionally through
literally every heading, body string, label, and button in the app in
one place, with no exceptions to chase down.

**Verified via real rendering, not just code inspection, per the
user's explicit instruction:** local emulator + real dummy-member login
through the actual UI, then a screen-by-screen DOM/computed-style pass
(`document.body.scrollWidth` vs `clientWidth`, plus per-element overflow
scans) across all 5 screens named in the request:
- **Home** — clean. (Two things that *looked* like overflow in the raw
  scan turned out to be false positives on closer inspection — the
  Instagram-style story-card badge and the VisitPass ticket-stub's
  "punched hole" notches are both *deliberately* positioned partly
  outside their own box already, unrelated to this change. Confirmed by
  directly measuring title-text bounding boxes against their card boxes
  — text itself fits in every case.)
- **Day Planning** — clean, no changes needed.
- **VisitPass — real bug found and fixed:** the top bar (brand label +
  theme toggle + all 6 language pills) no longer reliably fits on one
  line at 18px base. Added `flex-wrap: wrap` to `.topBar` in
  `VisitPass.module.css` as a safety net — `topBarRight` drops to its
  own line if needed, at full readable pill size, rather than shrinking
  text, clipping, or silently overflowing. Confirmed
  `document.body.scrollWidth === clientWidth` (no page-level scroll) on
  both the local emulator and live staging afterward.
- **Ask Issy — real bug found and fixed:** the chat input + Send button
  row (`IssyLogisticsChat.module.css`, also used on Session Detail's
  own Issy widget) — the `<input>`'s default flex `min-width: auto`
  prevented it from shrinking enough for `flex: 1` to work as intended,
  pushing the Send button ~5px past the row's right edge. Standard fix:
  `min-width: 0` on `.input`, `flex-shrink: 0` on `.send` for extra
  robustness. Confirmed via bounding-rect comparison
  (`sendRect.right <= formRect.right`) before (false) and after (true)
  the fix.
- **Session Detail** — clean; reuses the same chat component just fixed
  above, confirmed the fix carries over here too (tested with a
  longer-title session, "Short tour ISS HQ NL — Koert Marrée
  (Sitemanager)", to stress host/title wrapping specifically). Also
  spot-checked the "Back to Home" link and "I attended this session"
  button don't visually collide now that both have grown — they don't
  (confirmed via bounding-rect: back link ends well above the button
  starts).
- Re-confirmed on the **live staging URL directly** (not just the local
  emulator) after deploying: root font-size is genuinely 18px, and
  VisitPass shows no page-level overflow there either.
- `tsc --noEmit` clean.

**Could not do:** an actual rendered screenshot — the Browser pane's
screenshot capability still isn't available in this environment
("the Browser pane is not displayed, so the page is not compositing
frames"), same limitation noted in every prior session that touched
visual/layout work. All verification above is real DOM/computed-style
measurement against actually-rendered pages (local emulator + live
staging), not static code reading — satisfies the spirit of "verify
with actual rendering" as far as this tooling allows, but a real
screenshot or the user's own device check is still the strongest
confirmation. **Please check readability and layout on your phone** —
that's the one thing this session's tooling genuinely can't substitute
for.

**Files changed:** `web/src/styles/global.css` (the font-size increase),
`web/src/screens/VisitPass.module.css` (top-bar wrap fix),
`web/src/components/IssyLogisticsChat.module.css` (chat input/button
overflow fix). Committed as `eca0ac7`, pushed to `origin/main`, deployed
to staging hosting only (no `functions/`/Firestore changes this round).
Bundle hash `index-BG3kUbFj.js` / `index-BcsO0tCs.css` confirmed
matching between local `dist/` and the deployed site via `curl`.

---

## 33. Full 3-day real-time staging test, shifted to Aug 21–23 (2026-08-20 session)

**Request:** run a full 3-day test on staging that behaves exactly like
production, just shifted 3 weeks earlier and starting immediately — Day
1 unlocks 2026-08-21 00:00 CEST, hard stop (including login) 2026-08-23
18:00 CEST, same 3-day structure and 18:00 cutoff as real production
(Sept 1 → Sept 3), running on the **real clock**, not a forced/mocked
one.

**Two real gaps found and fixed before this could actually work** (not
just an env-var change — see commit `120d0a5`):
1. `functions/src/config.ts`'s `DAY_BOUNDARIES` hardcoded the day-2/
   day-3 splits as literal September dates, completely disconnected
   from `EVENT_START_OVERRIDE`. Every previous staging test used
   `DAY_NUMBER_OVERRIDE` to force a specific day, which bypasses
   `resolveDay()`'s date arithmetic entirely — this was the *first*
   time that arithmetic needed to actually be correct for a shifted
   `EVENT_START`, and it wasn't. Fixed: day boundaries now derive from
   `EVENT_START` via `addDays()`, identical output for the real
   production dates (verified no regression).
2. `functions/scripts/seedAgenda.ts` bakes every session's `startTime`
   into Firestore **at seed time** from `agenda-draft.json`'s hardcoded
   per-day `"date"` fields (`"2026-09-01"` etc.) — entirely separate
   from `EVENT_START`/`EVENT_END`, which are read live per-request. Left
   alone, every session would have stayed dated in real September while
   the unlock window said August — "next session"/Day Planning would
   never have lined up with the actual test window. Added an opt-in
   `applyDateOverride()`: when `EVENT_START_OVERRIDE` is set on the seed
   command, every seeded day's date shifts by the same number of days
   relative to it. `agenda-draft.json` itself is untouched — this only
   ever fires when the env var is explicitly passed.

**A real bug caught during local-emulator dry-run testing, before it
ever touched real staging data:** the first version of
`applyDateOverride()` computed the shifted date via
`new Date(...).toISOString().slice(0,10)` — silently wrong, since CEST
is UTC+2 and `.toISOString()` always renders UTC, so midnight CEST on
Aug 21 came out as `"2026-08-20"`. Caught by seeding into the **local
Firestore emulator** first (never real staging data) and directly
reading back the seeded `days` collection — day-1 showed `2026-08-20`
instead of `2026-08-21`. Fixed with pure calendar-date arithmetic via
`Date.UTC()`/`getUTCFullYear()` etc., never converting through a real
timezone. Re-verified against the emulator afterward: `day-1 →
2026-08-21`, `day-2 → 2026-08-22`, `day-3 → 2026-08-23`, and the
existing HH:MM-within-a-day parsing (unaffected by this bug, confirmed
separately) still landed correctly (`11:15 CEST → 09:15 UTC` ✓).

**Deployed and re-seeded for real, in this order:**
1. `functions/.env.egm-experience-staging` updated:
   `EVENT_START_OVERRIDE=2026-08-21T00:00:00+02:00`,
   `EVENT_END_OVERRIDE=2026-08-23T18:00:00+02:00`, and —
   deliberately — **`DAY_NUMBER_OVERRIDE` and `NOW_OVERRIDE` removed**
   (both were present from earlier sessions' testing). Forcing either
   one bypasses the real date arithmetic this test specifically needs
   exercised.
2. `firebase deploy --only functions --project egm-experience-staging`
   — confirmed via the deploy log loading the updated env file.
3. Re-seeded staging for real (`FIREBASE_PROJECT_ID=egm-experience-
   staging`, `staging-service-account.json` credentials, same
   `EVENT_START_OVERRIDE`/`EVENT_END_OVERRIDE` passed on the command
   line): `npm run seed:agenda` (days/sessions/storyCards now dated
   Aug 21–23) and `npm run seed:staging-members` (all 7 staging
   members' `sessionExpiresAt` updated to the new `EVENT_END` — same
   reasoning/necessity as section 26's pincode-expiry fix earlier this
   project's history: `EVENT_END` changing always requires this
   re-seed, or Firestore rules reject logins/reads with the *old*
   stored expiry regardless of what the live config now says).

**Verified against the real deployed staging project, on the real
clock, not the emulator:**
- Direct `curl` against the deployed `login` Cloud Function — pincode
  `1101` succeeds (real time was ~19:50 CEST Aug 20, well before the
  Aug 23 18:00 cutoff, so this alone doesn't prove much beyond "it
  didn't break" — see the real login below for the actual proof).
- **Real browser login through the actual UI** on
  `https://egm-experience-staging.web.app` (not a shortcut/API call):
  landed on the Visit Pass countdown view showing **"WE START IN...
  0D:03H:34M:40S"** and **"21, 22, 23 August"** — both genuinely
  computed from the real wall clock against the new override (not
  mocked), and the event dates are correctly the shifted ones, not the
  real September dates. This is the concrete, real-time confirmation
  the user explicitly asked for.
- **Production safety — verified via mechanism, not direct Firestore
  inspection** (no credentials exist locally for `sept-1e2g3m`'s live
  Firestore — only `staging-service-account.json` exists, same
  documented gap as every prior session): `STAGING_OVERRIDE` is only
  ever loaded by Firebase Functions v2 when the deploy target is the
  exact project ID `egm-experience-staging` (confirmed in this
  session's own deploy log), and no command this session ever deployed
  to or seeded `sept-1e2g3m` with real (non-emulator) Firestore access
  — the only thing touching that project ID at all was the local-
  emulator dry-run, which `FIRESTORE_EMULATOR_HOST` redirects away from
  the real cloud project entirely. Strong mechanism-level guarantee,
  not an eyeballed one — flagging the distinction honestly rather than
  overclaiming a direct check that wasn't actually possible.

**What this session's tooling could NOT verify** (same category of gap
as every prior session): the actual Day 1→2→3 unlock transitions and
the Aug 23 18:00 hard stop happen in real time, after this session
ends — nothing to observe yet. The user's own 3-day test *is* that
verification; nothing further to do here unless something looks wrong
partway through.

**Login credentials for the test**, all currently valid — pincodes
unchanged from section 6, only their underlying `sessionExpiresAt`
(now Aug 23 18:00) and the agenda dates behind them changed:

| Account | Language | Pincode | Full link |
|---|---|---|---|
| English dummy | en | `1101` | https://egm-experience-staging.web.app/login?t=3_EGQ9blPa4e-sMzuPIRiaEs |
| Dutch dummy | nl | `1102` | https://egm-experience-staging.web.app/login?t=Po1I63HGUU87wQnxcmePNFQF |
| Danish dummy | da | `1103` | https://egm-experience-staging.web.app/login?t=hNzqpUar90EvHHc1aeqQcu_V |
| Norwegian dummy | no | `1104` | https://egm-experience-staging.web.app/login?t=eVFHEIyLrZU27dsYN8eTTZHz |
| Peter | da | `8824` | https://egm-experience-staging.web.app/login?t=gotUzlqtSi1vF3jRDDHYzVco |
| Maria | fi | `9216` | https://egm-experience-staging.web.app/login?t=4BMAJvkToywNLREZyHlGWJ7w |
| Maciej | pl | `4136` | https://egm-experience-staging.web.app/login?t=c-MkYo3zYi0LpivPULk5rZ-a |

**Files changed:** `functions/src/config.ts`, `functions/scripts/
seedAgenda.ts` (both committed as `120d0a5`, pushed to `origin/main`),
`functions/.env.egm-experience-staging` (gitignored, staging-only —
not committed by design, same as every prior override change). Cloud
Functions redeployed to staging; Firestore agenda + members re-seeded.
No `web/` changes this round — nothing to build/deploy on the hosting
side.

**When the test window ends (2026-08-23 18:00 CEST or whenever the
user is done with it):** revert `functions/.env.egm-experience-
staging` back to a "Day 1 live, far-future end date" configuration
(same pattern as section 26 — e.g. `EVENT_START_OVERRIDE` in the past,
`EVENT_END_OVERRIDE` months out) so staging goes back to being
generally usable for ad-hoc testing afterward, and re-seed agenda +
members again once reverted. Don't forget the re-seed step — the env
file alone isn't enough, per the two-gap fix above.

**✅ Done — see section 34.**

---

## 34. Staging reverted to always-on "Day 1 live" after the 3-day test window closed (2026-08-24 session)

**Context:** new session, real clock read 2026-08-24 16:22 CEST on
start — past the test's Aug 23 18:00 hard stop, so the 3-day test
(section 33) had already ended on its own. User confirmed they were
done with it and asked to revert staging back so testing could
continue normally.

**Reverted, exactly per section 33's own closing note:**
1. `functions/.env.egm-experience-staging` (gitignored) set back to
   `EVENT_START_OVERRIDE=2026-07-30T00:00:00+02:00`,
   `EVENT_END_OVERRIDE=2026-12-31T23:59:59+01:00`,
   `DAY_NUMBER_OVERRIDE=1` — same values/pattern as every pre-3-day-test
   session. **`DAY_NUMBER_OVERRIDE` matters more than it used to**: with
   section 33's day-boundary fix (`DAY_BOUNDARIES` now derives Day 2/3
   from `EVENT_START` instead of hardcoded literals), leaving it unset
   here would eventually resolve to Day 3 once enough real days pass
   since the July `EVENT_START` — forcing Day 1 explicitly is what
   makes this an intentionally-static "always Day 1" testing config
   rather than a second real-time simulation.
2. `firebase deploy --only functions --project egm-experience-staging`.
3. Re-seeded agenda **without** `EVENT_START_OVERRIDE` on the seed
   command (unlike section 33's setup) — this un-shifts
   `applyDateOverride()`'s effect entirely, so `agenda-draft.json`'s own
   real September dates apply again, not the August test dates.
4. Re-seeded staging members (`STAGING_OVERRIDE=true`,
   `EVENT_END_OVERRIDE=2026-12-31T23:59:59+01:00` on the command) so
   every member's stored `sessionExpiresAt` matches the new far-future
   `EVENT_END` — same necessity as every previous `EVENT_END` change
   this project has made (sections 26, 33).

**Verified via a real login through the actual deployed UI** (not just
a curl/API check): pincode `1101` → Visit Pass shows "VALID / 1, 2, 3
September" (confirms real dates restored, ticket view rather than
countdown or "experience has ended") → Home shows Day 1's full agenda
("Up Next: Arrival ISS HQ NL, 11:15", the full session list) and the
story-cards row (Start category's 3 real+placeholder cards, Mid/End
"Coming soon" — all unlocked, since the Jul 30 base date is far enough
in the past that every story threshold has passed). Matches pre-3-day-
test behavior exactly.

**Files changed:** `functions/.env.egm-experience-staging` only
(gitignored, not committed — same as every prior override change).
Nothing in `origin/main` changed this session; only staging's live
config + Firestore data.

---

## 35. Story cards: accumulate across all days + first slide becomes cover-only (2026-08-24 session, first of a longer todo list — see the quick summary)

**Context:** the 3-day test (sections 33-34) went well, and the user
came back with a longer list for today: update calendars, remove Ask
Issy, add a Dutch monitoring account, add/change story cards, a
goodbye screen, extend the session end by 2 days, push to production,
and member instructions. Agreed an order (recorded in the quick
summary above); this section is the first item actually shipped —
changing the story-card *functionality* before real content gets
authored on top of it (a later item on the list), so content lands on
the finished structure instead of being reshuffled afterward.

**Two changes, both requested with real specificity by the user
(quoted intent captured here since it's easy to mis-scope):**

1. *"Now the cards disappeared at the end of the day. But I want them
   to remain in the screen, so at the end of the 3 days you see the
   whole stretch of stories... the cards should scroll to the front
   automatically, based on the time event."* — `getToday`'s
   `storyCategories` was scoped to *today's* `dayId` only
   (`functions/src/agenda.ts`'s `fetchStoryCategories`), so a day
   rollover made yesterday's cards vanish from the response entirely.
   Changed to fetch every day from 1 up to and including today
   (`DAY_BOUNDARIES.slice(0, boundary.dayNumber)`, never future days —
   same "stays genuinely inaccessible" rule `nextDayPreview` already
   follows) and gate **each day's own cards by that day's own
   thresholds** (`storyUnlockThresholds(thatDaysBoundary)`, not
   today's) — a past day's own thresholds are always already fully
   passed by construction, so its cards come back unlocked with no
   special-casing. Response shape: `storyCategories` entries gained a
   `dayNumber` field and can now have up to 9 entries (3 categories ×
   up to 3 days) instead of always exactly 3.

   Client (`web/src/screens/Home.tsx`): flattens all days' cards into
   the same single row as before (no visual day/category grouping,
   unchanged from section 30's decision), and auto-scrolls on load to
   where *today's* cards start (`todayStartIndex`, found via the
   `dayNumber` tag now carried alongside each flattened card) via
   `scrollIntoView({ inline: "start" })` — so a returning member lands
   on what's new today rather than having to manually scroll past a
   growing multi-day backlog. **Real hooks-rules bug caught and fixed
   before shipping**: the scroll effect and the values it depends on
   were initially placed *after* the component's early returns
   (loading/error/countdown-phase) — a conditionally-called hook,
   which breaks if the phase ever changes without an unmount. Moved
   the whole computation above every early return, guarded with
   `data?.phase === "live" ? ... : []` /`... : -1` instead of skipping
   the hook call itself.

2. *"The first card will only be the banner, but not part of the
   story. So if you click on it, you won't see this picture."* — a
   card's first slide, when it's a real (non-placeholder) photo, is
   already reused as the card's own cover thumbnail on the row (see
   `coverSlideUrl` — pre-existing logic, just factored out into a
   shared helper this round). It was also being shown as the *first
   slide inside the viewer* when opened, i.e. double-duty as both cover
   and content. Added `viewerSlidesFor(card)`: when a card has a real
   cover, the viewer opens on `card.slides.slice(1)` — the cover is
   excluded from the array entirely (not just skipped via an initial
   index), so swiping/tapping backward can't reach it either. Cards
   without a real photo cover are completely unaffected (nothing to
   exclude — `coverSlideUrl` returns `undefined`, `viewerSlidesFor`
   returns the full slide list unchanged). Falls back to the full slide
   list if excluding the cover would ever leave zero slides (a card
   authored with *only* a cover photo and nothing else) — `StoryViewer`
   renders nothing for an empty array, so this avoids a tap that
   silently does nothing.

**Verified end-to-end, not just by reading the code:**
- Local emulator, forced to Day 2 (`DAY_NUMBER_OVERRIDE=2`,
  `NOW_OVERRIDE` late evening so every threshold on both days had
  passed): real login, confirmed **8 cards** render in one row (Day 1's
  5 + Day 2's 3 — not just Day 2's 3), confirmed via each card's
  `offsetLeft` that the row's `scrollLeft` after auto-scroll (802px)
  lands almost exactly on index 5's offset (816px, the first Day-2
  card) — the small gap is scroll-snap/padding rounding, not an error.
  Opened the one real-photo card ("Arrival ISS HQ NL", which turned
  out to have **4** slides, not the 3 remembered from earlier
  sessions — corrected via a direct Firestore read rather than trusting
  memory) and confirmed the viewer opens on the 2nd photo
  (`02-team-fade.jpg`) with 3 progress dots (matching 4 minus the
  excluded cover), and that tapping "previous" while already on the
  first visible slide stays there — the cover is never reachable.
- Redeployed to staging (both `hosting` and `functions`, since this
  touches both), confirmed via bundle-hash `curl` comparison the
  deploy matched. **Real gotcha hit during this exact check**: the
  Browser pane's persistent Chromium profile was still running a
  *stale cached JS bundle* from an earlier deploy this session, even
  in a brand-new tab — confirmed by reading `document.scripts` and
  seeing the old hash. A plain reload wasn't enough; a `?_cb=N`
  cache-busting query string on the URL was what actually forced the
  new bundle to load. Re-ran the cover-slide check against the
  genuinely-new bundle afterward and got the same correct result as
  the emulator. Worth remembering for any future staging check in this
  same browser session: if something looks unexpectedly like "before
  the fix," check `document.scripts`' hash against the just-deployed
  one before concluding the deploy didn't work.
- `tsc --noEmit` clean on both `functions/` and `web/`.

**Files changed:** `functions/src/agenda.ts`, `web/src/lib/agenda.ts`,
`web/src/screens/Home.tsx`. Committed as `5e927d4`, pushed to
`origin/main`, deployed to staging (hosting + functions).

---

## 36. ⚠ Real bug found: `functions/src/lib/` was never committed to git at all (2026-08-24 session)

**Not part of today's requested list — discovered incidentally while
committing item 3 (Ask Issy removal) below, and fixed immediately given
its severity and direct relevance to today's planned production push.**

`functions/.gitignore` had a bare `lib/` pattern (line 1), intended only
for the TypeScript build output (`functions/lib/`, per `tsconfig.json`'s
`outDir: "lib"`). In `.gitignore` syntax, a pattern with no leading `/`
matches at **any depth**, not just the gitignore's own directory — so
it was *also* silently matching `functions/src/lib/`, a real
hand-written source subdirectory. Confirmed via `git ls-files` that
**`functions/src/lib/hash.ts`** (scrypt-based pincode/token hashing —
used by both `seedMembers.ts` at seed time and `auth.ts`'s `login`
function at request time) and **`rateLimit.ts`** (the login rate
limiter) had **never once been committed**, despite being actively
imported and successfully deployed in every session's work up to now —
they only "worked" because every machine that ever built/deployed this
repo happened to already have them sitting on disk locally, never
because they were actually in version control.

**Real-world impact this could have caused:** a genuinely fresh
`git clone` of this repo — which is exactly what migrating to ISS's own
GitHub environment (per `CLAUDE.md`) or onboarding anyone new would
involve — would fail to build `functions/` at all
(`auth.ts` imports `./lib/hash` and `./lib/rateLimit`, both missing).
This would have been a nasty, confusing surprise to hit *during* a
production push, not before it.

**Fix:** anchored the pattern to `/lib/` (leading slash), so it only
matches `functions/lib/` at the `functions/` root — confirmed via
`git check-ignore -v` that the build output is still correctly ignored
and `functions/src/lib/` no longer is — then added the two
previously-untracked files. No behavior change; this is purely a
version-control gap being closed, not a runtime fix.

**Also checked, found clean:** the root `.gitignore` uses fully
-anchored paths throughout (`functions/lib/`, `web/dist/`, etc. — not
bare directory names), so it doesn't have this same class of bug. A
full `git ls-files` vs. on-disk-file diff across `functions/src/` and
`web/src/` turned up no other unexpectedly-untracked source files.

**Files changed:** `functions/.gitignore`,
`functions/src/lib/hash.ts` (newly tracked), `functions/src/lib/
rateLimit.ts` (newly tracked). Committed as `680a4d2`, pushed to
`origin/main`.

---

## 37. Ask Issy removed (2026-08-24 session, item 1 of today's list, done after item 3)

**Scope decided carefully first** — "Issy" is this app's mascot/brand
character and appears in several *unrelated* places that were
deliberately left alone: `IssyRunner.tsx` (the "Issy the Runner"
mini-game, a completely separate feature), and a few internal
localStorage key names (`issyTheme`, `issyLanguageOverride`,
`issy2048HighScore`) that just happen to use "issy" as a naming
prefix. Only the actual **Ask Issy chat feature** (a deterministic
keyword-matcher over the agenda — Task #6, the *real* AI content Q&A,
was always "not started," never built) was removed.

**Deleted entirely:** `web/src/screens/AskIssy.tsx` (the tab screen),
`web/src/screens/IssyPlaceholder.tsx` (the `/session/:id/issy`
sub-screen), `web/src/components/IssyLogisticsChat.tsx` + `.module.css`
(the chat widget, shared between AskIssy and Session Detail),
`web/src/lib/issyLogistics.ts` (the keyword-matching logic).

**Edited:** removed the bottom-nav tab and both routes
(`web/src/App.tsx`, `components/BottomNav.tsx`) and the now-unused
`RobotIcon` (`icons/index.tsx`); removed Session Detail's "Ask Issy"
link and embedded chat widget (`screens/SessionDetail.tsx` +
`.module.css`) — simplified the completed/not-completed branch to just
hide the "Mark attended" button once marked, no replacement action in
its place; removed all 18 Ask-Issy-related i18n keys from **all 6**
language files (scripted the removal with a small Node script so every
file got the exact same 18 keys removed, verified via `git diff` — 18
lines out per file, nothing else touched, no accidental reordering);
updated 3 stale comments elsewhere that referenced Ask Issy as one of
the bottom tabs (`ScreenHeader.tsx`, `TodayContext.tsx`,
`functions/src/lib/rateLimit.ts` — the last one's stale reference was
to the never-built AI Q&A function, doubly moot now).

**Verified via real rendering, not just code inspection**, on both the
local emulator and redeployed staging: bottom nav shows exactly 3 tabs
(Home, Day Planning, Games); navigating to `/issy` directly redirects
gracefully to `/` (the catch-all route); Session Detail shows neither
the "Ask Issy" link nor the chat widget; clicking "Mark attended"
correctly makes the button disappear cleanly with nothing replacing it.
`tsc --noEmit` clean on both `functions/` and `web/`. Staging bundle
size dropped ~12KB (770.97KB → 759.04KB gzipped-source), a sanity
signal matching real code removal. **Same stale-cached-bundle gotcha
from section 35 hit again** when checking the redeployed staging site
— resolved the same way, a `?_cb=N` cache-busting query string.

**Files changed:** see the commit for the full list (18 files: 5
deleted, 6 i18n files, `App.tsx`, `BottomNav.tsx`, `ScreenHeader.tsx`,
`TodayContext.tsx`, `icons/index.tsx`, `SessionDetail.tsx` + `.module.css`).
Committed as `2867331`, pushed to `origin/main`, deployed to staging
(hosting + functions — functions redeployed even though nothing in
`functions/src/` changed *behaviorally* this round, just to keep
staging's deployed functions bit-for-bit in sync with `origin/main`
after section 36's gitignore fix touched tracked function source).

---

## 38. Real EGM member schedule updates applied — Days 1, 2, 3 (2026-08-24 session, item 2 of today's list)

**Received as plain text in chat** (day-by-day "current → change to"
listings, not a file) — asked the user up front how they wanted to send
it and got a direct answer live in the conversation; worked from that
rather than requesting a specific file format.

**Day 1:** "Meet the management trainees" (16:30) dropped entirely.
Walk the Floor now has a short break (15:50) then continues (16:05) in
that slot instead — both new items carry the **same** `excludeMembers`
as the Walk the Floor item itself (Peter/Maria/Maciej), since they're
part of the same activity block. Reworded the hotel-return (17:15) and
dinner (18:30) items, added a new "meet in the lobby" item (18:15)
before dinner. **The Walk the Floor's own per-member `personalizedStops`
were deliberately left completely untouched** — the user explicitly
confirmed those are already correct ("we have the right overview"),
confirmed via a scripted before/after diff that they're byte-identical.

**Day 2:** retitled the 15:30 and 17:00 items only (no time changes) —
"Dutch activity in Amsterdam" instead of the bicycle tour, and the
drinks venue now named (café de Smalle). The 18:00 dinner item was
already word-for-word identical to what the user sent, so left as-is
rather than touched for no reason.

**Day 3 — full rebuild, per the user's explicit "change entirely":**
10 items instead of 9, new times, new order, more specific venue detail
(boardroom 3rd floor, restaurant names), and a new closing item (meeting
Walter Seib at Schiphol). **Deliberately dropped rather than guessed:**
the old day-3 structure had one placeholder `excludeMembers` (on the old
"12:45 EGM Meeting" block, part of the still-placeholder reduced
schedule from section 22) — since the whole day was rebuilt, carrying
that forward onto one of the *new* EGM Meeting blocks would have been
guessing which one, not a real decision. The new day-3 items have **no**
`excludeMembers` at all for now — **flagged as an open question below,
not silently resolved.**

**Translation caveat, explicit in `_status` and repeated here:** every
new/reworded title's nl/da/no text is this AI's own machine translation
of the user's English input, not reviewed by a native speaker. Worth a
real check before the actual event, especially Day 3's entirely-new
Dutch/Danish/Norwegian content.

**Verified via real rendering, not just the JSON:** local emulator,
real login, `DAY_NUMBER_OVERRIDE` forced through 1 and 3 in turn (2
checked via the seed script's own output plus the earlier code diff,
lower risk since it was title-only) — confirmed via the actual Day
Planning and Home screens that all three days render in the correct
order with the correct text, no console errors beyond the same benign
Firestore long-polling noise seen in every prior session. Also scripted
a full before/after diff confirming `days`, `storyCards`, the Walk the
Floor's `personalizedStops`, and every session **not** mentioned in the
user's changes are byte-identical to before — only the intended fields
changed, nothing collateral. Re-seeded staging (`npm run seed:agenda`
against `egm-experience-staging`) and re-confirmed Day 1 live on the
actual deployed site.

**Still needs the user's answer — not resolved this round:** should
Peter/Maria/Maciej (the reduced-schedule members) skip any of Day 3's
3 new EGM Meeting blocks (08:30 / 11:10 / 13:00)? The old placeholder
exclusion was dropped rather than carried forward onto a guess (see
above) — needs a real decision, same category as the still-open
"reduced schedule is a placeholder" item from section 22/10.

**⚠ Reminder — same credential gap noted repeatedly in this doc:** this
update only reached `agenda-draft.json` (source of truth) and staging.
The **dev project (`sept-1e2g3m`), where the 5 real EGM members'
actual credentials live**, still needs `npm run seed:agenda` run
against it too — no local credentials exist for that project (only
`staging-service-account.json`), so this AI cannot do that seed step
itself. Needs the user to run it, or a future session with dev
credentials. Relevant before anyone checks the real member accounts
against this updated schedule.

**Files changed:** `functions/scripts/agenda-draft.json` only.
Committed as `2f627dd`, pushed to `origin/main`. No `web/` or
`functions/src/` changes this round — nothing to build/deploy on the
hosting or functions side, just the Firestore re-seed on staging.

---

## 39. Real Walk the Floor personalized schedule for all 8 members (2026-08-24 session, follow-up to 38)

**Directly resolves the open question from section 38**: it turns out
"Management Trainees/Talent" is one of the Walk the Floor's own 7
rotating stops, not a separate group session — which is exactly why
the top-level "Meet the management trainees" item was correctly
dropped from Day 1 earlier. Also **reverses** something from section
38: the user had said Peter/Maria/Maciej's reduced schedule already
excludes Walk the Floor ("we have the right overview"), then this
round explicitly asked for a schedule to be filled in for those same 3
— treated as confirmation they should now participate, and removed
them from this session's `excludeMembers` accordingly (see below).

**The 5 real members' schedule is exactly what the user sent** — 7
stops each (`Recording for the Placemakers`, `Commercial`,
`Operational Performance`, `P&C / Legal`, `Finance / I&M`, `IT`,
`Management Trainees/Talent`), 14:15–17:15 with a break at
15:50–16:05, each person in a different rotation. Replaced the old
placeholder `personalizedStops` entirely (old data: 6 stops, no break,
ending 16:16 — didn't match the new Day 1 structure from section 38 at
all). One formatting note from the user, addressed: their pasted text
had a stray `"` around "Management Trainees/Talent" from a spreadsheet
copy-paste artifact — read as plain text without the quote mark, as
intended, confirmed with the user mid-task.

**Peter/Maria/Maciej + their `staging-*` test counterparts**: removed
from `excludeMembers` on the Walk the Floor session *and* the 15:50/
16:05 break/continue items (which carried the identical exclusion list
since they were created alongside it). Generated a distinct 7-stop
rotation for each of the 3 — **explicitly this AI's own content, not
user-provided**, per the user's own instruction ("you can fill in").
Used the same rotation-of-a-base-sequence pattern the 5 real members'
data already followed (confirmed mathematically: Mads/Troels/Carl-
Frederik/Liz are each a cyclic rotation of Kasper's exact sequence by
5/3/2/4 positions) for the first 2 (Peter, Maria — the 2 remaining
unused rotation amounts), and a distinct non-cyclic permutation for
Maciej (all 7 possible rotations of the base sequence were already
used by the other 7 people). **Worth a real sanity check** — this AI
has no way to know about actual room capacity or trainee-availability
constraints that might make a specific generated pairing awkward.

**Verified via a real login, not just the JSON** — deliberately chose
Peter over one of the 5 real members for this: `member-peter`'s dev
pincode is visible in `seedMembers.ts` (necessarily, since seed
scripts hash from plaintext) and using it against the **local emulator
only** to verify a development change is a normal, expected use of
that script's own data; none of the 5 original real members' actual
credentials were used or needed. Logged in as Peter (local emulator),
opened Session Detail for the Walk the Floor — his personal schedule
rendered exactly the generated rotation, correctly localized into
Danish (his language) end to end, and Day Planning correctly now shows
the 15:50/16:05 items that were previously hidden for him. Re-seeded
staging and re-confirmed the identical result there via
`staging-peter` (pincode `8824`) on the actual deployed site.

**Files changed:** `functions/scripts/agenda-draft.json` only.
Committed as `a662af5`, pushed to `origin/main`. Staging re-seeded.
Same dev-project credential gap as section 38 still applies — this
update also hasn't reached `sept-1e2g3m` yet.

---

## 40. Two open questions from conversation, no code change (2026-08-24 session)

**No files changed this section** — pure discussion/decisions, recorded
here because both directly affect the upcoming production push (item 9).

**1. Peter's staging login shared with the user**, so they can
independently check the AI-generated Walk the Floor rotation from
section 39 themselves: pincode `8824`, or
`https://egm-experience-staging.web.app/login?t=gotUzlqtSi1vF3jRDDHYzVco`.
Same credential documented in section 6 — nothing new, just handed to
the user directly on request.

**2. ⚠ Firebase project naming — real open decision, unresolved,
directly relevant to the production push.** The user doesn't like the
name `sept-1e2g3m` and asked about renaming it. Explained: a Firebase/
GCP **Project ID is permanent, cannot be renamed** once created — hard
platform limitation. The **display name** (cosmetic, Firebase console
only) *can* be changed freely with zero code impact. A genuinely
different ID would require creating a **brand-new project** and
migrating everything to it (Firestore data, Cloud Functions, Hosting,
manually enabling Firestore/Auth — 2 console clicks, same as staging's
setup in section 6 — new service account key, updating `.firebaserc`
and the app's project-ID fallback string) — comparable in scope to how
`egm-experience-staging` was originally built from scratch.

**Flagged explicitly to the user, not yet decided**: since `sept-1e2g3m`
was originally just "the dev project" (per `CLAUDE.md`'s own framing)
and is a real candidate to just *become* production by default once
item 9 happens, **now is the moment to decide** whether that's actually
wanted, or whether a fresh, deliberately-named project should be stood
up as the real production target instead — deciding this *after*
pushing to production would be far more painful (a second full data/
Auth/Functions migration). **The user is currently generating a new
service account key for `sept-1e2g3m` anyway** (to unblock section 38/
39's re-seed), which is useful regardless of which way this decision
goes — but the underlying "which project becomes production" question
is still open. Whoever picks this up: **ask before assuming
`sept-1e2g3m` is the production target** when item 9 comes up.

---

## Environment reference

### Local dev (emulator) — stopped at end of session

```bash
# From the repo root, with Java on PATH (needed for the Firestore emulator):
JAVA_DIR=$(ls -d "/c/Program Files/Microsoft/jdk-"* | head -1)
export PATH="$JAVA_DIR/bin:$PATH"
export EVENT_START_OVERRIDE="<today's date>T00:00:00+02:00"
export EVENT_END_OVERRIDE="<a week later>T18:00:00+02:00"
export DAY_NUMBER_OVERRIDE=1
npx --yes firebase-tools emulators:start --only functions,firestore,auth --project sept-1e2g3m
```

Then, in `functions/` (the emulator does **not** persist data across
restarts — always re-seed after starting fresh):

```bash
npm run build   # required after any functions/src/*.ts change
npm run seed          # members: 6 dummies + 5 real
npm run seed:agenda
```

Then start the Vite dev server (`web-dev` launch config, port 5173).

### Staging (deployed) — see section 6 for full detail

Live at https://egm-experience-staging.web.app. Re-seed/redeploy commands
are in section 6. Requires `functions/staging-service-account.json`
(gitignored, exists locally — regenerate via the Firebase console if lost).

### Dummy test members — dev project (`sept-1e2g3m`)

| Member | Language | Pincode | Token |
|---|---|---|---|
| member-01 | en | 1001 | DUMMY-TOKEN-AAA111 |
| member-02 | en | 1002 | DUMMY-TOKEN-BBB222 |
| member-03 | nl | 1003 | DUMMY-TOKEN-CCC333 |
| member-04 | nl | 1004 | DUMMY-TOKEN-DDD444 |
| member-05 | da | 1005 | DUMMY-TOKEN-EEE555 |
| member-06 | no | 1006 | DUMMY-TOKEN-FFF666 |

Real members are in section 1's table (dev project only, not staging).
Staging's 4 dummy members are in section 6's table.

**Emulator-only debugging aids** (`functions/src/config.ts`, guarded by
`FUNCTIONS_EMULATOR` **or** `STAGING_OVERRIDE` — see section 6, never
active in production):
- `EVENT_START_OVERRIDE` / `EVENT_END_OVERRIDE` — override the event
  window.
- `DAY_NUMBER_OVERRIDE` — force which day resolves as "today".
- `NOW_OVERRIDE` — simulate a specific moment in time (only
  `agenda.ts`'s `currentSessionId` uses this today).
