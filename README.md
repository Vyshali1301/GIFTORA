# GIFTORA

**Every Gift Has a Story.**

An immersive, cinematic Christmas Secret Santa web application with interactive 3D scenes, constraint-aware matching, safe participant dropout/reassignment, privacy-first assignment reveals, and an AWS serverless backend ready for deployment.

- **Live Frontend (AWS Amplify Hosting):** https://giftoraa.amplify.app
- **Repository:** https://github.com/Vyshali1301/GIFTORA
- **Event:** Winter Hacks 2026

---

## Overview

GIFTORA transforms organizing a Secret Santa exchange from messy spreadsheets and group-chat spoilers into a cohesive holiday experience. Users can create or join gift circles, configure exclusions, curate preferences and wishlists, run fair one-to-one matching, handle late participant withdrawals safely, and unwrap their assigned recipient in a 3D reveal experience.

### Problem Statement

Traditional Secret Santa exchanges break down in four predictable ways:
1. **Spoilers & broken privacy** — organizers often see every pairing.
2. **Invalid matches** — manual draws produce self-assignments, duplicates, or violate household/partner exclusions.
3. **Late dropouts** — when one participant withdraws after matching, hosts are forced to restart from scratch and spoil everyone else's reveals.
4. **Generic gifting** — givers struggle to pick thoughtful gifts within budget without hints.

### Solution

GIFTORA provides:
- A **dual-mode architecture** that works immediately in local browser mode and switches to **AWS Cognito + API Gateway + Lambda + DynamoDB** when runtime `VITE_*` variables are configured.
- A **deterministic constraint-aware matching engine** with directed and mutual exclusions.
- A **safe withdrawal and reassignment engine** supporting pre-match, post-match unrevealed, and post-match partially revealed scenarios while preserving already-revealed pairings whenever possible.
- **Strictly scoped private reveals** where each participant fetches only their own recipient upon unwrapping.
- **Curated, deterministic Gift Detective** recommendations scored from recipient preferences and budget.

---

## Key Features

- **Cinematic 3D Christmas Experience** — Interactive Christmas Village, Snow Globe, Gift Reveal, Advent Calendar, and Secret Christmas Constellation (with WebGL fallbacks and reduced-motion support).
- **Event Creation & Invitation Joining** — Create circles with budgets, dates, delivery modes, and participant limits; join via unique invite codes (with transactional guards against matched, full, duplicate, or withdrawn entries).
- **Participant Management** — Host and participant role separation. In cloud mode, direct local add/remove controls are hidden and users are directed to invite codes and safe withdrawal controls.
- **Preferences & Wishlists** — Per-event gift preference atelier and wishlist shelf with cross-device cloud hydration (`GET` + `PUT` endpoints) and stale-request protection.
- **Matching & Exclusions** — Directed and mutual exclusion rules, impossible-constraint detection, and one-to-one derangement matching.
- **Safe Dropout & Reassignment** — Handles withdrawals across Scenarios A, B, and C with optimistic concurrency (`expectedVersion`), idempotency keys, and privacy-safe audit logs.
- **Private Assignment Reveal** — Recipient details are fetched lazily only when the user unwraps their gift; the full assignment map is never exposed to clients or stored in shared frontend state.
- **Gift Detective** — Curated, deterministic recommendation scoring based on interests, preferences, and budget. *(Note: Gift Detective does **not** call a generative AI model or external LLM API.)*

---

## How GIFTORA Works

### Participant Workflow
1. Sign up (or sign in) — email verification is supported in AWS Cognito cloud mode.
2. Create a new Secret Santa circle (as Host) or join an existing one with an invitation code.
3. Add gift preferences and wishlist items for the event.
4. *(Host)* Configure any directed or mutual exclusion rules.
5. *(Host)* Run the Secret Santa matching ceremony.
6. Each participant opens **Reveal** to unwrap only their own assigned recipient and explore **Gift Detective** suggestions.
7. If a participant withdraws, the host or participant triggers the safe withdrawal workflow while preserving privacy and revealed matches where possible.

