# VerifyKit — Design Spec

**Date:** 2026-05-12
**Author:** Kevin Ciang (with Claude Code, brainstorming pass)
**Source-of-truth docs:** `PRD.md`, `AGENTS.md`, `CLAUDE_CODE_PROMPT.md`
**Scope:** This document captures design decisions made during brainstorming that resolve open choices not nailed down by the PRD or prompt. It is the bridge from spec → implementation plan.

---

## 1. Resolved decisions

| # | Question | Decision | Rationale |
|---|---|---|---|
| 1 | Module Federation plugin | `@module-federation/vite` | Active maintenance; better React 19 + Vite 6 compat than `@originjs/vite-plugin-federation`. Deviation from `CLAUDE_CODE_PROMPT.md` noted in `CLAUDE.md`. |
| 2 | Git + remote | `git init` locally now; remote `kevinciang1006/verifykit` created by user later | Author CI assuming the remote name; user pushes when ready. |
| 3 | MSW scope | Production + dev + test | PRD requires a self-contained deployed demo. MSW service worker file lives in host's `public/`, registered at `/verifykit/` origin. |
| 4a | Seed source | URL query param only (`?seed=<name>`) | Keeps test concerns out of the SDK's public API. |
| 4b | Seed semantics | Named scenarios with fixed outcomes | Readable test files; explicit mapping from seed name to overrides. |
| 5 | Optional callback typing under `exactOptionalPropertyTypes` | Explicit `\| undefined` on optional callbacks | SDK-consumer ergonomics; allows `<VerifyKit onComplete={maybeCb} />` where `maybeCb` could be undefined. |

---

## 2. Architecture

```
GitHub Pages: kevinciang1006.github.io/verifykit/

  Host shell (@verifykit/host) ── HashRouter
    /          home
    /#/verify  <VerifyKit /> + AuditLogPanel
    /#/docs    API docs
    ── MSW service worker registered at host origin ──

      runtime federation import
      → /verifykit/sdk/assets/remoteEntry.js

  SDK (@verifykit/sdk)
    <VerifyKit> root ─ ErrorBoundary ─ QueryClientProvider
      DocumentStep ─┐
      SelfieStep   ─┤  TanStack Query useMutation
      AddressStep  ─┘  → fetch /v1/verify/*  (intercepted by MSW)
      DecisionStep ──► Web Worker (Comlink) ── risk-engine.ts

    AuditLog → CustomEvent('verifykit:audit') on SDK root element
              (host's AuditLogPanel subscribes via addEventListener)

  MSW handlers live in SDK source, registered by host at boot.
  Scenario read from window.location.search at request time.
```

**Boundaries:**
- Module Federation: host imports SDK only at runtime; no build-time dependency from SDK on host.
- MSW: handlers and data are SDK code; the worker SW file (`mockServiceWorker.js`) lives in host `public/` so it can register at the host origin. SDK exposes `setupVerifyKitMocks(): Promise<void>` via federation entry `./mocks`; host's `main.tsx` awaits it before render. The function calls MSW's `worker.start({ serviceWorker: { url: '/verifykit/mockServiceWorker.js' }, onUnhandledRequest: 'bypass' })`.
- Audit log: SDK fires `CustomEvent('verifykit:audit', { detail, bubbles: true })`. Host subscribes through standard DOM. No cross-package types beyond `AuditEvent` (already public).

---

## 3. Package layout

