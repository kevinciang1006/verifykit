# Claude Code Prompt — Build VerifyKit

Read `PRD.md` and `AGENTS.md` in this directory before doing anything else. They are the source of truth. This prompt summarizes what to build; the PRD is canonical.

Build a complete, deployable monorepo called **VerifyKit**: a demo identity verification SDK plus a host shell consumer, demonstrating a micro-frontend architecture using Vite Module Federation. Every file must be complete and runnable — no placeholders, no `// TODO`, no stub functions. When you finish, `pnpm install && pnpm build && pnpm test` must succeed, and `pnpm dev` must run both apps locally.

---

## Repository structure to create

```
verifykit/
├── packages/
│   ├── sdk/
│   └── host/
├── tests/e2e/
├── .github/workflows/deploy.yml
├── AGENTS.md            (already exists)
├── CLAUDE.md            (create — see below)
├── PRD.md               (already exists)
├── README.md
├── playwright.config.ts
├── pnpm-workspace.yaml
├── package.json
├── tsconfig.base.json
└── .gitignore
```

---

## Step 1 — Monorepo setup

- pnpm workspaces. Root `package.json` has scripts: `dev`, `build`, `test`, `test:e2e`, `lint`, `typecheck`, `preview`.
- `dev` runs both packages in parallel (use `pnpm -r --parallel dev`).
- `build` builds SDK first, then host (host depends on SDK's `remoteEntry.js`).
- Root devDependencies: `typescript`, `playwright`, `@playwright/test`, `vitest`, `eslint`, `prettier`, `simple-git-hooks`, `lint-staged`.
- Node version: pin `engines.node` to `>=20`.
- `tsconfig.base.json` with strict settings per AGENTS.md.

## Step 2 — Create CLAUDE.md

Mirror the structure of AGENTS.md but written for Claude Code specifically. Reference:

- The architecture rules from AGENTS.md
- React 19 best practices
- The PRD as source of truth
- Reminder to never violate the Module Federation boundary

## Step 3 — SDK package (`packages/sdk`)

### vite.config.ts
- Use `@originjs/vite-plugin-federation`
- Name: `verifykit_sdk`
- Filename: `remoteEntry.js`
- Exposes: `./VerifyKit` → `./src/index.ts`, `./types` → `./src/types/index.ts`
- Shared: `react`, `react-dom`, `@tanstack/react-query` (all as singletons)
- Build target: `esnext`
- `base` path: `/verifykit/sdk/` for production, `/` for dev
- `cssCodeSplit: false` so SDK styles ship as one file

### Source structure

```
packages/sdk/src/
├── index.ts                 # Public exports only
├── VerifyKit.tsx            # Root component
├── types/
│   └── index.ts             # All public types
├── components/
│   ├── step-indicator.tsx
│   ├── document-step.tsx
│   ├── selfie-step.tsx
│   ├── address-step.tsx
│   ├── decision-step.tsx
│   ├── error-boundary.tsx
│   └── primitives/          # Button, Input, Card — scoped styles
├── hooks/
│   ├── use-verification-session.ts
│   ├── use-submit-document.ts
│   ├── use-submit-selfie.ts
│   ├── use-submit-address.ts
│   └── use-decision.ts
├── lib/
│   ├── query-client.ts
│   ├── api-client.ts        # Thin fetch wrapper
│   └── audit-log.ts         # Event emitter for host to subscribe to
├── workers/
│   ├── risk-engine.ts       # The Web Worker source
│   └── risk-engine.test.ts  # Vitest unit tests, full coverage
├── api/
│   ├── handlers.ts          # MSW handlers
│   ├── browser.ts           # MSW browser worker setup
│   └── data.ts              # Mock data + deterministic latency helpers
└── styles/
    ├── theme.css            # CSS variables, light/dark
    └── components.module.css
```

### Public types (must export from `types/index.ts`)

```ts
export type VerificationStep = 'document' | 'selfie' | 'address' | 'decision'
export type VerificationOutcome = 'approved' | 'manual_review' | 'rejected'

export interface VerificationResult {
  sessionId: string
  outcome: VerificationOutcome
  score: number
  signals: RiskSignal[]
  completedAt: string
}

export interface RiskSignal {
  type: string
  value: string | number | boolean
  scoreImpact: number
  reason: string
}

export interface VerifyKitConfig {
  steps?: VerificationStep[]
  theme?: 'light' | 'dark'
  locale?: 'en' | 'id'
}

export interface VerifyKitProps {
  apiKey: string
  workspaceId: string
  config?: VerifyKitConfig
  onComplete?: (result: VerificationResult) => void
  onError?: (error: VerifyKitError) => void
  onStepChange?: (step: VerificationStep) => void
}

export class VerifyKitError extends Error {
  constructor(public code: string, message: string, public cause?: unknown) {
    super(message)
  }
}

export interface AuditEvent {
  id: string
  timestamp: string
  type: string
  step?: VerificationStep
  data: Record<string, unknown>
}
```

### MSW handlers
Implement all six endpoints from PRD.md table. Latency uses `setTimeout` with the documented ranges. Failure rates implemented with `Math.random()` against the threshold. Document step returns mock OCR data including: `firstName`, `lastName`, `dob`, `documentNumber`, `expiryDate`, `documentType`. Latency randomized within ranges per call.

### Risk engine (Web Worker)
Use Comlink for typed messaging. Pure function input → output. All rules from PRD table implemented. Comprehensive Vitest tests covering every rule branch and edge case.

### Public API entry (`index.ts`)
```ts
export { VerifyKit } from './VerifyKit'
export type * from './types'
```

That's it. No internal exports.

### Component requirements
- Each step is its own component, manages its own form state with `useState`.
- All mutations via TanStack Query `useMutation`.
- Loading states show skeleton or progress indicator — never a blank screen.
- Errors show retry button + readable message.
- Document step: file input accepts images, shows preview on selection (use `URL.createObjectURL`), simulates upload progress.
- Selfie step: shows a placeholder camera UI with a "Capture" button that produces a fake base64 image.
- Address step: form with country, line1, city, postal code; mock validation.
- Decision step: shows risk score, outcome badge, and signal breakdown.
- All components fully keyboard accessible, visible focus rings.

## Step 4 — Host package (`packages/host`)

### vite.config.ts
- `@originjs/vite-plugin-federation` as host
- Remotes: `verifykit_sdk` → resolved at runtime from same origin in production, from `http://localhost:5174/assets/remoteEntry.js` in dev
- React 19 + Vite + Tailwind + shadcn/ui
- `base` path: `/verifykit/` for production
- HashRouter for client-side routing (works on GitHub Pages)

### Source structure

```
packages/host/src/
├── main.tsx
├── App.tsx
├── pages/
│   ├── home.tsx              # Landing page explaining the demo
│   ├── verify.tsx            # Embeds the SDK + audit log panel
│   └── docs.tsx              # SDK API docs (rendered from markdown)
├── components/
│   ├── audit-log-panel.tsx
│   ├── theme-toggle.tsx
│   ├── nav.tsx
│   └── code-block.tsx
└── styles/
    └── globals.css
```

### Host shell content
- **Home page**: hero section explaining what VerifyKit demonstrates (micro-frontend SDK pattern, mock fintech KYC). Three feature cards: "Module Federation", "Risk Scoring", "Playwright E2E". Link to GitHub repo. Link to "Try the demo" → /verify.
- **Verify page**: split layout. Left: the SDK rendered. Right: live audit log panel that subscribes to events from the SDK and shows them in real-time. Theme toggle in header.
- **Docs page**: shows the public SDK API with a syntax-highlighted code example.
- shadcn/ui components: Card, Button, Badge, Tabs, Toggle.

## Step 5 — Mock data realism

All mock data should look like a real fintech demo:
- Document numbers in plausible formats
- Realistic Indonesian + Australian addresses
- Audit log entries with proper event types (`session.created`, `document.uploaded`, `document.verified`, `selfie.captured`, `risk.calculated`, `decision.rendered`)
- Risk score breakdown shows each signal with its impact

## Step 6 — Playwright E2E tests

`playwright.config.ts` — runs against `pnpm preview` (built host shell). Three browsers: chromium, firefox, webkit (CI runs chromium only via env var).

Tests in `tests/e2e/`:

1. **`happy-path.spec.ts`** — fill all steps with valid data → verify "approved" outcome
2. **`manual-review.spec.ts`** — trigger low selfie confidence path → verify "manual_review"
3. **`rejection.spec.ts`** — use expired document → verify "rejected"
4. **`error-recovery.spec.ts`** — force document upload failure → click retry → succeed
5. **`audit-log.spec.ts`** — verify audit log entries appear in expected order
6. **`accessibility.spec.ts`** — keyboard-only navigation through full flow

Tests need deterministic mocks. Add a query param `?seed=<value>` that the SDK reads to make MSW handlers deterministic for tests (e.g. `?seed=happy`, `?seed=expired`, `?seed=fail-once`).

## Step 7 — GitHub Actions deployment

`.github/workflows/deploy.yml`:

- Trigger: push to `main`
- Single job:
  1. Checkout
  2. Setup Node 20 + pnpm
  3. `pnpm install --frozen-lockfile`
  4. `pnpm typecheck`
  5. `pnpm test` (Vitest)
  6. Build SDK (`pnpm --filter @verifykit/sdk build`)
  7. Install Playwright browsers + run E2E (`pnpm test:e2e`)
  8. Build host (`pnpm --filter @verifykit/host build`)
  9. Assemble deploy directory: `dist/sdk/` ← SDK build, `dist/` ← host build (host at root, SDK under `/sdk/`)
  10. Deploy to GitHub Pages using `actions/deploy-pages@v4`
- Concurrency: cancel in-progress on new push
- Permissions: `pages: write`, `id-token: write`

The host's federation config must point to `/verifykit/sdk/assets/remoteEntry.js` in production builds (use `import.meta.env.PROD` to switch).

## Step 8 — README.md (root)

Must include:

- One-paragraph project description
- Live demo link placeholder: `https://kevinciang1006.github.io/verifykit/`
- Architecture diagram (ASCII) showing host → federation → SDK → MSW + Worker
- "Why this matters" section connecting the demo to real-world identity orchestration platforms
- Public SDK API example
- Local development instructions
- Build / test / deploy commands
- Tech stack list
- Trade-offs section (honest: explains what's mocked and why)

## Step 9 — Code quality

- All TypeScript files strict; zero `any`.
- ESLint config at root extending `@typescript-eslint/recommended` and `plugin:react/recommended`.
- Prettier config: 2 spaces, no semicolons, single quotes, trailing commas.
- `simple-git-hooks` for pre-commit running `lint-staged`.

## Step 10 — Final verification

After scaffolding, run:

```
pnpm install
pnpm typecheck
pnpm test
pnpm build
```

All must pass with zero errors. Then verify `pnpm preview` serves the host with the federated SDK loaded successfully.

---

## What "done" looks like

- Repository compiles and tests pass with one command.
- The host shell loads the SDK via Module Federation at runtime.
- A user can complete the full verification flow and see a risk decision.
- Audit log shows events in real-time during the flow.
- All Playwright E2E scenarios pass.
- README explains the architecture clearly enough that a senior engineer can review the project in 5 minutes.
- GitHub Actions workflow is correct (do not run it, just author it).
- No placeholders, no TODOs, no commented-out code.

Build now.
