# EGM Experience 2026

Personal, secure 3-day digital experience for the 5 real EGM members (plus
DUMMY test members kept alongside them for now). Runs entirely as a
website (Firebase Hosting) opened via a personal link/pincode per member — no
native app.

## Stack

- **Hosting** — static SPA (Vite + React + TypeScript) in `web/`
- **Functions** — Cloud Functions 2nd gen (TypeScript) in `functions/`, region `europe-west4`
- **Firestore** — same region, rules in `firestore.rules`
- **Auth** — Firebase Authentication via custom token, minted server-side after a
  member presents their personal link token or 4-digit pincode

## Folder structure

```
experience-2026/
├─ firebase.json          Hosting + Functions + Firestore + emulator config
├─ .firebaserc            "default" = sept-1e2g3m (dev), "staging" = egm-experience-staging
├─ firestore.rules         Per-member data isolation; agenda reads denied to clients
├─ firestore.indexes.json
├─ functions/              Cloud Functions (2nd gen)
│  ├─ src/
│  │  ├─ index.ts          Exported functions: `ping`, `login`, `getToday`
│  │  ├─ config.ts         Shared REGION constant
│  │  └─ lib/hash.ts       Salted-scrypt hashing for login tokens/pincodes
│  └─ scripts/
│     └─ seedMembers.ts    Seeds member records (real EGM group + DUMMY test data)
└─ web/                    Frontend (Vite + React + TS)
   ├─ index.html            noindex meta tag
   ├─ public/robots.txt      Disallow: /
   └─ src/
      ├─ main.tsx / App.tsx
      ├─ firebase.ts        Client SDK init (reads VITE_FIREBASE_* env vars)
      └─ i18n/               EN/NL/DA/NO dictionaries + `t()` helper
```

Screens (`web/src/screens/`), the auth/session flow, Issy, games, and the "My
EGM" recap are built incrementally as separate milestones — see the task list.

## Why agenda content isn't readable directly from Firestore

`firestore.rules` denies **all** client reads/writes on `days` and `sessions`.
The progressive day-unlock rule (today = full agenda, past = read-only
history, tomorrow = teaser only) must be enforced against the server's real
clock, not something a client could bypass by editing local state or querying
Firestore directly. So `days`/`sessions` are only ever read via callable
Cloud Functions using the Admin SDK, which apply the unlock check before
returning data.

`members`, `qaLogs`, and `gameScores` are scoped so a member can only ever
read/write their own data (see `firestore.rules` for the exact conditions).

## One-time setup

1. **Blaze plan.** Cloud Functions call an external AI API, which requires
   the Blaze (pay-as-you-go) plan — confirm this is enabled on `sept-1e2g3m`
   in the Firebase console before deploying functions.
2. **Firebase CLI.** Not installed in this environment. Install and log in
   yourself (this needs an interactive browser login, so I can't do it for
   you):
   ```
   npm install -g firebase-tools
   firebase login
   ```
3. **Install dependencies:**
   ```
   cd functions && npm install
   cd ../web && npm install
   ```
4. **Secrets.** The AI API key is never committed or put in client code. Once
   the AI provider is finalized it'll be set via:
   ```
   firebase functions:secrets:set ANTHROPIC_API_KEY
   ```
5. **Seed the members** (real EGM group + DUMMY test data — remove the
   dummies before the event):
   ```
   cd functions && npm run seed
   ```

## Local emulation

```
cd functions && npm run build
firebase emulators:start --only functions,firestore,auth,hosting
```

## Staging environment

A separate, fully isolated Firebase project (`egm-experience-staging`)
exists for real-device testing, with dummy-only member data — never the 5
real members. Live at https://egm-experience-staging.web.app. Full setup
notes, gotchas (Firestore/Auth need enabling once via console on a new
project, custom-token creation needs an IAM role grant), re-seed/redeploy
commands, and test links are in `handover/STATUS.md`.