```
verifykit/
├── packages/
│   ├── sdk/                              # @verifykit/sdk
│   │   ├── src/
│   │   │   ├── index.ts                  # public exports: { VerifyKit }, type * from types
│   │   │   ├── VerifyKit.tsx             # root component
│   │   │   ├── types/index.ts            # all public types
│   │   │   ├── components/
│   │   │   │   ├── step-indicator.tsx
│   │   │   │   ├── document-step.tsx
│   │   │   │   ├── selfie-step.tsx
│   │   │   │   ├── address-step.tsx
│   │   │   │   ├── decision-step.tsx
│   │   │   │   ├── error-boundary.tsx
│   │   │   │   └── primitives/{button,input,card,badge}.tsx
│   │   │   ├── hooks/
│   │   │   │   ├── use-verification-session.ts
│   │   │   │   ├── use-submit-document.ts
│   │   │   │   ├── use-submit-selfie.ts
│   │   │   │   ├── use-submit-address.ts
│   │   │   │   └── use-decision.ts
│   │   │   ├── lib/
│   │   │   │   ├── query-client.ts
│   │   │   │   ├── api-client.ts         # thin fetch wrapper, throws VerifyKitError
│   │   │   │   ├── audit-log.ts          # emitAudit(rootEl, event)
│   │   │   │   └── async-state.ts        # toAsyncState(mutation) adapter
│   │   │   ├── workers/
│   │   │   │   ├── risk-engine.ts        # pure calculateRisk + Comlink.expose
│   │   │   │   └── risk-engine.test.ts   # Vitest, 100% branch
│   │   │   ├── api/
│   │   │   │   ├── browser.ts            # setupVerifyKitMocks()
│   │   │   │   ├── handlers.ts           # MSW handlers
│   │   │   │   ├── data.ts               # mock data + latency helpers
│   │   │   │   └── scenarios.ts          # named seed scenarios + getScenario()
│   │   │   └── styles/
│   │   │       ├── theme.css             # CSS variables, data-theme switching
│   │   │       └── components.module.css
│   │   ├── vite.config.ts
│   │   ├── tsconfig.json
│   │   └── package.json
│   └── host/                              # @verifykit/host
│       ├── public/mockServiceWorker.js   # generated by `msw init public/`
│       ├── src/
│       │   ├── main.tsx                  # await setupVerifyKitMocks(); render
│       │   ├── App.tsx                   # HashRouter, Suspense around federated import
│       │   ├── pages/
│       │   │   ├── home.tsx
│       │   │   ├── verify.tsx            # <VerifyKit/> + AuditLogPanel split layout
│       │   │   └── docs.tsx
│       │   ├── components/
│       │   │   ├── audit-log-panel.tsx
│       │   │   ├── theme-toggle.tsx
│       │   │   ├── nav.tsx
│       │   │   └── code-block.tsx
│       │   └── styles/globals.css
│       ├── vite.config.ts
│       ├── tailwind.config.ts
│       ├── postcss.config.js
│       └── package.json
├── tests/e2e/
│   ├── happy-path.spec.ts
│   ├── manual-review.spec.ts
│   ├── rejection.spec.ts
│   ├── error-recovery.spec.ts
│   ├── audit-log.spec.ts
│   └── accessibility.spec.ts
├── docs/superpowers/specs/2026-05-12-verifykit-design.md   # this file
├── .github/workflows/deploy.yml
├── AGENTS.md, PRD.md, CLAUDE.md, README.md, CLAUDE_CODE_PROMPT.md
├── playwright.config.ts, vitest.config.ts
├── pnpm-workspace.yaml, package.json, tsconfig.base.json
├── .gitignore, .prettierrc, eslint.config.js
```

---

## 4. Module Federation configuration

```ts
// packages/sdk/vite.config.ts
import { federation } from '@module-federation/vite'

export default defineConfig(({ mode }) => ({
  base: mode === 'production' ? '/verifykit/sdk/' : '/',
  plugins: [
    react(),
    federation({
      name: 'verifykit_sdk',
      filename: 'remoteEntry.js',
      exposes: {
        './VerifyKit': './src/VerifyKit.tsx',
        './types':    './src/types/index.ts',
        './mocks':    './src/api/browser.ts',
      },
      shared: {
        react:                    { singleton: true, requiredVersion: '^19.0.0' },
        'react-dom':              { singleton: true, requiredVersion: '^19.0.0' },
        '@tanstack/react-query':  { singleton: true },
      },
    }),
  ],
  build: { target: 'esnext', cssCodeSplit: false },
  server: { port: 5174 },
}))

// packages/host/vite.config.ts
federation({
  name: 'verifykit_host',
  remotes: {
    verifykit_sdk: {
      type: 'module',
      name: 'verifykit_sdk',
      // Resolved at Vite config evaluation time via `mode`; see ({ mode }) wrapper.
      entry: mode === 'production'
        ? '/verifykit/sdk/assets/remoteEntry.js'
        : 'http://localhost:5174/assets/remoteEntry.js',
    },
  },
  shared: {
    react:                    { singleton: true, requiredVersion: '^19.0.0' },
    'react-dom':              { singleton: true, requiredVersion: '^19.0.0' },
    '@tanstack/react-query':  { singleton: true },
  },
})
```

