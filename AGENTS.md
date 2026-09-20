# AGENTS.md — Instructions for Codex on this project

## Before doing anything
Read `handover/STATUS.md` first, every session. This project is built
collaboratively across both Claude Code and Codex — never assume you're
starting fresh or that you know the current state without reading it.

## Project context
- Personal, secure 3-day digital experience (PWA) for the 5 real EGM members
  visiting ISS Netherlands (Kasper/CEO, Mads/CFO, Troels/COO,
  Carl-Frederik/CCO, Liz/CPTO), opened on managed mobile devices — no native
  app, ever. DUMMY test members are also seeded alongside them for
  continued testing; remove those before go-live. Nothing in the code
  assumes a fixed member count — login validates against whatever's
  actually seeded (see `functions/scripts/seedMembers.ts`).
- Stack: Firebase (Hosting, Cloud Functions 2nd gen, Firestore, Auth), region
  europe-west4. React + TypeScript + Vite on the frontend.
- Repo is currently on a personal GitHub (private) — will migrate to ISS's
  own GitHub environment before the production AI key is used. Never assume
  this is production-ready ISS infrastructure yet. Note: real member data
  (the 5 real EGM members' names/pincodes/tokens) is already seeded in the
  dev Firebase project (`sept-1e2g3m`), at the user's explicit direction —
  the "wait for migration" caution turned out to matter most for the AI key,
  not the member data itself. A separate, fully isolated staging environment
  (`egm-experience-staging`, dummy data only) also exists for device
  testing — see `handover/STATUS.md` section 6 before touching either
  project.

## Non-negotiable constraints
- No native app / App Store or Play Store publication, ever.
- No connection to ISS Entra ID, SharePoint, or any internal ISS system.
- No ordering/product/e-commerce feature — explicitly out of scope.
- All secrets (AI API key, etc.) live in Firebase secret config only — never
  in client code, never committed to the repo.
- The AI-backed Issy content Q&A must use Zero Data Retention, be stateless
  per session (no memory across sessions/members), and never send the
  member's name to the AI provider.
- Per-day agenda content unlocks only at the real event date/time — a member
  can see today in full, past days as read-only history, tomorrow only as a
  short teaser. This must be enforced server-side, never just in the client.
- Firestore security rules: a member can only read/write their own data.

## Design system — do not deviate without asking
- ISS brand colors: Dark Blue #030037, Persian Blue #153ac7, Azure Blue
  #0084ff, Sand #DECFB9, Grey #858585, white.
- Typography: Noto Sans (ISS's official typeface) for all body/UI text;
  Fraunces (serif) only for large display headings.
- "Hero Header" visual direction app-wide: dark navy gradient header
  (bright blue → dark navy), white floating cards overlapping it, rounded
  layered cards with soft shadows — not flat blocks.
- The "ISS from the Heart" banner + "ISS · 125 Years" logo mark (assets
  already in the project) appear at the top of the header on every screen,
  every time — don't remove or reposition without being asked.
- Light mode is the default on every screen load; dark mode is opt-in via a
  toggle, persisted locally per session.

## Working style
- Do NOT work in parallel with an active Claude Code session on the same
  files — check with the user if unsure whether another session is active.
- Build and verify incrementally, checking in after each meaningful step
  rather than doing everything in one pass.
- When claiming something works, verify it with an actual rendered
  screenshot or a real end-to-end interaction (real sign-in flow, real
  clicks) — not just DOM inspection, computed styles, or direct/shortcut
  links. Real-flow testing has repeatedly caught bugs that shortcut testing
  missed on this project.
- Never invent placeholder business data that looks real (names, session
  content, etc.) — ask for it, or use clearly-marked dummy data.

## Ending a session — required, every time
Before ending any session:
1. Make sure everything is committed and pushed to `origin/main`. Stop any
   running emulators/dev servers.
2. Update `handover/STATUS.md` with: what was done this session, what's
   still in progress or partially done, what's explicitly not started,
   and any known bugs or open questions for the user — written so a
   different AI tool (or a fresh session of yourself) can pick this up
   without any other context.
Do this even if the user doesn't explicitly ask for it when they say they
want to stop — it's a standing requirement for every session on this
project, not a one-off request.