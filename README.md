# VerifyKit

A demo identity verification SDK built as a federated micro-frontend. The SDK is consumed by a host shell via Vite Module Federation, mirroring the architecture used by identity orchestration platforms like FrankieOne.

**Live demo:** https://kevinciang1006.github.io/verifykit/

## Architecture

```
┌─────────────────────────────────────────────────────────────┐
│  Host shell (@verifykit/host)                               │
│  React + Tailwind + shadcn-style UI                         │
│  ── MSW service worker registered at /verifykit/ ──         │
│         │                                                   │
│         │ runtime federation import                         │
│         ▼                                                   │
│  SDK (@verifykit/sdk)                                       │
│  <VerifyKit> ── Steps ── TanStack Query mutations           │
│                       └─ Web Worker (Comlink) risk engine   │
│                                                             │
│  MSW handlers + named seed scenarios                        │
└─────────────────────────────────────────────────────────────┘
```

## Why this matters

Identity orchestration platforms typically embed their verification UI into customer products via a federated SDK. This demo reproduces that pattern end-to-end: the SDK is a runtime-loaded remote, ships its own scoped styles so it doesn't dictate the host's design system, owns its own mocked backend (so the demo works without any infrastructure), and exposes a small, fully-typed public API.

## SDK usage

```tsx
import { VerifyKit } from '@verifykit/sdk'

<VerifyKit
  apiKey="your-key"
  workspaceId="ws_123"
  config={{ steps: ['document', 'selfie', 'address'], theme: 'light' }}
  onComplete={(result) => console.log(result)}
  onError={(error) => console.error(error)}
  onStepChange={(step) => console.log('Now on:', step)}
/>
```

## Local development

```bash
pnpm install
pnpm dev        # SDK on :5174, host on :5173
```

Open http://localhost:5173 and click "Try the demo".

## Build & test

```bash
pnpm typecheck
pnpm lint
pnpm test           # Vitest (risk engine, scenarios)
pnpm build          # SDK first, then host
pnpm preview        # Host preview on :4173
pnpm test:e2e       # Playwright across 3 browsers locally; chromium-only in CI
```

## Deterministic E2E seeds

Append `?seed=<name>` to the verify URL to force a scenario:
- `happy` → all signals positive → approved
- `expired` → expired document → rejected
- `low-selfie` → confidence 0.6 → manual review
- `fail-once` → first document upload fails, retry succeeds

## Tech stack

- React 19, TypeScript (strict + noUncheckedIndexedAccess + exactOptionalPropertyTypes)
- Vite 5, `@module-federation/vite`
- TanStack Query v5, MSW v2, Comlink
- Tailwind CSS 3 + shadcn-style tokens (host only)
- Playwright, Vitest
- pnpm 9 workspaces, GitHub Actions

## Trade-offs

This is a portfolio demo. Honest about what's mocked:

- No real OCR or biometric matching — MSW returns canned data
- No backend — handlers respond inline in the service worker
- No persistence beyond session lifetime
- Single locale (English) wired into the prop; no actual translations
- No back navigation in the step flow (kept scope tight)

These choices keep the architectural patterns (federation, async UX, worker-based scoring, audit log) front and center.

## Documentation

- `PRD.md` — product requirements (canonical spec)
- `AGENTS.md` — rules for AI agents working in this repo
- `CLAUDE.md` — Claude Code-specific guidance
- `docs/superpowers/specs/2026-05-12-verifykit-design.md` — design decisions resolving open implementation choices
