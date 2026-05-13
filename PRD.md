# VerifyKit — Product Requirements Document

## Overview

**VerifyKit** is a demo identity verification SDK and host shell application that demonstrates a micro-frontend architecture for embeddable KYC/AML verification flows. The SDK is consumed by a host application via Vite Module Federation, mirroring the real-world pattern used by identity orchestration platforms like FrankieOne.

This is a portfolio demo built to showcase senior frontend engineering capabilities: micro-frontend architecture, SDK design, async UX patterns, type-safe domain modeling, and end-to-end testing.

## Goals

- Demonstrate **micro-frontend architecture** using Vite Module Federation
- Build an **embeddable verification SDK** with a clean public API
- Showcase **fintech domain modeling** (KYC steps, risk scoring, audit logs) in TypeScript
- Demonstrate **async UX craft**: loading states, retries, error boundaries, optimistic updates
- Demonstrate **Spec-Driven Development**: PRD, AGENTS.md, and traceable implementation
- Deliver **Playwright E2E tests** covering the full verification journey
- Deploy via **GitHub Actions** to GitHub Pages — both the SDK and the host shell

## Non-Goals

- Real document OCR or biometric matching (mocked deterministically)
- Real backend service (MSW handles all network calls)
- Authentication, multi-tenancy, or persistence beyond session storage
- Mobile-native SDK (web only)

## Architecture

### Repository Layout (monorepo, pnpm workspaces)

```
verifykit/
├── packages/
│   ├── sdk/              # The verification SDK (Module Federation remote)
│   │   ├── src/
│   │   │   ├── components/
│   │   │   ├── hooks/
│   │   │   ├── lib/
│   │   │   ├── workers/
│   │   │   ├── api/         # MSW handlers
│   │   │   ├── types/
│   │   │   └── index.ts     # Public SDK entry
│   │   ├── vite.config.ts
│   │   └── package.json
│   └── host/             # Demo consumer app (Module Federation host)
│       ├── src/
│       ├── vite.config.ts
│       └── package.json
├── tests/
│   └── e2e/              # Playwright tests
├── .github/
│   └── workflows/
│       └── deploy.yml
├── AGENTS.md
├── CLAUDE.md
├── PRD.md
├── README.md
├── playwright.config.ts
├── pnpm-workspace.yaml
└── package.json
```

### Module Federation Setup

- **SDK (remote)**: exposes `./VerifyKit` (the main React component) and `./types`
- **Host**: consumes the SDK via `@verifykit/sdk` federated module
- Build output: SDK builds to its own `dist/` and publishes a `remoteEntry.js`
- Both deployed as separate paths on GitHub Pages (`/verifykit/sdk/` and `/verifykit/host/`)

### Public SDK API

```ts
import { VerifyKit } from '@verifykit/sdk'

<VerifyKit
  apiKey="demo-key"
  workspaceId="ws_demo"
  config={{
    steps: ['document', 'selfie', 'address'],
    theme: 'light' | 'dark',
    locale: 'en' | 'id',
  }}
  onComplete={(result: VerificationResult) => void}
  onError={(error: VerifyKitError) => void}
  onStepChange={(step: VerificationStep) => void}
/>
```

## Verification Flow

Four sequential steps, each backed by a mocked API endpoint:

1. **Document Verification** — upload front + back of ID; OCR mock extracts name, DOB, expiry, document number
2. **Selfie Liveness** — webcam-style capture mock (uses placeholder image), returns confidence score
3. **Address Verification** — form input + mock address lookup
4. **Risk Decision** — aggregates all signals, runs deterministic rules engine in a Web Worker, returns one of: `approved`, `manual_review`, `rejected`

### Risk Scoring Rules (Web Worker)

Deterministic rules — easy to reason about and test:

| Signal | Rule | Score Impact |
|---|---|---|
| Document expiry | < 6 months | -20 |
| Document expiry | expired | reject |
| Selfie confidence | < 0.7 | manual review |
| Selfie confidence | 0.7 - 0.85 | -10 |
| Address mismatch | name on doc != address record | -15 |
| Document type | passport | +5 |
| All clear | base score 100 | — |

