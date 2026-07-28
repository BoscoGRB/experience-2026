# Status — Language Switcher Visibility (UNRESOLVED)

**Last updated:** 2026-07-29, end of session.
**Status: NOT RESOLVED.** Do not treat this as fixed. A related-but-separate
bug was found and fixed today (see below) — that fix does **not** explain or
resolve the issue described here.

---

## The unresolved problem

**Symptom (reported by the user, in their real browser):** After signing in
through the normal entry point (pincode or personal link) and clicking
"Enter my day" on the Visit Pass screen, the language switcher pill (which
should sit next to the dark/light-mode toggle, top-left of the header) does
not appear on Home. Confirmed missing in:
- A regular Chrome window (a work/managed profile — visible corporate tabs
  in the tab bar: "ISS Global IT Service...", "Helpdesk: IT Servic...", "ISS
  Global - ISS Wor...").
- A brand-new Incognito window (rules out normal HTTP/JS caching entirely).
- Tested with the Dutch test member specifically; not yet confirmed whether
  other languages behave the same way in the user's environment.

**What automated testing shows (Claude's side, contradicts the above):**
Every check performed in Claude's own automated browser tool says this
works correctly:
- Firestore data verified directly via Admin SDK — each member's `language`
  field is correct (`member-03` = `"nl"`, etc.).
- The served JS/CSS from the Vite dev server was fetched directly via
  `curl` and matches the current source exactly (`LanguageContext.tsx`,
  `i18n/index.ts`, `ScreenHeader.tsx`, the compiled CSS module) — ruled out
  a stale-bundle/HMR explanation.
- Actual rendered screenshots (not just DOM/computed-style checks — an
  earlier round of "it's fine, look at the DOM" was correctly rejected by
  the user as insufficient) show the switcher correctly present for all 4
  language cases, both via direct dummy-token links **and** via the full
  real click-through flow (sign out → pincode entry → auto-navigate to
  Visit Pass → click "Enter my day" → Home), repeated twice (Dutch,
  English) in one continuous browser tab.

**This is a real, unexplained contradiction.** Two independent testers
(automated tool vs. the user's real browser), same running dev server
(confirmed only one Vite process, one Functions/Auth emulator process, one
Firestore emulator process — no duplicate instances), same source code, same
Firestore data — different visible results. Nobody has yet looked at the
user's actual browser Console/Network tab while reproducing it. That is the
single most important next step and hasn't happened yet.

### Leading hypothesis (unconfirmed)

The user's test browser is a corporate/managed Chrome profile. Incognito
does **not** bypass everything — enterprise endpoint security agents, DLP
tools, or admin-forced extensions can still inject into or modify pages
inside Incognito, since those typically operate below the
browser-storage/cache layer that Incognito clears. This has not been
confirmed — it's a hypothesis to test, not a conclusion.

### What has NOT been tried yet
- Looking at the user's actual browser DevTools Console/Network tab while
  they reproduce it (see "Plan for next session" below).
- Testing on a non-corporate/personal device or browser profile.
- Testing with all extensions disabled.
- Confirming whether the issue is specific to the Dutch test member or
  affects all four languages in the user's environment.

---

## Separate bug found and fixed today (real bug, NOT the cause of the above)

While testing the real sign-in flow end-to-end (at the user's explicit
request, since automated testing had been using direct dummy-token links,
which don't exercise the real flow), a genuine race-condition bug was found
and fixed in `web/src/lib/AuthContext.tsx`:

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

**Why this is being called out separately:** This bug was real and is now
fixed (verified via two full sign-out→sign-in cycles in one continuous
session, Dutch and English). But fixing it is unrelated to, and does not
explain, the switcher-visibility contradiction above. **Don't conflate the
two** — that was the user's explicit instruction after this fix was
initially (incorrectly) reported alongside "this is resolved."

---

## Exact repro steps

### What Claude's automated testing did (reports success)
1. In the automated Browser tool, navigate to `localhost:5173/login`
   (no token in URL).
2. Click the pincode field, type the member's 4-digit pincode (e.g. `1003`
   for the Dutch test member), click Continue.
3. Confirmed auto-navigation to Visit Pass (no manual URL nav).
4. Clicked "Enter my day" on Visit Pass.
5. Confirmed auto-navigation to `/home`.
6. Cleared `sessionStorage` (to remove any leftover language-override from
   earlier test clicks) and reloaded.
7. Screenshotted Home — switcher visible, correct options, correct default
   active language.
8. Repeated for the English test member (pincode `1001`) in the same tab,
   same session (sign out → pincode → Visit Pass → Enter my day → Home) —
   switcher correctly absent (English has nothing to switch to).

### What the user did (reports failure)
1. Signed in via the actual/normal entry point (their own real device/link,
   not a dummy `?t=` URL).
2. Landed on Visit Pass.
3. Clicked "Enter my day".
4. Landed on Home — switcher not visible next to the moon icon, in a real
   Chrome window AND in a fresh Incognito window.

The user's browser/profile details, extensions, network setup, and exact
DevTools output during this flow have not yet been captured — that's the
gap.

---

## Plan for next session: DevTools-based joint debugging

Goal: capture the user's actual Console + Network tab output while they
reproduce the bug themselves, so we're finally looking at the same evidence
instead of two people reporting contradictory results from different
environments.

**Instructions to give the user (adapt as needed once you're in that
session):**

1. Make sure the dev server + emulators are running (see "Environment" below
   for the exact commands — they were stopped at the end of this session).
2. Open the test URL in their real browser: `localhost:5173/login`.
3. Open DevTools (F12 or right-click → Inspect) **before** logging in.
4. Go to the **Console** tab. Note whether it's showing "All levels" (not
   just "Errors") so warnings/logs aren't hidden.
5. Go to the **Network** tab. Check "Preserve log" (important — otherwise
   the client-side navigation on login will clear the network log). Make
   sure it's not filtered to "Fetch/XHR only" if you also want to see
   document/script loads — but Fetch/XHR is fine for seeing the `login`/
   `getToday` calls specifically.
6. Reproduce exactly: pincode login → Visit Pass → click "Enter my day" →
   Home.
7. On Home, with the switcher still not appearing: capture (screenshot or
   copy/paste text of):
   - Every Console message, especially anything in red (errors) or yellow
     (warnings) — including anything from a browser extension (these often
     show a different origin/source file in the Console, which is itself a
     useful clue).
   - The Network tab: confirm the `getToday` call succeeded (status 200)
     and inspect its **Response** body — specifically check it actually
     contains the member's data and whatever else it returns.
   - In the **Elements** tab, search (Ctrl+F within Elements, or use the
     element picker) for the theme-toggle button (aria-label contains
     "dark mode" or similar) and check whether a sibling element for the
     language switcher exists in the DOM at all, or is missing entirely, or
     present-but-hidden (check its computed `display`/`opacity`/`width` in
     the Styles/Computed pane).
8. Also worth checking early: `chrome://extensions` — is anything installed
   and enabled, especially anything enterprise/security-related? Does
   "Allow in Incognito" show as enabled for any of them?
9. If possible, try the exact same steps in a non-corporate browser/device
   to see if the result differs — that single data point would be very
   diagnostic.

Bring whatever is captured back to a fresh session (or this one) and share
it directly — screenshots of the Console/Network/Elements panels are more
useful here than a description, since the goal is to see the actual
evidence neither of us has looked at together yet.

---

## Environment reference

**Dev server + emulators were stopped at the end of this session.** To
start them again:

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

**Test member credentials (all DUMMY placeholder data):**

| Member | Language | Pincode | Token (for `?t=` URL) |
|---|---|---|---|
| member-01 | en | 1001 | DUMMY-TOKEN-AAA111 |
| member-02 | en | 1002 | DUMMY-TOKEN-BBB222 |
| member-03 | nl | 1003 | DUMMY-TOKEN-CCC333 |
| member-04 | nl | 1004 | DUMMY-TOKEN-DDD444 |
| member-05 | da | 1005 | DUMMY-TOKEN-EEE555 |
| member-06 | no | 1006 | DUMMY-TOKEN-FFF666 |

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
- `web/src/lib/AuthContext.tsx` — today's separate, fixed bug (see above).
