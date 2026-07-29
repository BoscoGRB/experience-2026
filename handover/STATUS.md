# Status — Language Switcher Visibility (Task #10)

**Last updated:** 2026-07-29 (later update, same day as the original report).
**Status: NO LONGER REPRODUCING. Root cause still UNCONFIRMED — this is not
being called "fixed."** No code change and no explanation was found that
would account for the switcher going from invisible to visible. Treat this
as "currently working, cause unknown," not as resolved. It could recur.

---

## Latest update (2026-07-29, later same day)

While investigating an unrelated-seeming report ("switcher shows NL/EN for
both 1003 and 1004"), the user retested in **the same real browser/profile**
where the switcher was previously confirmed missing (see "Original problem"
below — the corporate/managed Chrome profile). This time, the switcher
**displayed correctly** for pincodes 1003, 1004, and 1005, in a fresh,
continuous, real session (pincode entry → Visit Pass → Home, no dummy `?t=`
links).

This is the first time the switcher has been confirmed visible in the
environment that originally failed. Nothing we're aware of changed to
explain it:
- No code in `LanguageSwitcher.tsx`, `LanguageContext.tsx`, or
  `ScreenHeader.tsx` was modified between the original failure and this
  retest.
- The only code change in this window was the `react-router-dom` 6→7
  upgrade, which touches routing, not language/header rendering, and every
  other screen/behavior was re-verified unaffected.
- No browser/extension/profile change on the user's side was reported.

**Working theory (unconfirmed):** something in the "leading hypothesis"
below (a corporate endpoint-security/DLP agent or forced extension
interfering with rendering) — if real — could plausibly be intermittent
rather than constant, which would be consistent with "was broken, now isn't,
for no code reason." This is still a guess, not a finding.

**If this recurs:** don't re-investigate from scratch. Go straight to the
DevTools joint debugging session that was already planned (see "Plan for
next session" below) — that step still hasn't actually been done, and is
the fastest way to get real evidence instead of another round of
contradictory reports.

---

## Separate, resolved issue: pincode/language test-data confusion

**Not a bug.** A report that "1004 (assumed Danish) shows NL/EN instead of
DA/EN" turned out to be a mislabeled test pincode, not a code defect.
Traced end-to-end: live Firestore data for `member-04` genuinely has
`language: "nl"`. The switcher was reading and displaying it correctly —
1004 is a second Dutch dummy member, not the Danish one.

**Correct pincode → language mapping** (`functions/scripts/seedMembers.ts`):

| Pincode | Member doc | Language |
|---|---|---|
| 1001 | member-01 | `en` |
| 1002 | member-02 | `en` |
| 1003 | member-03 | `nl` |
| 1004 | member-04 | `nl` |
| 1005 | member-05 | `da` |
| 1006 | member-06 | `no` |

Note there are **two** `en` and **two** `nl` dummy members, and only one
each for `da`/`no` — easy to mis-assume 1004 is the Danish one. Use this
table, not memory, when picking a pincode to test a specific language.

**⚠ Reminder for go-live data:** this is all placeholder/dummy data. Two
dummy members currently share `language: "nl"`, which is exactly the kind
of duplicate that could hide a real mistake later — e.g. if a real member's
`language` field is accidentally left as `"nl"` (or copy-pasted from another
member) instead of their actual language. **Before the event, explicitly
verify each of the 6 real members' `language` field in Firestore matches
their actual assigned language**, not just that the app renders *something*
plausible-looking.

---

## Original problem (as first reported, now not reproducing — see above)

**Symptom (reported by the user, in their real browser):** After signing in
through the normal entry point (pincode or personal link) and clicking
"Enter my day" on the Visit Pass screen, the language switcher pill (which
should sit next to the dark/light-mode toggle, top-left of the header) did
not appear on Home. Confirmed missing in:
- A regular Chrome window (a work/managed profile — visible corporate tabs
  in the tab bar: "ISS Global IT Service...", "Helpdesk: IT Servic...", "ISS
  Global - ISS Wor...").
- A brand-new Incognito window (rules out normal HTTP/JS caching entirely).
- Tested with the Dutch test member specifically; not confirmed at the time
  whether other languages behaved the same way.

**What automated testing showed throughout (Claude's side, always
contradicted the above, both before and after the fix stopped
reproducing):** Every check performed in Claude's own automated browser
tool has always said this works correctly — Firestore data verified
directly, served JS/CSS matched source (ruled out stale bundle/HMR),
screenshots showed the switcher present for all 4 language cases via both
dummy-token links and the full real click-through flow. **Important
caveat:** because the automated tool never reproduced the bug even while it
was actively failing in the user's browser, a "the tool sees it now" result
was never informative about whether the real-browser bug was fixed — only
the user's own browser is informative here. That's still true today.

### Leading hypothesis (still unconfirmed)

The user's test browser is a corporate/managed Chrome profile. Incognito
does **not** bypass everything — enterprise endpoint security agents, DLP
tools, or admin-forced extensions can still inject into or modify pages
inside Incognito, since those typically operate below the
browser-storage/cache layer that Incognito clears. Never confirmed either
way. If it's correct, intermittent behavior (sometimes interfering,
sometimes not) would be consistent with what's been observed.

### What has NOT been tried yet
- Looking at the user's actual browser DevTools Console/Network tab while
  they reproduce it (see "Plan for next session" below) — still the single
  biggest gap, now more useful than ever since we have a "before/after"
  data point but no mechanism.
- Testing on a non-corporate/personal device or browser profile.
- Testing with all extensions disabled.
- Confirming whether other languages (da/no) behaved the same way as nl
  during the original failure (only nl was tested at the time).

---

## Separate bug found and fixed (real bug, unrelated to the above)

While testing the real sign-in flow end-to-end, a genuine race-condition bug
was found and fixed in `web/src/lib/AuthContext.tsx`:

**Bug:** Signing out sets `status` to `"signed-out"`. On the next sign-in,
`onAuthStateChanged` fires with the new user, but nothing reset `status`
away from that stale `"signed-out"` value until the Firestore member-profile
listener confirmed `"signed-in"` — a real async round-trip later. In that
gap, `RequireAuth` read the stale `"signed-out"` and silently redirected
back to `/login` (both navigations use `replace`, so it never showed up in
browser history) — even though sign-in had already fully succeeded
server-side.

**Fix applied:** `onAuthStateChanged`'s callback now sets `status` to
`"loading"` (not left stale) whenever a non-null user comes through, so
`RequireAuth` shows a loading state instead of falsely bouncing back to
`/login`.

**Why this is being called out separately:** This bug was real and is fixed
(verified via multiple full sign-out→sign-in cycles across sessions,
including after the react-router v6→v7 upgrade). But fixing it does not
explain the switcher-visibility behavior above — **don't conflate the
two.**

---

## Exact repro steps (for reference — original failure)

### What Claude's automated testing did (always reported success)
1. Navigate to `localhost:5173/login` (no token in URL, or via dummy `?t=`
   link).
2. Pincode entry or token → auto-navigate to Visit Pass → click "Enter my
   day" → auto-navigate to `/home`.
3. Screenshot/read Home — switcher visible, correct options, correct
   default active language, in every case tested (multiple languages,
   multiple sessions, before and after the router upgrade).

### What the user did (originally reported failure, no longer reproducing)
1. Signed in via the actual/normal entry point (their own real device/link,
   not a dummy `?t=` URL), in a corporate Chrome profile or Incognito.
2. Landed on Visit Pass → clicked "Enter my day" → landed on Home.
3. Switcher not visible next to the moon icon.

**As of 2026-07-29 (later same day):** repeating this exact flow in the same
browser/profile, the switcher now appears correctly. See "Latest update"
above.

---

## Plan for next session, if this recurs: DevTools-based joint debugging

Goal: capture the user's actual Console + Network tab output while they
reproduce the bug themselves, so we're finally looking at the same evidence
instead of two people reporting contradictory results from different
environments. **This has still never actually been done** — do it first if
the symptom comes back, rather than re-running automated checks that have
never been informative for this issue.

**Instructions to give the user (adapt as needed once you're in that
session):**

1. Make sure the dev server + emulators are running (see "Environment"
   below for the exact commands).
2. Open the test URL in their real browser: `localhost:5173/login`.
3. Open DevTools (F12 or right-click → Inspect) **before** logging in.
4. Go to the **Console** tab. Note whether it's showing "All levels" (not
   just "Errors") so warnings/logs aren't hidden.
5. Go to the **Network** tab. Check "Preserve log" (important — otherwise
   the client-side navigation on login will clear the network log).
6. Reproduce exactly: pincode login → Visit Pass → click "Enter my day" →
   Home.
7. On Home, with the switcher not appearing: capture (screenshot or
   copy/paste text of):
   - Every Console message, especially anything in red (errors) or yellow
     (warnings) — including anything from a browser extension.
   - The Network tab: confirm the `getToday` call succeeded (status 200)
     and inspect its **Response** body.
   - In the **Elements** tab, search for the theme-toggle button and check
     whether a sibling element for the language switcher exists in the DOM
     at all, is missing entirely, or is present-but-hidden (check computed
     `display`/`opacity`/`width`).
8. Also worth checking: `chrome://extensions` — anything
   enterprise/security-related installed and enabled? "Allow in Incognito"
   status for each?
9. If possible, try the exact same steps in a non-corporate browser/device
   to see if the result differs.

Bring whatever is captured back to a fresh session and share it directly —
screenshots of the Console/Network/Elements panels are more useful than a
description.

---

## Environment reference

To start the dev server + emulators:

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
npm run seed
```

Then start the Vite dev server (`web-dev` launch config, port 5173).

**Test member credentials (all DUMMY placeholder data) — pincode → language
mapping:**

| Member | Language | Pincode | Token (for `?t=` URL) |
|---|---|---|---|
| member-01 | en | 1001 | DUMMY-TOKEN-AAA111 |
| member-02 | en | 1002 | DUMMY-TOKEN-BBB222 |
| member-03 | nl | 1003 | DUMMY-TOKEN-CCC333 |
| member-04 | nl | 1004 | DUMMY-TOKEN-DDD444 |
| member-05 | da | 1005 | DUMMY-TOKEN-EEE555 |
| member-06 | no | 1006 | DUMMY-TOKEN-FFF666 |

Note: two members share `en`, two share `nl` — when testing a specific
language, check this table rather than assuming from the pincode number.
**Before the real event, verify each of the 6 real members' `language`
field in Firestore actually matches their real assigned language** — the
duplicate `nl` entries here could otherwise mask the same kind of mistake
with real data.

**Emulator-only debugging aids already built in** (see
`functions/src/config.ts`, all guarded by `FUNCTIONS_EMULATOR` so they never
affect production):
- `EVENT_START_OVERRIDE` / `EVENT_END_OVERRIDE` — override the event window.
- `DAY_NUMBER_OVERRIDE` — force which day resolves as "today" (1/2/3).
- `NOW_OVERRIDE` — simulate a specific moment in time for anything using
  `now()` from `config.ts` (currently only used by `agenda.ts`'s
  `currentSessionId` computation).

**Relevant files for this issue:**
- `web/src/lib/LanguageContext.tsx` — `baseLang`/`lang` derivation.
- `web/src/components/LanguageSwitcher.tsx` — the pill component,
  `showAllLanguages` / `variant` props.
- `web/src/components/ScreenHeader.tsx` — `showLanguageSwitcher` prop,
  wires the switcher into the header next to the theme toggle.
- `web/src/lib/AuthContext.tsx` — the separate, fixed sign-out/sign-in bug
  (see above).
- `functions/scripts/seedMembers.ts` — dummy member data, pincode/language
  mapping.