Host's federated import:

```ts
const VerifyKit = lazy(() => import('verifykit_sdk/VerifyKit').then(m => ({ default: m.VerifyKit })))
```

Wrapped in `<Suspense fallback={<SdkLoading />}>` per AGENTS rule on data-fetching boundaries.

---

## 5. Public SDK API (per PRD, plus typing decision)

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
  steps?: VerificationStep[] | undefined
  theme?: 'light' | 'dark' | undefined
  locale?: 'en' | 'id' | undefined
}

export interface VerifyKitProps {
  apiKey: string
  workspaceId: string
  config?: VerifyKitConfig | undefined
  onComplete?: ((result: VerificationResult) => void) | undefined
  onError?:    ((error:  VerifyKitError) => void)    | undefined
  onStepChange?: ((step: VerificationStep) => void)   | undefined
}

export class VerifyKitError extends Error {
  constructor(
    public code: VerifyKitErrorCode,
    message: string,
    public cause?: unknown,
  ) {
    super(message)
    this.name = 'VerifyKitError'
  }
}

export type VerifyKitErrorCode =
  | 'SESSION_FAILED'
  | 'UPLOAD_FAILED'
  | 'NETWORK_ERROR'
  | 'WORKER_FAILED'
  | 'INVALID_CONFIG'
  | 'UNKNOWN'

export interface AuditEvent {
  id: string
  timestamp: string
  type:
    | 'session.created'
    | 'document.uploaded'  | 'document.verified' | 'document.retry'
    | 'selfie.captured'    | 'selfie.retry'
    | 'address.submitted'  | 'address.retry'
    | 'risk.calculated'
    | 'decision.rendered'
  step?: VerificationStep
  data: Record<string, unknown>
}
```

---

## 6. Data flow

1. Host `main.tsx`: `await setupVerifyKitMocks()` → render `<App/>`.
2. `/#/verify` page: imports `VerifyKit` via federation, mounts it.
3. SDK on mount: `useVerificationSession()` POSTs `/v1/verify/session` → `{ sessionId }`. Emits `session.created`.
4. Reducer-driven step machine progresses through `document → selfie → address → decision → complete`.
5. Each step's mutation fires its endpoint via `api-client.ts`. On success: emit audit events, dispatch `ADVANCE`.
6. `DecisionStep`: pass aggregated signals into Comlink-wrapped worker; receive `{ outcome, score, signals }`. The worker is the authoritative rules engine (per AGENTS). The PRD-listed `GET /v1/verify/:id/decision` and `GET /v1/verify/:id/audit` endpoints exist in MSW for completeness (and are exercised in the `docs.tsx` API showcase) but are not on the verification happy path. Decision step emits `risk.calculated`, then `decision.rendered`. Calls `onComplete`.

**Step state machine:**

```ts
type StepState =
  | { step: 'document'; data: { sessionId: string } }
  | { step: 'selfie';   data: { sessionId: string; document: DocumentResult } }
  | { step: 'address';  data: { sessionId: string; document: DocumentResult; selfie: SelfieResult } }
  | { step: 'decision'; data: { sessionId: string; document: DocumentResult; selfie: SelfieResult; address: AddressResult } }
  | { step: 'complete'; data: VerificationResult }
```

Forward-only navigation in v1. No back button.

**Async state shape (per AGENTS):**

```ts
type AsyncState<T, E = VerifyKitError> =
  | { status: 'idle' }
  | { status: 'loading' }
  | { status: 'success'; data: T }
  | { status: 'error'; error: E }
```

`toAsyncState(mutation)` adapts TanStack Query mutation state into this canonical shape for rendering.

---

## 7. Error handling

Three layers:

1. **SDK root error boundary** (`VerifyKit.tsx`) — catches render crashes; shows fallback UI; calls `onError({ code: 'UNKNOWN', ... })`.
2. **Per-step error boundary** — wraps each step; "Retry this step" bumps `key` to reset.
3. **Mutation error state** — TanStack Query errors render inline UI with explicit Retry button. `retry: 0` configured globally; no silent retries.