### Secret Santa Matching Mechanism
Implemented in [`src/utils/matchingEngine.ts`](src/utils/matchingEngine.ts) and mirrored server-side in [`backend/src/handler.mjs`](backend/src/handler.mjs):
- Guarantees a valid one-to-one cycle/assignment across all active (non-withdrawn) participants.
- Prevents self-assignments and duplicate recipients.
- Supports both **directed** (`A -> B` forbidden) and **mutual** (`A <-> B` forbidden) exclusions.
- Detects impossible constraint sets and returns clear errors instead of silently producing invalid matches.

### Exclusion Rules
- Hosts can configure directed or mutual exclusion rules before matching.
- In cloud mode, exclusion creation (`POST /events/{eventId}/exclusions`) is enforced as organizer-only in both the UI and Lambda backend.

### Participant Withdrawal & Reassignment Mechanism
Implemented in [`src/utils/dropoutEngine.ts`](src/utils/dropoutEngine.ts) and [`backend/src/handler.mjs`](backend/src/handler.mjs):
- **Scenario A (Before Matching):** Marks participant withdrawn cleanly; matching excludes them when run.
- **Scenario B (Matched, Nobody Has Revealed):** Safely re-runs constrained matching across remaining active members.
- **Scenario C (Matched, Some Reveals Already Happened):** Uses constrained splice/reassignment to preserve already-revealed assignments wherever mathematically feasible; flags organizer action required if preservation is impossible.
- **Safety Guarantees:** Optimistic concurrency (`expectedVersion`), idempotency keys (`Idempotency-Key`), stale assignment deletion for withdrawn members, conditional `revealedAt` updates, and privacy-safe audit logs that never expose pairings.

### Privacy & Assignment Reveal
- `GET /events/{eventId}` strips DynamoDB internal keys (`PK`, `SK`, `ownerId`) and **never** returns assignments or private wishlists.
- `GET /events/{eventId}/me/assignment` derives caller identity strictly from authenticated Cognito JWT claims (`sub`), verifies active event membership, returns only that caller's recipient, and stamps `revealedAt` conditionally.
- In the frontend, cloud assignments are fetched lazily inside the unwrap action and kept strictly in ephemeral component state (never persisted to `localStorage`).

### Gift Detective (Curated / Deterministic)
Implemented in [`src/utils/giftScoring.ts`](src/utils/giftScoring.ts) and [`src/pages/GiftDetectivePage.tsx`](src/pages/GiftDetectivePage.tsx):
- Uses a **deterministic, rule-based scoring algorithm** over a curated gift catalog.
- Matches items using recipient categories, hobbies, colors, notes, and event budget range.
- Produces transparent explanations for each recommendation.
- **Does not call any generative AI or external LLM API.**

---

## Technology Stack

| Layer | Technologies |
| :--- | :--- |
| **Frontend** | React 19, TypeScript 5.7, Vite 6, React Router 7, Tailwind CSS 4 |
| **Motion & 3D** | Framer Motion 12, Three.js, React Three Fiber 9, `@react-three/drei` 10 |
| **Auth SDK** | `amazon-cognito-identity-js` v10 (browser `sessionStorage` adapter) |
| **Backend (Code Complete)** | AWS Lambda (`nodejs24.x`, `arm64`), AWS SDK v3 (`@aws-sdk/client-dynamodb`, `@aws-sdk/lib-dynamodb`) |
| **Infrastructure as Code** | AWS SAM (`backend/template.yaml`) |
| **Testing** | Vitest 3, Testing Library (React & jest-dom), `jsdom` |
| **Hosting** | AWS Amplify Hosting (frontend) |

---

## AWS Architecture & Deployment Status

### Current Deployment Status (Honest Snapshot)

| Component | Status |
| :--- | :--- |
| **Frontend Hosting (AWS Amplify)** | Deployed at https://giftoraa.amplify.app *(note: local `dist/` is newer than the older `giftora-amplify-dist.zip` archive and should be rebuilt with `VITE_*` vars once backend is deployed)* |
| **Backend Infrastructure (`backend/template.yaml`)** | Implemented and validated locally (`sam validate --lint` and `sam build` pass) |
| **Backend Cloud Stack (Cognito, API Gateway, Lambda, DynamoDB)** | **Not yet deployed in AWS** — all cloud integration tests run against mocked API contracts |