Final decision: `>= 80 → approved`, `60-79 → manual_review`, `< 60 → rejected`

### Mock API (MSW)

| Endpoint | Method | Latency | Failure Rate |
|---|---|---|---|
| `/v1/verify/session` | POST | 200-400ms | 0% |
| `/v1/verify/document` | POST | 800-2000ms | 10% |
| `/v1/verify/selfie` | POST | 600-1200ms | 5% |
| `/v1/verify/address` | POST | 300-700ms | 0% |
| `/v1/verify/:id/decision` | GET | 400-800ms | 0% |
| `/v1/verify/:id/audit` | GET | 200-400ms | 0% |

All handlers live in `packages/sdk/src/api/handlers.ts` and are bundled with the SDK so the demo works without any external dependency.

## UX Requirements

- **Step indicator** — current step / total, with completed checkmarks
- **Loading states** — skeleton or spinner per step, never just a blank screen
- **Error UX** — retry button on failed steps, clear error messages, no silent failures
- **Optimistic updates** — document upload shows preview immediately
- **Audit log panel** (host shell only) — shows real-time event stream as user progresses
- **Theme support** — light/dark via CSS variables and a `data-theme` attribute
- **Keyboard accessible** — all interactive elements reachable via Tab; visible focus rings
- **Responsive** — works on mobile viewport (375px+)

## Tech Stack

- **React 19** + **TypeScript** (strict mode, no `any`)
- **Vite** + **@originjs/vite-plugin-federation**
- **Tailwind CSS** + **shadcn/ui** (host shell), inline component styles for SDK (no Tailwind dependency leak)
- **TanStack Query** for server state in the SDK
- **MSW** (Mock Service Worker) for API mocking
- **Web Worker** for risk scoring engine (Comlink for typed messaging)
- **Playwright** for E2E tests
- **Vitest** for unit tests on the rules engine
- **pnpm** workspaces
- **GitHub Actions** for CI/CD

## Testing Strategy

### Unit Tests (Vitest)
- Risk scoring rules — every branch covered
- Type guards and validators
- API mock handler logic

### E2E Tests (Playwright)
- **Happy path**: complete all steps → approved decision
- **Manual review path**: low selfie confidence → manual review outcome
- **Rejection path**: expired document → rejected outcome
- **Error recovery**: simulated upload failure → retry → success
- **Audit log**: events appear in correct order during flow
- **Accessibility**: keyboard-only navigation through full flow

## Deployment

- **Host shell**: `https://kevinciang1006.github.io/verifykit/`
- **SDK remoteEntry**: `https://kevinciang1006.github.io/verifykit/sdk/assets/remoteEntry.js`
- Single GitHub Actions workflow builds both packages, then deploys to GitHub Pages
- Use `HashRouter` / hash-based navigation in host to work on Pages
- `base` paths configured per package in vite.config.ts

## Code Quality Rules

- TypeScript strict mode, `noUncheckedIndexedAccess: true`, no `any`
- ESLint + Prettier; pre-commit via simple-git-hooks
- Public SDK API surface fully typed and exported from `index.ts`
- All async UI states explicitly modeled (`idle | loading | success | error`)
- React 19 patterns: `use()`, Server Components where applicable, transitions for non-blocking UI updates
- All components functional, no class components
- File naming: kebab-case for files, PascalCase for components
- One component per file; co-locate tests as `Component.test.tsx`

## Out of Scope (explicitly)

- Real document parsing or biometric verification
- Multi-tenant workspace management
- Subscription / billing
- Internationalization beyond English (locale prop wired but only `en` implemented)
- Server-side rendering

## Success Criteria

- Both apps deploy to GitHub Pages and load successfully
- Full verification flow completes end-to-end in the host shell
- Module Federation correctly loads SDK as a remote at runtime
- All Playwright tests pass in CI
- README clearly explains architecture, setup, and the SDK API
- Code is readable enough that a reviewer can trace any UI behavior to its handler/rule in under 60 seconds