`api-client.ts` throws `VerifyKitError` with appropriate code:
- non-2xx HTTP → `UPLOAD_FAILED` or `SESSION_FAILED` depending on endpoint
- fetch rejection → `NETWORK_ERROR`

Worker calls wrapped in 2000ms `Promise.race` → `WORKER_FAILED` on timeout (defensive; pure function returns in <5ms normally).

Every retry emits a fresh audit event (`document.retry`, etc.) so test assertions on the audit log can verify recovery happened.

---

## 8. Seeded scenarios

```ts
type ScenarioName = 'happy' | 'expired' | 'low-selfie' | 'fail-once' | 'default'

type EndpointName =
  | '/v1/verify/session'
  | '/v1/verify/document'
  | '/v1/verify/selfie'
  | '/v1/verify/address'
  | '/v1/verify/:id/decision'
  | '/v1/verify/:id/audit'

interface Scenario {
  name: ScenarioName
  documentOverrides?: Partial<DocumentResult>
  selfieConfidence?: number
  addressMatches?: boolean
  forceFailures?: Partial<Record<EndpointName, 'once' | 'always'>>
}

const SCENARIOS: Record<ScenarioName, Scenario> = {
  happy:      { name: 'happy',      documentOverrides: { documentType: 'passport', expiryDate: '2030-01-01' },
                selfieConfidence: 0.95, addressMatches: true },
  expired:    { name: 'expired',    documentOverrides: { expiryDate: '2020-01-01' } },
  'low-selfie': { name: 'low-selfie', selfieConfidence: 0.6 },
  'fail-once': { name: 'fail-once', forceFailures: { '/v1/verify/document': 'once' } },
  default:    { name: 'default' },  // PRD-table randomness
}

function getScenario(): Scenario {
  if (typeof window === 'undefined') return SCENARIOS.default
  const seed = new URLSearchParams(window.location.search).get('seed')
  return (seed && seed in SCENARIOS) ? SCENARIOS[seed as ScenarioName] : SCENARIOS.default
}
```

Handlers consult `getScenario()` at request time, not module load.

---

## 9. Web Worker

```ts
// packages/sdk/src/workers/risk-engine.ts
export interface RiskInput { document: DocumentResult; selfie: SelfieResult; address: AddressResult }
export interface RiskOutput { score: number; outcome: VerificationOutcome; signals: RiskSignal[] }

export function calculateRisk(input: RiskInput): RiskOutput { /* pure */ }

import * as Comlink from 'comlink'
Comlink.expose({ calculateRisk })
```

Vitest tests import `calculateRisk` directly (no Comlink), assert 100% branch coverage of PRD rules:
- expired doc → reject
- doc expires <6mo → -20
- passport bonus +5
- selfie <0.7 → manual review
- selfie 0.7–0.85 → -10
- address name mismatch → -15
- threshold transitions: ≥80 approved, 60–79 manual_review, <60 rejected

Decision step constructs worker via `new Worker(new URL('./workers/risk-engine.ts', import.meta.url), { type: 'module' })` and wraps with Comlink. 2000ms timeout race.

---

## 10. Audit log mechanism

```ts
// SDK lib/audit-log.ts
export function emitAudit(rootEl: HTMLElement, event: AuditEvent): void {
  rootEl.dispatchEvent(new CustomEvent('verifykit:audit', { detail: event, bubbles: true }))
}

// Host components/audit-log-panel.tsx
const ref = useRef<HTMLDivElement>(null)
useEffect(() => {
  const el = ref.current
  if (!el) return
  const handler = (e: Event) => {
    const detail = (e as CustomEvent<AuditEvent>).detail
    setEvents(prev => [...prev, detail])
  }
  el.addEventListener('verifykit:audit', handler)
  return () => el.removeEventListener('verifykit:audit', handler)
}, [])
```

`<VerifyKit>` accepts a `ref` (forwardRef) so host can mount it inside the panel's ref tree if needed. Default: `bubbles: true` means listening on `document` works too.

---

## 11. Testing strategy

**Unit (Vitest):**
- `risk-engine.test.ts` — 100% branch coverage of all rules + threshold transitions
- `scenarios.test.ts` — seed name → scenario object mapping; URL parsing