### Backend Resources Defined in `backend/template.yaml`

- **Amazon Cognito User Pool & SPA App Client** (`GiftoraUserPool`, `GiftoraUserPoolClient`) — email signup/verification, password policy (min 8 chars, upper/lower/number), no client secret.
- **Amazon DynamoDB Single-Table** (`GiftoraTable`) — `PAY_PER_REQUEST`, encryption at rest (SSE), Point-in-Time Recovery (PITR), `GSI1` for invite-code lookup and user event memberships.
- **Amazon API Gateway HTTP API** (`GiftoraHttpApi`) — Cognito JWT authorizer enforcing caller identity on all protected routes, CORS configured for `https://giftoraa.amplify.app` and `http://localhost:5173`.
- **AWS Lambda** (`GiftoraApiFunction`) — `nodejs24.x`, `arm64`, 256 MB, 15s timeout, `DynamoDBCrudPolicy` scoped to `GiftoraTable`.

### API Routes (Frontend ↔ SAM ↔ Handler)

| Method & Path | Auth | Purpose |
| :--- | :--- | :--- |
| `GET /health` | None | Health check |
| `GET /events` | JWT | List caller's events |
| `POST /events` | JWT | Create event (transactional) |
| `POST /events/join` | JWT | Join via invite code (transactional) |
| `GET /events/{eventId}` | JWT (Member) | Public event details, participants, exclusions, audit log |
| `GET /events/{eventId}/me/preferences` | JWT (Active Member) | Read caller's own preferences |
| `PUT /events/{eventId}/me/preferences` | JWT (Active Member) | Save caller's own preferences |
| `GET /events/{eventId}/me/wishlist` | JWT (Active Member) | Read caller's own wishlist |
| `PUT /events/{eventId}/me/wishlist` | JWT (Active Member) | Save caller's own wishlist |
| `POST /events/{eventId}/exclusions` | JWT (Organizer) | Add exclusion rule |
| `POST /events/{eventId}/match` | JWT (Organizer) | Run Secret Santa matching |
| `GET /events/{eventId}/me/assignment` | JWT (Active Member) | Lazily fetch caller's own recipient & stamp `revealedAt` |
| `POST /events/{eventId}/withdraw` | JWT (Self/Organizer) | Safe withdrawal & reassignment (versioned + idempotent) |
| `GET /events/{eventId}/me/notifications` | JWT (Active Member) | Read caller's own event notifications |

---

## Project Folder Structure

```text
Secret Santa/
├── backend/
│   ├── src/
│   │   ├── handler.mjs          # AWS Lambda HTTP API handler
│   │   ├── package.json         # Backend runtime dependencies
│   │   └── package-lock.json
│   ├── README.md                # Backend schema & SAM deploy notes
│   └── template.yaml            # AWS SAM infrastructure template
├── src/
│   ├── components/
│   │   ├── layouts/             # AppLayout, PublicLayout
│   │   ├── motion/              # Shared cinematic motion components
│   │   ├── three/               # 3D scenes & WebGLBoundary fallbacks
│   │   └── ui/                  # Reusable UI primitives
│   ├── context/
│   │   └── DemoStoreContext.tsx # Dual-mode local demo + cloud store
│   ├── data/
│   │   └── mockData.ts          # Local demo seed data & curated catalog
│   ├── pages/                   # 16 route page modules
│   ├── services/
│   │   ├── awsConfig.ts         # Runtime VITE_* config reader
│   │   ├── cognitoAuth.ts       # Cognito v10 Promise auth wrapper
│   │   └── giftoraApi.ts        # REST client with single 401 refresh+retry
│   ├── test/                    # 11 Vitest unit & integration test suites
│   ├── types/
│   │   └── giftora.ts           # Shared TypeScript interfaces
│   └── utils/
│       ├── dropoutEngine.ts     # Safe withdrawal/reassignment engine
│       ├── giftScoring.ts       # Deterministic Gift Detective scorer
│       └── matchingEngine.ts    # Constraint-aware Secret Santa matcher
├── .env.example                 # Safe placeholder env var template
├── .gitignore
├── index.html
├── package.json
├── package-lock.json
├── README.md
├── tsconfig.json
└── vite.config.ts
```

---

## Local Setup & Commands

### Prerequisites
- Node.js (with `npm`)
- Optional for backend validation/build: AWS CLI & AWS SAM CLI

### Frontend Setup

```bash
npm install
npm run dev
```

*(On Windows PowerShell where script execution policy blocks `.ps1` wrappers, use `npm.cmd` and `npx.cmd`.)*

### Frontend Scripts

```bash
npm run dev        # Start Vite dev server (http://localhost:5173)
npm run typecheck  # Type-check with TypeScript (tsc -b --noEmit)
npm test           # Run Vitest test suite (vitest run)
npm run build      # Type-check and build production bundle to dist/
npm run preview    # Preview the built dist/ bundle locally
```

### Environment Variables (Optional — Cloud Mode)

Without environment variables, GIFTORA runs in **local browser demo mode** using `localStorage` and per-tab `sessionStorage`. To connect to a deployed AWS backend, copy `.env.example` to `.env.local` and populate the values from your `sam deploy` outputs:

```env
VITE_AWS_REGION=ap-south-1
VITE_COGNITO_USER_POOL_ID=<your-cognito-user-pool-id>
VITE_COGNITO_CLIENT_ID=<your-cognito-app-client-id>
VITE_API_BASE_URL=https://<your-api-id>.execute-api.ap-south-1.amazonaws.com
```

### Backend Setup & Local Validation

```bash
node --check backend/src/handler.mjs
sam validate --lint --template-file backend/template.yaml
sam build --template-file backend/template.yaml
```

Do not deploy until AWS CLI credentials are configured and verified for your target AWS account.

---

## Testing

The repository includes **11 Vitest test files (73 tests)** covering:
- Landing, Dashboard, Create Event, Wishlist, Reveal, Constellation, Gift Detective, Advent Calendar, and 404 (`App.test.tsx`)
- Account isolation, auth flows, host/participant roles, and invite joining (`authAndJoin.test.tsx`)
- Cognito password policy & auth helpers (`cognitoAuth.test.ts`)
- Session restoration, logout, and single `401` token refresh/retry (`sessionReliability.test.tsx`)
- Cloud event creation, listing, joining, and error handling (`cloudEvents.test.tsx`)
- Cloud exclusions, matching, lazy reveal, withdrawal, and notifications (`cloudCore.test.tsx`)
- Cloud preferences/wishlist GET hydration, stale-request protection, and `ParticipantsPage` guards (`cloudPreferencesWishlist.test.tsx`)
- Matching engine normal, edge, and impossible cases (`matching.test.ts`)
- Withdrawal & reassignment Scenarios A/B/C, idempotency, and concurrency (`dropout.test.ts`)
- Backend handler transactional join and privacy-scoped read endpoints (`backendJoin.test.ts`, `backendRead.test.ts`)

Run all tests with:

```bash
npx vitest run
```

---

## Known Limitations

- **Backend not yet live in AWS:** All cloud API tests run against mocked contracts until the SAM stack is deployed and `VITE_*` variables are configured in Amplify Hosting.
- **Local demo mode storage:** Without AWS configuration, authentication, events, and assignments use browser `localStorage` / `sessionStorage`, which is not secure multi-user storage.
- **Host convenience routes not yet in backend:** `DELETE /events/{eventId}/exclusions/{ruleId}`, `POST /events/{eventId}/reset-match`, and `DELETE /events/{eventId}/participants/{participantId}` are local-demo-only for now.
- **Bundle size warning:** The lazy-loaded `three` vendor chunk is ~1.19 MB minified (~329 kB gzip) and only loads on 3D routes.
- **License:** No `LICENSE` file has been selected yet.

---

## Future Improvements

- Deploy the SAM stack in `ap-south-1`, configure the four `VITE_*` variables in AWS Amplify Hosting, and perform a live multi-device smoke test.
- Add CloudWatch log retention (`RetentionInDays`) and optional host management routes (delete exclusion, reset match).
- Optionally add a repository `LICENSE` file and CI workflow for automated typecheck, tests, and build.

---

## Credits & Project Information

Built for **Winter Hacks 2026** by **Vyshali** ([Vyshali1301/GIFTORA](https://github.com/Vyshali1301/GIFTORA)).