**E2E (Playwright):**
- `happy-path.spec.ts` — `?seed=happy` → complete flow → "approved" badge visible
- `manual-review.spec.ts` — `?seed=low-selfie` → "manual review" outcome
- `rejection.spec.ts` — `?seed=expired` → "rejected" outcome
- `error-recovery.spec.ts` — `?seed=fail-once` → upload fails → click Retry → succeeds
- `audit-log.spec.ts` — `?seed=happy` → audit panel shows events in correct order
- `accessibility.spec.ts` — keyboard-only Tab navigation through full flow; visible focus rings

Selectors: prefer `getByRole` / `getByLabel`. Use `data-testid` only for the audit log row container and the final outcome badge.

**Playwright config:**
```ts
{
  webServer: { command: 'pnpm preview', port: 4173, reuseExistingServer: !process.env.CI },
  use: { baseURL: 'http://localhost:4173/verifykit/' },
  projects: process.env.CI ? [{ name: 'chromium' }] : [chromium, firefox, webkit],
}
```

---

## 12. CI / Deploy

`.github/workflows/deploy.yml`:

```yaml
name: Deploy
on:
  push: { branches: [main] }
permissions: { pages: write, id-token: write, contents: read }
concurrency: { group: pages, cancel-in-progress: true }
jobs:
  build-test-deploy:
    runs-on: ubuntu-latest
    environment: { name: github-pages, url: ${{ steps.deploy.outputs.page_url }} }
    steps:
      - uses: actions/checkout@v4
      - uses: pnpm/action-setup@v4
        with: { version: 9 }
      - uses: actions/setup-node@v4
        with: { node-version: 20, cache: pnpm }
      - run: pnpm install --frozen-lockfile
      - run: pnpm typecheck
      - run: pnpm test
      - run: pnpm --filter @verifykit/sdk build
      - run: pnpm exec playwright install --with-deps chromium
      - run: pnpm test:e2e
      - run: pnpm --filter @verifykit/host build
      - name: Assemble deploy dir
        run: |
          mkdir -p deploy
          cp -r packages/host/dist/* deploy/
          mkdir -p deploy/sdk
          cp -r packages/sdk/dist/* deploy/sdk/
      - uses: actions/configure-pages@v5
      - uses: actions/upload-pages-artifact@v3
        with: { path: deploy }
      - id: deploy
        uses: actions/deploy-pages@v4
```

---

## 13. Verification gates

"Done" means all of these pass on a clean clone:

1. `pnpm install` (frozen lockfile)
2. `pnpm typecheck` — 0 errors, strict + noUncheckedIndexedAccess + exactOptionalPropertyTypes
3. `pnpm lint` — 0 errors
4. `pnpm test` — Vitest green, risk engine 100% branch coverage
5. `pnpm build` — both packages build cleanly
6. `pnpm preview` — host loads at `localhost:4173/verifykit/`, SDK federates in, manual full-flow completes
7. `pnpm test:e2e` — all 6 Playwright specs green on chromium

---

## 14. Out of scope (re-confirmed)

- Real OCR / biometric matching (deterministic mocks only)
- Real backend (MSW everywhere)
- Auth, multi-tenancy, persistence beyond session
- Mobile-native SDK
- Locales beyond `en` (locale prop wired but only English implemented)
- SSR
- Back navigation in step flow

---

## 15. Open risks / unknowns

| Risk | Mitigation |
|---|---|
| `@module-federation/vite` API drift vs published examples | Pin exact version; CLAUDE.md to flag plugin choice for reviewers |
| MSW SW registration scope on GitHub Pages subpath `/verifykit/` | SW served from host's `public/mockServiceWorker.js` so scope is `/verifykit/`; verify in preview before CI |
| Comlink + Vite worker `new URL(..., import.meta.url)` HMR quirks | Workers are pure; Vitest tests bypass Comlink entirely |
| React 19 + federation singleton resolution | Shared config marks react, react-dom, @tanstack/react-query as singletons with requiredVersion |
| `cssCodeSplit: false` may not be honored when federating | If SDK styles fragment, switch to a manual `?inline` CSS import in `VerifyKit.tsx` |

---

## 16. Handoff

Next step: implementation plan via `writing-plans` skill, which will break this design into ordered, verifiable tasks.
