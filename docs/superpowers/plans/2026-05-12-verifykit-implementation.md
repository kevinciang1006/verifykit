# VerifyKit Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Scaffold the VerifyKit monorepo (federated SDK + host shell + MSW + Web Worker + E2E + CI) so that all seven verification gates in spec §13 pass on a clean clone.

**Architecture:** pnpm workspaces with two packages — `@verifykit/sdk` (Module Federation remote exposing `<VerifyKit>` via `@module-federation/vite`) and `@verifykit/host` (consumer). MSW intercepts all `/v1/verify/*` requests in dev, test, and production. Risk scoring runs in a Web Worker via Comlink. Playwright E2E covers six user journeys with deterministic seeded scenarios.

**Tech Stack:** React 19, TypeScript (strict + noUncheckedIndexedAccess + exactOptionalPropertyTypes), Vite 6, `@module-federation/vite`, TanStack Query v5, MSW v2, Comlink, Tailwind v3 + shadcn/ui (host only), Playwright, Vitest, pnpm 9, GitHub Actions.

**Source-of-truth references** (read these before any task):
- Spec: `docs/superpowers/specs/2026-05-12-verifykit-design.md`
- Product: `PRD.md`
- Agent rules: `AGENTS.md`

---

## Checkpoint 1 — Monorepo foundation

### Task 1: Root configuration

**Files:**
- Create: `package.json`
- Create: `pnpm-workspace.yaml`
- Create: `tsconfig.base.json`
- Create: `.prettierrc`
- Create: `eslint.config.js`
- Create: `vitest.config.ts`
- Modify: `.gitignore` (already exists from initial commit; verify content)

- [ ] **Step 1: Create `package.json`**

```json
{
  "name": "verifykit",
  "private": true,
  "version": "0.0.0",
  "type": "module",
  "packageManager": "pnpm@9.12.0",
  "engines": { "node": ">=20" },
  "scripts": {
    "dev": "pnpm -r --parallel dev",
    "build": "pnpm --filter @verifykit/sdk build && pnpm --filter @verifykit/host build",
    "preview": "pnpm --filter @verifykit/host preview",
    "test": "vitest run",
    "test:e2e": "playwright test",
    "typecheck": "tsc -b",
    "lint": "eslint .",
    "format": "prettier --write ."
  },
  "devDependencies": {
    "@eslint/js": "^9.12.0",
    "@playwright/test": "^1.48.0",
    "@types/node": "^20.16.5",
    "@typescript-eslint/eslint-plugin": "^8.8.0",
    "@typescript-eslint/parser": "^8.8.0",
    "@vitest/coverage-v8": "^2.1.2",
    "eslint": "^9.12.0",
    "eslint-plugin-react": "^7.37.1",
    "eslint-plugin-react-hooks": "^5.0.0",
    "prettier": "^3.3.3",
    "typescript": "^5.6.2",
    "vitest": "^2.1.2"
  }
}
```

- [ ] **Step 2: Create `pnpm-workspace.yaml`**

```yaml
packages:
  - 'packages/*'
```

- [ ] **Step 3: Create `tsconfig.base.json`**

```json
{
  "compilerOptions": {
    "target": "ES2022",
    "lib": ["ES2022", "DOM", "DOM.Iterable", "WebWorker"],
    "module": "ESNext",
    "moduleResolution": "Bundler",
    "jsx": "react-jsx",
    "strict": true,
    "noUncheckedIndexedAccess": true,
    "exactOptionalPropertyTypes": true,
    "noImplicitOverride": true,
    "noFallthroughCasesInSwitch": true,
    "noUnusedLocals": true,
    "noUnusedParameters": true,
    "isolatedModules": true,
    "esModuleInterop": true,
    "skipLibCheck": true,
    "forceConsistentCasingInFileNames": true,
    "resolveJsonModule": true,
    "verbatimModuleSyntax": true,
    "allowImportingTsExtensions": false,
    "useDefineForClassFields": true
  }
}
```

- [ ] **Step 4: Create `.prettierrc`**

```json
{
  "semi": false,
  "singleQuote": true,
  "trailingComma": "all",
  "tabWidth": 2,
  "printWidth": 100,
  "arrowParens": "always"
}
```

- [ ] **Step 5: Create `eslint.config.js`**

```js
import js from '@eslint/js'
import tsParser from '@typescript-eslint/parser'
import tsPlugin from '@typescript-eslint/eslint-plugin'
import reactPlugin from 'eslint-plugin-react'
import reactHooks from 'eslint-plugin-react-hooks'

export default [
  js.configs.recommended,
  {
    files: ['**/*.{ts,tsx}'],
    languageOptions: {
      parser: tsParser,
      parserOptions: { ecmaVersion: 'latest', sourceType: 'module', ecmaFeatures: { jsx: true } },
      globals: { window: 'readonly', document: 'readonly', console: 'readonly', URL: 'readonly', fetch: 'readonly', self: 'readonly', navigator: 'readonly', setTimeout: 'readonly', clearTimeout: 'readonly', HTMLElement: 'readonly', HTMLDivElement: 'readonly', HTMLInputElement: 'readonly', CustomEvent: 'readonly', URLSearchParams: 'readonly', FormData: 'readonly', File: 'readonly', Blob: 'readonly', Worker: 'readonly' },
    },
    plugins: { '@typescript-eslint': tsPlugin, react: reactPlugin, 'react-hooks': reactHooks },
    rules: {
      ...tsPlugin.configs.recommended.rules,
      ...reactPlugin.configs.recommended.rules,
      ...reactHooks.configs.recommended.rules,
      '@typescript-eslint/no-explicit-any': 'error',
      'react/react-in-jsx-scope': 'off',
      'react/prop-types': 'off',
    },
    settings: { react: { version: '19' } },
  },
  { ignores: ['**/dist/**', '**/node_modules/**', 'packages/host/public/mockServiceWorker.js'] },
]
```

- [ ] **Step 6: Create `vitest.config.ts`**

```ts
import { defineConfig } from 'vitest/config'

export default defineConfig({
  test: {
    environment: 'node',
    include: ['packages/**/*.test.{ts,tsx}'],
    coverage: { provider: 'v8', reporter: ['text', 'html'], include: ['packages/sdk/src/workers/**', 'packages/sdk/src/api/scenarios.ts'] },
  },
})
```

- [ ] **Step 7: Verify `.gitignore` content**

Run: `cat .gitignore`
Expected output includes: `node_modules`, `dist`, `.DS_Store`, `*.log`, `.env`, `.env.local`, `.vite`, `coverage`, `playwright-report`, `test-results`.

If anything is missing, add it.

- [ ] **Step 8: Install dependencies**

Run: `pnpm install`
Expected: pnpm creates `pnpm-lock.yaml`, installs root devDependencies, no errors.

- [ ] **Step 9: Verify typecheck runs (will be empty / no projects)**

Run: `pnpm typecheck`
Expected: tsc reports "no inputs found" or builds nothing — this is fine; we have no `references` yet. Once we add package tsconfigs (Tasks 2, 11), this becomes the canonical typecheck.

If tsc errors due to missing references, that's OK at this stage — we add references in later tasks. Move on.

- [ ] **Step 10: Commit**

```bash
git add package.json pnpm-workspace.yaml tsconfig.base.json .prettierrc eslint.config.js vitest.config.ts pnpm-lock.yaml .gitignore
git commit -m "chore: root monorepo configuration"
```

---

### Task 2: Package skeletons (SDK + host)

**Files:**
- Create: `packages/sdk/package.json`
- Create: `packages/sdk/tsconfig.json`
- Create: `packages/host/package.json`
- Create: `packages/host/tsconfig.json`
- Create: `packages/host/index.html`
- Modify: `tsconfig.base.json` references (skip — we use project references in package tsconfigs instead)

- [ ] **Step 1: Create `packages/sdk/package.json`**

```json
{
  "name": "@verifykit/sdk",
  "version": "0.0.0",
  "private": true,
  "type": "module",
  "scripts": {
    "dev": "vite",
    "build": "vite build",
    "preview": "vite preview"
  },
  "dependencies": {
    "@tanstack/react-query": "^5.59.0",
    "comlink": "^4.4.1",
    "msw": "^2.4.9",
    "react": "^19.0.0",
    "react-dom": "^19.0.0"
  },
  "devDependencies": {
    "@module-federation/vite": "^1.1.13",
    "@types/react": "^19.0.0",
    "@types/react-dom": "^19.0.0",
    "@vitejs/plugin-react": "^4.3.2",
    "typescript": "^5.6.2",
    "vite": "^5.4.8"
  }
}
```

> Note: `@module-federation/vite` does not officially support Vite 6 yet at time of writing. Pin Vite to ^5.4 across both packages to stay on the supported version.

- [ ] **Step 2: Create `packages/sdk/tsconfig.json`**

```json
{
  "extends": "../../tsconfig.base.json",
  "compilerOptions": {
    "outDir": "./dist-types",
    "noEmit": true,
    "rootDir": "./src",
    "types": ["vite/client"]
  },
  "include": ["src/**/*", "vite.config.ts"]
}
```

- [ ] **Step 3: Create `packages/host/package.json`**

```json
{
  "name": "@verifykit/host",
  "version": "0.0.0",
  "private": true,
  "type": "module",
  "scripts": {
    "dev": "vite",
    "build": "vite build",
    "preview": "vite preview --port 4173"
  },
  "dependencies": {
    "@radix-ui/react-tabs": "^1.1.1",
    "@tanstack/react-query": "^5.59.0",
    "class-variance-authority": "^0.7.0",
    "clsx": "^2.1.1",
    "react": "^19.0.0",
    "react-dom": "^19.0.0",
    "react-router-dom": "^6.26.2",
    "tailwind-merge": "^2.5.2"
  },
  "devDependencies": {
    "@module-federation/vite": "^1.1.13",
    "@types/react": "^19.0.0",
    "@types/react-dom": "^19.0.0",
    "@vitejs/plugin-react": "^4.3.2",
    "autoprefixer": "^10.4.20",
    "postcss": "^8.4.47",
    "tailwindcss": "^3.4.13",
    "typescript": "^5.6.2",
    "vite": "^5.4.8"
  }
}
```

- [ ] **Step 4: Create `packages/host/tsconfig.json`**

```json
{
  "extends": "../../tsconfig.base.json",
  "compilerOptions": {
    "outDir": "./dist-types",
    "noEmit": true,
    "rootDir": "./src",
    "types": ["vite/client"]
  },
  "include": ["src/**/*", "vite.config.ts"]
}
```

- [ ] **Step 5: Create `packages/host/index.html`**

```html
<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>VerifyKit — Identity Verification Demo</title>
  </head>
  <body>
    <div id="root"></div>
    <script type="module" src="/src/main.tsx"></script>
  </body>
</html>
```

- [ ] **Step 6: Update root tsconfig to reference packages**

Replace the contents of `tsconfig.base.json` with the new base + add a root `tsconfig.json` for project references:

Create `tsconfig.json` at repo root:

```json
{
  "files": [],
  "references": [
    { "path": "./packages/sdk" },
    { "path": "./packages/host" }
  ]
}
```

(`tsconfig.base.json` stays as-is from Task 1; the new root `tsconfig.json` is what `tsc -b` reads.)

- [ ] **Step 7: Install workspace dependencies**

Run: `pnpm install`
Expected: pnpm resolves both packages, installs their deps, updates lockfile.

- [ ] **Step 8: Verify typecheck still runs**

Run: `pnpm typecheck`
Expected: tsc -b walks both references; both packages currently have no source, so output should be empty or "nothing to build". No errors.

- [ ] **Step 9: Commit**

```bash
git add packages/sdk/package.json packages/sdk/tsconfig.json packages/host/package.json packages/host/tsconfig.json packages/host/index.html tsconfig.json pnpm-lock.yaml
git commit -m "chore: scaffold sdk and host package skeletons"
```

---

## Checkpoint 2 — SDK core logic

### Task 3: SDK public types

**Files:**
- Create: `packages/sdk/src/types/index.ts`

- [ ] **Step 1: Create `packages/sdk/src/types/index.ts`**

```ts
export type VerificationStep = 'document' | 'selfie' | 'address' | 'decision'
export type VerificationOutcome = 'approved' | 'manual_review' | 'rejected'

export interface DocumentResult {
  firstName: string
  lastName: string
  dob: string
  documentNumber: string
  expiryDate: string
  documentType: 'passport' | 'drivers_license' | 'national_id'
}

export interface SelfieResult {
  confidence: number
  capturedAt: string
}

export interface AddressResult {
  country: string
  line1: string
  city: string
  postalCode: string
  matches: boolean
}

export interface RiskSignal {
  type: string
  value: string | number | boolean
  scoreImpact: number
  reason: string
}

export interface VerificationResult {
  sessionId: string
  outcome: VerificationOutcome
  score: number
  signals: RiskSignal[]
  completedAt: string
}

export interface VerifyKitConfig {
  steps?: VerificationStep[] | undefined
  theme?: 'light' | 'dark' | undefined
  locale?: 'en' | 'id' | undefined
}

export type VerifyKitErrorCode =
  | 'SESSION_FAILED'
  | 'UPLOAD_FAILED'
  | 'NETWORK_ERROR'
  | 'WORKER_FAILED'
  | 'INVALID_CONFIG'
  | 'UNKNOWN'

export class VerifyKitError extends Error {
  public override readonly name = 'VerifyKitError'
  constructor(
    public readonly code: VerifyKitErrorCode,
    message: string,
    public readonly cause?: unknown,
  ) {
    super(message)
  }
}

export interface VerifyKitProps {
  apiKey: string
  workspaceId: string
  config?: VerifyKitConfig | undefined
  onComplete?: ((result: VerificationResult) => void) | undefined
  onError?: ((error: VerifyKitError) => void) | undefined
  onStepChange?: ((step: VerificationStep) => void) | undefined
}

export type AuditEventType =
  | 'session.created'
  | 'document.uploaded'
  | 'document.verified'
  | 'document.retry'
  | 'selfie.captured'
  | 'selfie.retry'
  | 'address.submitted'
  | 'address.retry'
  | 'risk.calculated'
  | 'decision.rendered'

export interface AuditEvent {
  id: string
  timestamp: string
  type: AuditEventType
  step?: VerificationStep
  data: Record<string, unknown>
}
```

- [ ] **Step 2: Verify typecheck**

Run: `pnpm typecheck`
Expected: 0 errors.

- [ ] **Step 3: Commit**

```bash
git add packages/sdk/src/types/index.ts
git commit -m "feat(sdk): public type definitions"
```

---

### Task 4: Risk engine — failing tests first (TDD red)

**Files:**
- Create: `packages/sdk/src/workers/risk-engine.test.ts`

- [ ] **Step 1: Write the failing test file**

```ts
import { describe, expect, it } from 'vitest'
import { calculateRisk, type RiskInput } from './risk-engine'
import type { DocumentResult, SelfieResult, AddressResult } from '../types'

function makeInput(overrides: Partial<{ document: Partial<DocumentResult>; selfie: Partial<SelfieResult>; address: Partial<AddressResult> }> = {}): RiskInput {
  const today = new Date('2026-05-12')
  const tenYearsAway = new Date(today)
  tenYearsAway.setFullYear(today.getFullYear() + 10)
  return {
    document: {
      firstName: 'Ada',
      lastName: 'Lovelace',
      dob: '1990-01-01',
      documentNumber: 'P1234567',
      expiryDate: tenYearsAway.toISOString().slice(0, 10),
      documentType: 'drivers_license',
      ...overrides.document,
    },
    selfie: { confidence: 0.95, capturedAt: today.toISOString(), ...overrides.selfie },
    address: { country: 'AU', line1: '1 George St', city: 'Sydney', postalCode: '2000', matches: true, ...overrides.address },
    now: today,
  }
}

describe('calculateRisk — document expiry rule', () => {
  it('rejects an expired document outright', () => {
    const result = calculateRisk(makeInput({ document: { expiryDate: '2020-01-01' } }))
    expect(result.outcome).toBe('rejected')
    expect(result.signals.find((s) => s.type === 'document.expired')).toBeDefined()
  })

  it('subtracts 20 when document expires in less than 6 months', () => {
    const result = calculateRisk(makeInput({ document: { expiryDate: '2026-08-01' } }))
    const signal = result.signals.find((s) => s.type === 'document.expiring_soon')
    expect(signal?.scoreImpact).toBe(-20)
  })

  it('no expiry penalty for documents expiring more than 6 months away', () => {
    const result = calculateRisk(makeInput({ document: { expiryDate: '2030-01-01' } }))
    expect(result.signals.find((s) => s.type === 'document.expiring_soon')).toBeUndefined()
    expect(result.signals.find((s) => s.type === 'document.expired')).toBeUndefined()
  })
})

describe('calculateRisk — selfie confidence rule', () => {
  it('forces manual review when confidence below 0.7', () => {
    const result = calculateRisk(makeInput({ selfie: { confidence: 0.6 } }))
    expect(result.outcome).toBe('manual_review')
    expect(result.signals.find((s) => s.type === 'selfie.low_confidence')).toBeDefined()
  })

  it('subtracts 10 when confidence between 0.7 and 0.85 inclusive', () => {
    const result = calculateRisk(makeInput({ selfie: { confidence: 0.8 } }))
    const signal = result.signals.find((s) => s.type === 'selfie.moderate_confidence')
    expect(signal?.scoreImpact).toBe(-10)
  })

  it('no penalty for confidence above 0.85', () => {
    const result = calculateRisk(makeInput({ selfie: { confidence: 0.9 } }))
    expect(result.signals.find((s) => s.type === 'selfie.moderate_confidence')).toBeUndefined()
    expect(result.signals.find((s) => s.type === 'selfie.low_confidence')).toBeUndefined()
  })
})

describe('calculateRisk — address rule', () => {
  it('subtracts 15 when address does not match', () => {
    const result = calculateRisk(makeInput({ address: { matches: false } }))
    const signal = result.signals.find((s) => s.type === 'address.mismatch')
    expect(signal?.scoreImpact).toBe(-15)
  })

  it('no penalty when address matches', () => {
    const result = calculateRisk(makeInput({ address: { matches: true } }))
    expect(result.signals.find((s) => s.type === 'address.mismatch')).toBeUndefined()
  })
})

describe('calculateRisk — document type bonus', () => {
  it('adds 5 for passport', () => {
    const result = calculateRisk(makeInput({ document: { documentType: 'passport' } }))
    const signal = result.signals.find((s) => s.type === 'document.type_bonus')
    expect(signal?.scoreImpact).toBe(5)
  })

  it('no bonus for drivers_license', () => {
    const result = calculateRisk(makeInput({ document: { documentType: 'drivers_license' } }))
    expect(result.signals.find((s) => s.type === 'document.type_bonus')).toBeUndefined()
  })

  it('no bonus for national_id', () => {
    const result = calculateRisk(makeInput({ document: { documentType: 'national_id' } }))
    expect(result.signals.find((s) => s.type === 'document.type_bonus')).toBeUndefined()
  })
})

describe('calculateRisk — threshold transitions', () => {
  it('all clear → score 100 → approved', () => {
    const result = calculateRisk(makeInput())
    expect(result.score).toBe(100)
    expect(result.outcome).toBe('approved')
  })

  it('passport + clean → score 105', () => {
    const result = calculateRisk(makeInput({ document: { documentType: 'passport' } }))
    expect(result.score).toBe(105)
    expect(result.outcome).toBe('approved')
  })

  it('score >= 80 → approved', () => {
    const result = calculateRisk(makeInput({ selfie: { confidence: 0.8 }, document: { documentType: 'passport' } }))
    // 100 - 10 (moderate selfie) + 5 (passport) = 95
    expect(result.score).toBe(95)
    expect(result.outcome).toBe('approved')
  })

  it('score 60–79 → manual_review', () => {
    const result = calculateRisk(makeInput({ selfie: { confidence: 0.8 }, address: { matches: false } }))
    // 100 - 10 - 15 = 75
    expect(result.score).toBe(75)
    expect(result.outcome).toBe('manual_review')
  })

  it('score < 60 → rejected', () => {
    const result = calculateRisk(makeInput({ selfie: { confidence: 0.8 }, address: { matches: false }, document: { expiryDate: '2026-08-01' } }))
    // 100 - 10 - 15 - 20 = 55
    expect(result.score).toBe(55)
    expect(result.outcome).toBe('rejected')
  })

  it('boundary: exactly 80 → approved', () => {
    const result = calculateRisk(makeInput({ selfie: { confidence: 0.8 }, address: { matches: false }, document: { documentType: 'passport' } }))
    // 100 - 10 - 15 + 5 = 80
    expect(result.score).toBe(80)
    expect(result.outcome).toBe('approved')
  })

  it('boundary: exactly 60 → manual_review', () => {
    // craft inputs that sum to exactly 60
    const result = calculateRisk(makeInput({ selfie: { confidence: 0.8 }, address: { matches: false }, document: { expiryDate: '2026-08-01', documentType: 'passport' } }))
    // 100 - 10 - 15 - 20 + 5 = 60
    expect(result.score).toBe(60)
    expect(result.outcome).toBe('manual_review')
  })
})

describe('calculateRisk — manual review takes precedence over rejected when selfie low', () => {
  it('low selfie confidence forces manual_review even with otherwise rejectable score', () => {
    const result = calculateRisk(makeInput({ selfie: { confidence: 0.5 }, address: { matches: false }, document: { expiryDate: '2026-08-01' } }))
    expect(result.outcome).toBe('manual_review')
  })

  it('expired document overrides low selfie (reject is hard fail)', () => {
    const result = calculateRisk(makeInput({ document: { expiryDate: '2020-01-01' }, selfie: { confidence: 0.5 } }))
    expect(result.outcome).toBe('rejected')
  })
})
```

- [ ] **Step 2: Run the test to confirm it fails**

Run: `pnpm test`
Expected: FAIL — cannot find module `./risk-engine` (file doesn't exist yet). This confirms the red state.

- [ ] **Step 3: Commit the failing test**

```bash
git add packages/sdk/src/workers/risk-engine.test.ts
git commit -m "test(sdk): risk engine specs (red)"
```

---

### Task 5: Risk engine — implementation (TDD green)

**Files:**
- Create: `packages/sdk/src/workers/risk-engine.ts`

- [ ] **Step 1: Write the minimal implementation**

```ts
import * as Comlink from 'comlink'
import type { DocumentResult, SelfieResult, AddressResult, RiskSignal, VerificationOutcome } from '../types'

export interface RiskInput {
  document: DocumentResult
  selfie: SelfieResult
  address: AddressResult
  now?: Date
}

export interface RiskOutput {
  score: number
  outcome: VerificationOutcome
  signals: RiskSignal[]
}

const BASE_SCORE = 100
const APPROVED_THRESHOLD = 80
const MANUAL_REVIEW_THRESHOLD = 60
const SIX_MONTHS_MS = 1000 * 60 * 60 * 24 * 30 * 6

export function calculateRisk(input: RiskInput): RiskOutput {
  const now = input.now ?? new Date()
  const signals: RiskSignal[] = []
  let score = BASE_SCORE
  let hardReject = false
  let forceManualReview = false

  const expiry = new Date(input.document.expiryDate)
  const msUntilExpiry = expiry.getTime() - now.getTime()

  if (msUntilExpiry < 0) {
    hardReject = true
    signals.push({
      type: 'document.expired',
      value: input.document.expiryDate,
      scoreImpact: 0,
      reason: `Document expired on ${input.document.expiryDate}`,
    })
  } else if (msUntilExpiry < SIX_MONTHS_MS) {
    score -= 20
    signals.push({
      type: 'document.expiring_soon',
      value: input.document.expiryDate,
      scoreImpact: -20,
      reason: `Document expires within 6 months (${input.document.expiryDate})`,
    })
  }

  if (input.selfie.confidence < 0.7) {
    forceManualReview = true
    signals.push({
      type: 'selfie.low_confidence',
      value: input.selfie.confidence,
      scoreImpact: 0,
      reason: `Selfie confidence ${input.selfie.confidence.toFixed(2)} below 0.70 threshold`,
    })
  } else if (input.selfie.confidence <= 0.85) {
    score -= 10
    signals.push({
      type: 'selfie.moderate_confidence',
      value: input.selfie.confidence,
      scoreImpact: -10,
      reason: `Selfie confidence ${input.selfie.confidence.toFixed(2)} in moderate band`,
    })
  }

  if (!input.address.matches) {
    score -= 15
    signals.push({
      type: 'address.mismatch',
      value: false,
      scoreImpact: -15,
      reason: 'Name on document does not match address record',
    })
  }

  if (input.document.documentType === 'passport') {
    score += 5
    signals.push({
      type: 'document.type_bonus',
      value: 'passport',
      scoreImpact: 5,
      reason: 'Passport document type bonus',
    })
  }

  let outcome: VerificationOutcome
  if (hardReject) {
    outcome = 'rejected'
  } else if (forceManualReview) {
    outcome = 'manual_review'
  } else if (score >= APPROVED_THRESHOLD) {
    outcome = 'approved'
  } else if (score >= MANUAL_REVIEW_THRESHOLD) {
    outcome = 'manual_review'
  } else {
    outcome = 'rejected'
  }

  return { score, outcome, signals }
}

if (typeof self !== 'undefined' && typeof (self as unknown as { document?: unknown }).document === 'undefined') {
  Comlink.expose({ calculateRisk })
}
```

> The `if (typeof self !== 'undefined' && ...)` guard ensures Comlink only registers when this module loads inside a worker context, not when Vitest imports it for unit testing.

- [ ] **Step 2: Run tests to confirm green**

Run: `pnpm test`
Expected: all `risk-engine.test.ts` tests PASS.

- [ ] **Step 3: Verify branch coverage**

Run: `pnpm test --coverage`
Expected: `risk-engine.ts` reports 100% branch coverage.

If any branch is uncovered, add a test case for it before proceeding.

- [ ] **Step 4: Typecheck**

Run: `pnpm typecheck`
Expected: 0 errors.

- [ ] **Step 5: Commit**

```bash
git add packages/sdk/src/workers/risk-engine.ts
git commit -m "feat(sdk): risk scoring engine (green)"
```

---

### Task 6: Scenarios — failing tests (TDD red)

**Files:**
- Create: `packages/sdk/src/api/scenarios.test.ts`

- [ ] **Step 1: Write the failing tests**

```ts
import { describe, expect, it, beforeEach } from 'vitest'
import { SCENARIOS, getScenario } from './scenarios'

describe('SCENARIOS map', () => {
  it('exposes all five named scenarios', () => {
    expect(Object.keys(SCENARIOS).sort()).toEqual(['default', 'expired', 'fail-once', 'happy', 'low-selfie'])
  })

  it('happy scenario uses passport, far-future expiry, high selfie confidence, matching address', () => {
    expect(SCENARIOS.happy.documentOverrides?.documentType).toBe('passport')
    expect(SCENARIOS.happy.selfieConfidence).toBeGreaterThan(0.85)
    expect(SCENARIOS.happy.addressMatches).toBe(true)
  })

  it('expired scenario sets expiryDate in the past', () => {
    const expiry = SCENARIOS.expired.documentOverrides?.expiryDate
    expect(expiry).toBeDefined()
    expect(new Date(expiry as string).getTime()).toBeLessThan(Date.now())
  })

  it('low-selfie scenario produces a confidence under 0.7', () => {
    expect(SCENARIOS['low-selfie'].selfieConfidence).toBeLessThan(0.7)
  })

  it('fail-once scenario forces a one-time document failure', () => {
    expect(SCENARIOS['fail-once'].forceFailures?.['/v1/verify/document']).toBe('once')
  })
})

describe('getScenario', () => {
  beforeEach(() => {
    // jsdom is not available in node env; we manually replace window
    ;(globalThis as unknown as { window?: { location: { search: string } } }).window = { location: { search: '' } }
  })

  it('returns default scenario when no seed param', () => {
    ;(globalThis as unknown as { window: { location: { search: string } } }).window.location.search = ''
    expect(getScenario().name).toBe('default')
  })

  it('returns named scenario when seed param matches', () => {
    ;(globalThis as unknown as { window: { location: { search: string } } }).window.location.search = '?seed=expired'
    expect(getScenario().name).toBe('expired')
  })

  it('falls back to default for unknown seed values', () => {
    ;(globalThis as unknown as { window: { location: { search: string } } }).window.location.search = '?seed=nonsense'
    expect(getScenario().name).toBe('default')
  })

  it('returns default scenario when window is undefined (SSR safety)', () => {
    delete (globalThis as unknown as { window?: unknown }).window
    expect(getScenario().name).toBe('default')
  })
})
```

- [ ] **Step 2: Run tests, expect failure**

Run: `pnpm test`
Expected: scenarios tests FAIL with "cannot find module './scenarios'".

- [ ] **Step 3: Commit failing tests**

```bash
git add packages/sdk/src/api/scenarios.test.ts
git commit -m "test(sdk): scenario seeds specs (red)"
```

---

### Task 7: Scenarios — implementation (TDD green)

**Files:**
- Create: `packages/sdk/src/api/scenarios.ts`

- [ ] **Step 1: Write the implementation**

```ts
import type { DocumentResult } from '../types'

export type EndpointName =
  | '/v1/verify/session'
  | '/v1/verify/document'
  | '/v1/verify/selfie'
  | '/v1/verify/address'
  | '/v1/verify/:id/decision'
  | '/v1/verify/:id/audit'

export type ScenarioName = 'happy' | 'expired' | 'low-selfie' | 'fail-once' | 'default'

export interface Scenario {
  name: ScenarioName
  documentOverrides?: Partial<DocumentResult>
  selfieConfidence?: number
  addressMatches?: boolean
  forceFailures?: Partial<Record<EndpointName, 'once' | 'always'>>
}

export const SCENARIOS: Record<ScenarioName, Scenario> = {
  happy: {
    name: 'happy',
    documentOverrides: { documentType: 'passport', expiryDate: '2030-12-31' },
    selfieConfidence: 0.95,
    addressMatches: true,
  },
  expired: {
    name: 'expired',
    documentOverrides: { expiryDate: '2020-01-15' },
  },
  'low-selfie': {
    name: 'low-selfie',
    selfieConfidence: 0.6,
  },
  'fail-once': {
    name: 'fail-once',
    forceFailures: { '/v1/verify/document': 'once' },
  },
  default: {
    name: 'default',
  },
}

function isScenarioName(value: string): value is ScenarioName {
  return value in SCENARIOS
}

export function getScenario(): Scenario {
  if (typeof window === 'undefined') return SCENARIOS.default
  const seed = new URLSearchParams(window.location.search).get('seed')
  if (seed && isScenarioName(seed)) {
    return SCENARIOS[seed]
  }
  return SCENARIOS.default
}
```

- [ ] **Step 2: Run tests, expect green**

Run: `pnpm test`
Expected: all scenario tests PASS. Risk engine tests still PASS.

- [ ] **Step 3: Typecheck**

Run: `pnpm typecheck`
Expected: 0 errors.

- [ ] **Step 4: Commit**

```bash
git add packages/sdk/src/api/scenarios.ts
git commit -m "feat(sdk): seeded scenarios for deterministic mocks (green)"
```

---

### Task 8: Mock data + latency helpers

**Files:**
- Create: `packages/sdk/src/api/data.ts`

- [ ] **Step 1: Write the file**

```ts
import type { DocumentResult, SelfieResult, AddressResult } from '../types'

export const DEFAULT_DOCUMENT: DocumentResult = {
  firstName: 'Putri',
  lastName: 'Wijaya',
  dob: '1992-04-18',
  documentNumber: 'A1234567B',
  expiryDate: '2029-08-12',
  documentType: 'drivers_license',
}

export const DEFAULT_SELFIE: SelfieResult = {
  confidence: 0.92,
  capturedAt: new Date().toISOString(),
}

export const DEFAULT_ADDRESS: AddressResult = {
  country: 'ID',
  line1: 'Jl. Sudirman No. 28',
  city: 'Jakarta',
  postalCode: '12190',
  matches: true,
}

export const SAMPLE_ADDRESSES = [
  { country: 'ID', line1: 'Jl. Sudirman No. 28', city: 'Jakarta', postalCode: '12190' },
  { country: 'ID', line1: 'Jl. Diponegoro 14', city: 'Surabaya', postalCode: '60241' },
  { country: 'AU', line1: '1 Martin Place', city: 'Sydney', postalCode: '2000' },
  { country: 'AU', line1: '120 Collins St', city: 'Melbourne', postalCode: '3000' },
] as const

export function randomInRange(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min
}

export function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

export function newSessionId(): string {
  const rand = Math.random().toString(36).slice(2, 10)
  return `ses_${Date.now().toString(36)}_${rand}`
}

export function newAuditId(): string {
  return `evt_${Math.random().toString(36).slice(2, 12)}`
}
```

- [ ] **Step 2: Typecheck**

Run: `pnpm typecheck`
Expected: 0 errors.

- [ ] **Step 3: Commit**

```bash
git add packages/sdk/src/api/data.ts
git commit -m "feat(sdk): mock data and timing helpers"
```

---

### Task 9: MSW handlers + browser worker bootstrap

**Files:**
- Create: `packages/sdk/src/api/handlers.ts`
- Create: `packages/sdk/src/api/browser.ts`

- [ ] **Step 1: Create `handlers.ts`**

```ts
import { http, HttpResponse, delay as mswDelay } from 'msw'
import { getScenario } from './scenarios'
import {
  DEFAULT_DOCUMENT,
  DEFAULT_SELFIE,
  DEFAULT_ADDRESS,
  delay as wait,
  newSessionId,
  randomInRange,
} from './data'
import type { DocumentResult, SelfieResult, AddressResult } from '../types'

const failOnceState: Record<string, boolean> = {}

function shouldFail(endpoint: string, baselineFailureRate: number): boolean {
  const scenario = getScenario()
  const force = scenario.forceFailures?.[endpoint as keyof NonNullable<typeof scenario.forceFailures>]
  if (force === 'always') return true
  if (force === 'once') {
    const key = `${scenario.name}:${endpoint}`
    if (!failOnceState[key]) {
      failOnceState[key] = true
      return true
    }
    return false
  }
  return Math.random() < baselineFailureRate
}

export const handlers = [
  http.post('/v1/verify/session', async () => {
    await wait(randomInRange(200, 400))
    return HttpResponse.json({ sessionId: newSessionId(), scenario: getScenario().name })
  }),

  http.post('/v1/verify/document', async () => {
    await wait(randomInRange(800, 2000))
    if (shouldFail('/v1/verify/document', 0.1)) {
      return new HttpResponse(JSON.stringify({ error: 'Document upload failed' }), {
        status: 502,
        headers: { 'Content-Type': 'application/json' },
      })
    }
    const scenario = getScenario()
    const document: DocumentResult = { ...DEFAULT_DOCUMENT, ...scenario.documentOverrides }
    return HttpResponse.json(document)
  }),

  http.post('/v1/verify/selfie', async () => {
    await wait(randomInRange(600, 1200))
    if (shouldFail('/v1/verify/selfie', 0.05)) {
      return new HttpResponse(JSON.stringify({ error: 'Selfie verification failed' }), {
        status: 502,
        headers: { 'Content-Type': 'application/json' },
      })
    }
    const scenario = getScenario()
    const selfie: SelfieResult = {
      ...DEFAULT_SELFIE,
      confidence: scenario.selfieConfidence ?? DEFAULT_SELFIE.confidence,
      capturedAt: new Date().toISOString(),
    }
    return HttpResponse.json(selfie)
  }),

  http.post('/v1/verify/address', async ({ request }) => {
    await wait(randomInRange(300, 700))
    const body = (await request.json()) as Partial<AddressResult>
    const scenario = getScenario()
    const matches = scenario.addressMatches ?? true
    const address: AddressResult = {
      country: body.country ?? DEFAULT_ADDRESS.country,
      line1: body.line1 ?? DEFAULT_ADDRESS.line1,
      city: body.city ?? DEFAULT_ADDRESS.city,
      postalCode: body.postalCode ?? DEFAULT_ADDRESS.postalCode,
      matches,
    }
    return HttpResponse.json(address)
  }),

  http.get('/v1/verify/:id/decision', async ({ params }) => {
    await mswDelay(randomInRange(400, 800))
    return HttpResponse.json({ sessionId: params.id, note: 'Decision is computed client-side by the SDK worker; this endpoint exists for completeness.' })
  }),

  http.get('/v1/verify/:id/audit', async ({ params }) => {
    await mswDelay(randomInRange(200, 400))
    return HttpResponse.json({ sessionId: params.id, events: [] })
  }),
]
```

- [ ] **Step 2: Create `browser.ts`**

```ts
import { setupWorker } from 'msw/browser'
import { handlers } from './handlers'

let started = false

export async function setupVerifyKitMocks(): Promise<void> {
  if (started || typeof window === 'undefined') return
  const worker = setupWorker(...handlers)
  await worker.start({
    serviceWorker: { url: '/verifykit/mockServiceWorker.js' },
    onUnhandledRequest: 'bypass',
  })
  started = true
}
```

> The hardcoded `/verifykit/` SW URL matches the host's GitHub Pages base. In dev, the host's vite config rewrites the SW URL — handled in Task 22.

- [ ] **Step 3: Typecheck**

Run: `pnpm typecheck`
Expected: 0 errors.

- [ ] **Step 4: Commit**

```bash
git add packages/sdk/src/api/handlers.ts packages/sdk/src/api/browser.ts
git commit -m "feat(sdk): msw handlers and browser worker bootstrap"
```

---

## Checkpoint 3 — SDK components & build

### Task 10: SDK library modules (api-client, query-client, audit-log, async-state)

**Files:**
- Create: `packages/sdk/src/lib/api-client.ts`
- Create: `packages/sdk/src/lib/query-client.ts`
- Create: `packages/sdk/src/lib/audit-log.ts`
- Create: `packages/sdk/src/lib/async-state.ts`

- [ ] **Step 1: Create `api-client.ts`**

```ts
import { VerifyKitError, type VerifyKitErrorCode } from '../types'

interface RequestOptions {
  body?: unknown
  signal?: AbortSignal
  errorCode?: VerifyKitErrorCode
}

export async function request<T>(method: 'GET' | 'POST', url: string, opts: RequestOptions = {}): Promise<T> {
  const errorCode = opts.errorCode ?? 'UPLOAD_FAILED'
  let response: Response
  try {
    response = await fetch(url, {
      method,
      headers: { 'Content-Type': 'application/json' },
      body: opts.body !== undefined ? JSON.stringify(opts.body) : null,
      signal: opts.signal ?? null,
    })
  } catch (cause) {
    throw new VerifyKitError('NETWORK_ERROR', `Network request to ${url} failed`, cause)
  }

  if (!response.ok) {
    let detail: string
    try {
      const json = (await response.json()) as { error?: string }
      detail = json.error ?? `HTTP ${response.status}`
    } catch {
      detail = `HTTP ${response.status}`
    }
    throw new VerifyKitError(errorCode, `${method} ${url} failed: ${detail}`)
  }

  return (await response.json()) as T
}
```

- [ ] **Step 2: Create `query-client.ts`**

```ts
import { QueryClient } from '@tanstack/react-query'

export function createQueryClient(): QueryClient {
  return new QueryClient({
    defaultOptions: {
      queries: { retry: 0, staleTime: Infinity, refetchOnWindowFocus: false },
      mutations: { retry: 0 },
    },
  })
}
```

- [ ] **Step 3: Create `audit-log.ts`**

```ts
import type { AuditEvent, AuditEventType, VerificationStep } from '../types'
import { newAuditId } from '../api/data'

export function makeAuditEvent(
  type: AuditEventType,
  data: Record<string, unknown> = {},
  step?: VerificationStep,
): AuditEvent {
  return step !== undefined
    ? { id: newAuditId(), timestamp: new Date().toISOString(), type, step, data }
    : { id: newAuditId(), timestamp: new Date().toISOString(), type, data }
}

export function emitAudit(rootEl: HTMLElement, event: AuditEvent): void {
  rootEl.dispatchEvent(new CustomEvent('verifykit:audit', { detail: event, bubbles: true }))
}
```

- [ ] **Step 4: Create `async-state.ts`**

```ts
import type { UseMutationResult } from '@tanstack/react-query'
import type { VerifyKitError } from '../types'

export type AsyncState<T, E = VerifyKitError> =
  | { status: 'idle' }
  | { status: 'loading' }
  | { status: 'success'; data: T }
  | { status: 'error'; error: E }

export function toAsyncState<T>(mutation: UseMutationResult<T, VerifyKitError, unknown>): AsyncState<T> {
  if (mutation.isPending) return { status: 'loading' }
  if (mutation.isSuccess && mutation.data !== undefined) return { status: 'success', data: mutation.data }
  if (mutation.isError && mutation.error !== undefined) return { status: 'error', error: mutation.error }
  return { status: 'idle' }
}
```

- [ ] **Step 5: Typecheck**

Run: `pnpm typecheck`
Expected: 0 errors.

- [ ] **Step 6: Commit**

```bash
git add packages/sdk/src/lib/
git commit -m "feat(sdk): lib modules — api client, query client, audit log, async state"
```

---

### Task 11: SDK hooks

**Files:**
- Create: `packages/sdk/src/hooks/use-verification-session.ts`
- Create: `packages/sdk/src/hooks/use-submit-document.ts`
- Create: `packages/sdk/src/hooks/use-submit-selfie.ts`
- Create: `packages/sdk/src/hooks/use-submit-address.ts`
- Create: `packages/sdk/src/hooks/use-decision.ts`

- [ ] **Step 1: Create `use-verification-session.ts`**

```ts
import { useMutation } from '@tanstack/react-query'
import { request } from '../lib/api-client'
import { VerifyKitError } from '../types'

export interface SessionResponse {
  sessionId: string
  scenario: string
}

export function useVerificationSession() {
  return useMutation<SessionResponse, VerifyKitError, { apiKey: string; workspaceId: string }>({
    mutationFn: ({ apiKey, workspaceId }) =>
      request<SessionResponse>('POST', '/v1/verify/session', { body: { apiKey, workspaceId }, errorCode: 'SESSION_FAILED' }),
  })
}
```

- [ ] **Step 2: Create `use-submit-document.ts`**

```ts
import { useMutation } from '@tanstack/react-query'
import { request } from '../lib/api-client'
import { VerifyKitError, type DocumentResult } from '../types'

export function useSubmitDocument(sessionId: string) {
  return useMutation<DocumentResult, VerifyKitError, { fileName: string }>({
    mutationFn: ({ fileName }) =>
      request<DocumentResult>('POST', '/v1/verify/document', { body: { sessionId, fileName } }),
  })
}
```

- [ ] **Step 3: Create `use-submit-selfie.ts`**

```ts
import { useMutation } from '@tanstack/react-query'
import { request } from '../lib/api-client'
import { VerifyKitError, type SelfieResult } from '../types'

export function useSubmitSelfie(sessionId: string) {
  return useMutation<SelfieResult, VerifyKitError, { imageData: string }>({
    mutationFn: ({ imageData }) =>
      request<SelfieResult>('POST', '/v1/verify/selfie', { body: { sessionId, imageData } }),
  })
}
```

- [ ] **Step 4: Create `use-submit-address.ts`**

```ts
import { useMutation } from '@tanstack/react-query'
import { request } from '../lib/api-client'
import { VerifyKitError, type AddressResult } from '../types'

export interface AddressInput {
  country: string
  line1: string
  city: string
  postalCode: string
}

export function useSubmitAddress(sessionId: string) {
  return useMutation<AddressResult, VerifyKitError, AddressInput>({
    mutationFn: (input) =>
      request<AddressResult>('POST', '/v1/verify/address', { body: { sessionId, ...input } }),
  })
}
```

- [ ] **Step 5: Create `use-decision.ts`**

```ts
import { useEffect, useState } from 'react'
import * as Comlink from 'comlink'
import type { RiskInput, RiskOutput } from '../workers/risk-engine'
import { VerifyKitError } from '../types'

export interface DecisionHookState {
  state:
    | { status: 'idle' }
    | { status: 'loading' }
    | { status: 'success'; data: RiskOutput }
    | { status: 'error'; error: VerifyKitError }
  retry: () => void
}

type WorkerApi = { calculateRisk(input: RiskInput): RiskOutput }

const WORKER_TIMEOUT_MS = 2000

export function useDecision(input: RiskInput | null): DecisionHookState {
  const [state, setState] = useState<DecisionHookState['state']>({ status: 'idle' })
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    if (!input) return
    let cancelled = false
    const worker = new Worker(new URL('../workers/risk-engine.ts', import.meta.url), { type: 'module' })
    const api = Comlink.wrap<WorkerApi>(worker)
    setState({ status: 'loading' })

    const timeout = new Promise<never>((_, reject) =>
      setTimeout(() => reject(new VerifyKitError('WORKER_FAILED', 'Risk worker timed out')), WORKER_TIMEOUT_MS),
    )

    Promise.race([api.calculateRisk(input), timeout])
      .then((output) => {
        if (!cancelled) setState({ status: 'success', data: output })
      })
      .catch((err) => {
        if (cancelled) return
        const error = err instanceof VerifyKitError ? err : new VerifyKitError('WORKER_FAILED', 'Risk worker failed', err)
        setState({ status: 'error', error })
      })
      .finally(() => worker.terminate())

    return () => {
      cancelled = true
      worker.terminate()
    }
  }, [input, attempt])

  return { state, retry: () => setAttempt((a) => a + 1) }
}
```

- [ ] **Step 6: Typecheck**

Run: `pnpm typecheck`
Expected: 0 errors.

- [ ] **Step 7: Commit**

```bash
git add packages/sdk/src/hooks/
git commit -m "feat(sdk): mutation hooks and decision worker hook"
```

---

### Task 12: SDK styles

**Files:**
- Create: `packages/sdk/src/styles/theme.css`
- Create: `packages/sdk/src/styles/components.module.css`

- [ ] **Step 1: Create `theme.css`**

```css
.verifykit-root {
  --vk-color-bg: #ffffff;
  --vk-color-surface: #f7f7f8;
  --vk-color-border: #e5e7eb;
  --vk-color-text: #111827;
  --vk-color-text-muted: #6b7280;
  --vk-color-primary: #2563eb;
  --vk-color-primary-hover: #1d4ed8;
  --vk-color-danger: #dc2626;
  --vk-color-success: #16a34a;
  --vk-color-warning: #d97706;
  --vk-radius: 8px;
  --vk-radius-sm: 4px;
  --vk-font: ui-sans-serif, system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif;
  --vk-shadow: 0 1px 2px rgba(0, 0, 0, 0.06), 0 1px 3px rgba(0, 0, 0, 0.1);

  background: var(--vk-color-bg);
  color: var(--vk-color-text);
  font-family: var(--vk-font);
  font-size: 14px;
  line-height: 1.5;
}

.verifykit-root[data-theme='dark'] {
  --vk-color-bg: #0b0d12;
  --vk-color-surface: #1a1d24;
  --vk-color-border: #2a2f3a;
  --vk-color-text: #f3f4f6;
  --vk-color-text-muted: #9ca3af;
  --vk-color-primary: #60a5fa;
  --vk-color-primary-hover: #3b82f6;
  --vk-color-success: #4ade80;
  --vk-color-warning: #fbbf24;
  --vk-color-danger: #f87171;
  --vk-shadow: 0 1px 2px rgba(0, 0, 0, 0.4), 0 1px 3px rgba(0, 0, 0, 0.6);
}

.verifykit-root *,
.verifykit-root *::before,
.verifykit-root *::after {
  box-sizing: border-box;
}

.verifykit-root :focus-visible {
  outline: 2px solid var(--vk-color-primary);
  outline-offset: 2px;
}
```

- [ ] **Step 2: Create `components.module.css`**

```css
.container {
  display: flex;
  flex-direction: column;
  gap: 24px;
  padding: 24px;
  background: var(--vk-color-surface);
  border: 1px solid var(--vk-color-border);
  border-radius: var(--vk-radius);
  max-width: 560px;
  margin: 0 auto;
}

.heading {
  font-size: 18px;
  font-weight: 600;
  margin: 0 0 8px;
}

.subheading {
  color: var(--vk-color-text-muted);
  margin: 0 0 16px;
}

.button {
  appearance: none;
  border: none;
  background: var(--vk-color-primary);
  color: white;
  padding: 10px 16px;
  border-radius: var(--vk-radius-sm);
  font-weight: 500;
  font-size: 14px;
  cursor: pointer;
  transition: background-color 100ms ease;
}

.button:hover:not(:disabled) {
  background: var(--vk-color-primary-hover);
}

.button:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.buttonSecondary {
  background: transparent;
  border: 1px solid var(--vk-color-border);
  color: var(--vk-color-text);
}

.input {
  width: 100%;
  padding: 10px 12px;
  border: 1px solid var(--vk-color-border);
  border-radius: var(--vk-radius-sm);
  background: var(--vk-color-bg);
  color: var(--vk-color-text);
  font-size: 14px;
  font-family: inherit;
}

.label {
  display: block;
  font-size: 13px;
  font-weight: 500;
  margin-bottom: 6px;
}

.card {
  background: var(--vk-color-bg);
  border: 1px solid var(--vk-color-border);
  border-radius: var(--vk-radius);
  padding: 16px;
}

.badge {
  display: inline-flex;
  align-items: center;
  padding: 4px 10px;
  border-radius: 999px;
  font-size: 12px;
  font-weight: 600;
}

.badgeApproved {
  background: rgba(22, 163, 74, 0.12);
  color: var(--vk-color-success);
}
.badgeManualReview {
  background: rgba(217, 119, 6, 0.12);
  color: var(--vk-color-warning);
}
.badgeRejected {
  background: rgba(220, 38, 38, 0.12);
  color: var(--vk-color-danger);
}

.stepIndicator {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 24px;
}

.stepDot {
  width: 28px;
  height: 28px;
  border-radius: 50%;
  border: 2px solid var(--vk-color-border);
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 12px;
  font-weight: 600;
  color: var(--vk-color-text-muted);
  background: var(--vk-color-bg);
}

.stepDotActive {
  border-color: var(--vk-color-primary);
  color: var(--vk-color-primary);
}

.stepDotComplete {
  border-color: var(--vk-color-success);
  background: var(--vk-color-success);
  color: white;
}

.stepConnector {
  flex: 1;
  height: 2px;
  background: var(--vk-color-border);
}

.stepConnectorComplete {
  background: var(--vk-color-success);
}

.error {
  background: rgba(220, 38, 38, 0.08);
  border: 1px solid rgba(220, 38, 38, 0.3);
  color: var(--vk-color-danger);
  padding: 12px;
  border-radius: var(--vk-radius-sm);
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.spinner {
  width: 18px;
  height: 18px;
  border: 2px solid var(--vk-color-border);
  border-top-color: var(--vk-color-primary);
  border-radius: 50%;
  animation: spin 700ms linear infinite;
  display: inline-block;
}

@keyframes spin {
  to { transform: rotate(360deg); }
}

.preview {
  max-width: 100%;
  border-radius: var(--vk-radius-sm);
  border: 1px solid var(--vk-color-border);
}

.signalList {
  display: flex;
  flex-direction: column;
  gap: 8px;
  margin-top: 16px;
}

.signalRow {
  display: flex;
  justify-content: space-between;
  padding: 8px 12px;
  background: var(--vk-color-surface);
  border-radius: var(--vk-radius-sm);
}

.signalImpact {
  font-variant-numeric: tabular-nums;
  font-weight: 600;
}

.scoreBig {
  font-size: 48px;
  font-weight: 700;
  font-variant-numeric: tabular-nums;
  margin: 0;
}

@media (max-width: 480px) {
  .container { padding: 16px; }
  .scoreBig { font-size: 36px; }
}
```

- [ ] **Step 3: Commit**

```bash
git add packages/sdk/src/styles/
git commit -m "feat(sdk): scoped styles with light/dark theme variables"
```

---

### Task 13: SDK primitives + error boundary + step indicator

**Files:**
- Create: `packages/sdk/src/components/primitives/button.tsx`
- Create: `packages/sdk/src/components/primitives/input.tsx`
- Create: `packages/sdk/src/components/primitives/card.tsx`
- Create: `packages/sdk/src/components/primitives/badge.tsx`
- Create: `packages/sdk/src/components/error-boundary.tsx`
- Create: `packages/sdk/src/components/step-indicator.tsx`

- [ ] **Step 1: Create `button.tsx`**

```tsx
import type { ButtonHTMLAttributes } from 'react'
import styles from '../../styles/components.module.css'

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary'
}

export function Button({ variant = 'primary', className, ...rest }: ButtonProps) {
  const cls = [styles.button, variant === 'secondary' ? styles.buttonSecondary : '', className ?? ''].filter(Boolean).join(' ')
  return <button {...rest} className={cls} />
}
```

- [ ] **Step 2: Create `input.tsx`**

```tsx
import type { InputHTMLAttributes } from 'react'
import styles from '../../styles/components.module.css'

interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label: string
}

export function Input({ label, id, className, ...rest }: InputProps) {
  const inputId = id ?? `vk-input-${label.toLowerCase().replace(/\s+/g, '-')}`
  return (
    <div>
      <label htmlFor={inputId} className={styles.label}>{label}</label>
      <input {...rest} id={inputId} className={[styles.input, className ?? ''].filter(Boolean).join(' ')} />
    </div>
  )
}
```

- [ ] **Step 3: Create `card.tsx`**

```tsx
import type { ReactNode } from 'react'
import styles from '../../styles/components.module.css'

export function Card({ children }: { children: ReactNode }) {
  return <div className={styles.card}>{children}</div>
}
```

- [ ] **Step 4: Create `badge.tsx`**

```tsx
import styles from '../../styles/components.module.css'
import type { VerificationOutcome } from '../../types'

export function OutcomeBadge({ outcome }: { outcome: VerificationOutcome }) {
  const cls =
    outcome === 'approved' ? styles.badgeApproved :
    outcome === 'manual_review' ? styles.badgeManualReview : styles.badgeRejected
  const label =
    outcome === 'approved' ? 'Approved' :
    outcome === 'manual_review' ? 'Manual review' : 'Rejected'
  return <span data-testid="vk-outcome-badge" className={[styles.badge, cls].join(' ')} role="status">{label}</span>
}
```

- [ ] **Step 5: Create `error-boundary.tsx`**

```tsx
import { Component, type ErrorInfo, type ReactNode } from 'react'
import { VerifyKitError } from '../types'
import { Button } from './primitives/button'
import styles from '../styles/components.module.css'

interface Props {
  children: ReactNode
  fallbackLabel?: string
  onError?: ((error: VerifyKitError) => void) | undefined
}

interface State {
  hasError: boolean
  error: VerifyKitError | null
}

export class ErrorBoundary extends Component<Props, State> {
  override state: State = { hasError: false, error: null }

  static getDerivedStateFromError(error: unknown): State {
    const wrapped = error instanceof VerifyKitError ? error : new VerifyKitError('UNKNOWN', 'Unexpected error', error)
    return { hasError: true, error: wrapped }
  }

  override componentDidCatch(error: unknown, info: ErrorInfo): void {
    const wrapped = error instanceof VerifyKitError ? error : new VerifyKitError('UNKNOWN', 'Unexpected error', error)
    this.props.onError?.(wrapped)
    if (typeof console !== 'undefined') console.error('VerifyKit error boundary:', wrapped, info)
  }

  reset = () => this.setState({ hasError: false, error: null })

  override render() {
    if (this.state.hasError) {
      return (
        <div className={styles.error} role="alert">
          <strong>{this.props.fallbackLabel ?? 'Something went wrong'}</strong>
          <span>{this.state.error?.message ?? 'An unknown error occurred'}</span>
          <Button onClick={this.reset}>Try again</Button>
        </div>
      )
    }
    return this.props.children
  }
}
```

- [ ] **Step 6: Create `step-indicator.tsx`**

```tsx
import styles from '../styles/components.module.css'
import type { VerificationStep } from '../types'

const STEP_LABELS: Record<VerificationStep, string> = {
  document: 'Document',
  selfie: 'Selfie',
  address: 'Address',
  decision: 'Decision',
}

export function StepIndicator({ steps, current }: { steps: VerificationStep[]; current: VerificationStep | 'complete' }) {
  const currentIndex = current === 'complete' ? steps.length : steps.indexOf(current)
  return (
    <nav aria-label="Verification progress" className={styles.stepIndicator}>
      {steps.map((step, idx) => {
        const status = idx < currentIndex ? 'complete' : idx === currentIndex ? 'active' : 'pending'
        const dotCls =
          status === 'complete' ? `${styles.stepDot} ${styles.stepDotComplete}` :
          status === 'active' ? `${styles.stepDot} ${styles.stepDotActive}` :
          styles.stepDot
        return (
          <span key={step} style={{ display: 'flex', alignItems: 'center', gap: 8, flex: idx === steps.length - 1 ? 0 : 1 }}>
            <span className={dotCls} aria-current={status === 'active' ? 'step' : undefined} aria-label={`${STEP_LABELS[step]} ${status}`}>
              {status === 'complete' ? '✓' : idx + 1}
            </span>
            {idx < steps.length - 1 && (
              <span className={`${styles.stepConnector} ${status === 'complete' ? styles.stepConnectorComplete : ''}`} aria-hidden="true" />
            )}
          </span>
        )
      })}
    </nav>
  )
}
```

- [ ] **Step 7: Typecheck**

Run: `pnpm typecheck`
Expected: 0 errors.

- [ ] **Step 8: Commit**

```bash
git add packages/sdk/src/components/primitives/ packages/sdk/src/components/error-boundary.tsx packages/sdk/src/components/step-indicator.tsx
git commit -m "feat(sdk): primitives, error boundary, step indicator"
```

---

### Task 14: SDK step components

**Files:**
- Create: `packages/sdk/src/components/document-step.tsx`
- Create: `packages/sdk/src/components/selfie-step.tsx`
- Create: `packages/sdk/src/components/address-step.tsx`
- Create: `packages/sdk/src/components/decision-step.tsx`

- [ ] **Step 1: Create `document-step.tsx`**

```tsx
import { useState, type ChangeEvent } from 'react'
import { useSubmitDocument } from '../hooks/use-submit-document'
import { Button } from './primitives/button'
import { Card } from './primitives/card'
import styles from '../styles/components.module.css'
import type { DocumentResult } from '../types'

interface Props {
  sessionId: string
  onAdvance: (document: DocumentResult) => void
  onAudit: (type: 'document.uploaded' | 'document.verified' | 'document.retry', data: Record<string, unknown>) => void
}

export function DocumentStep({ sessionId, onAdvance, onAudit }: Props) {
  const [file, setFile] = useState<File | null>(null)
  const [previewUrl, setPreviewUrl] = useState<string | null>(null)
  const mutation = useSubmitDocument(sessionId)

  const onFile = (e: ChangeEvent<HTMLInputElement>) => {
    const next = e.target.files?.[0] ?? null
    setFile(next)
    if (previewUrl) URL.revokeObjectURL(previewUrl)
    setPreviewUrl(next ? URL.createObjectURL(next) : null)
  }

  const submit = () => {
    if (!file) return
    onAudit('document.uploaded', { fileName: file.name })
    mutation.mutate(
      { fileName: file.name },
      {
        onSuccess: (doc) => {
          onAudit('document.verified', { documentType: doc.documentType, documentNumber: doc.documentNumber })
          onAdvance(doc)
        },
      },
    )
  }

  const retry = () => {
    onAudit('document.retry', { fileName: file?.name ?? null })
    mutation.reset()
    submit()
  }

  return (
    <Card>
      <h2 className={styles.heading}>Upload your ID</h2>
      <p className={styles.subheading}>Take a clear photo of the front of your driver's licence, passport, or national ID.</p>
      <label className={styles.label} htmlFor="vk-doc-file">ID document</label>
      <input id="vk-doc-file" type="file" accept="image/*" onChange={onFile} aria-label="Upload ID document" />
      {previewUrl && (
        <div style={{ marginTop: 12 }}>
          <img src={previewUrl} alt="Document preview" className={styles.preview} style={{ maxHeight: 220 }} />
        </div>
      )}
      {mutation.isError && (
        <div className={styles.error} role="alert">
          <strong>Upload failed</strong>
          <span>{mutation.error.message}</span>
          <Button onClick={retry}>Retry</Button>
        </div>
      )}
      <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 16 }}>
        <Button onClick={submit} disabled={!file || mutation.isPending}>
          {mutation.isPending ? <><span className={styles.spinner} aria-hidden="true" />&nbsp;Verifying…</> : 'Continue'}
        </Button>
      </div>
    </Card>
  )
}
```

- [ ] **Step 2: Create `selfie-step.tsx`**

```tsx
import { useState } from 'react'
import { useSubmitSelfie } from '../hooks/use-submit-selfie'
import { Button } from './primitives/button'
import { Card } from './primitives/card'
import styles from '../styles/components.module.css'
import type { SelfieResult } from '../types'

const FAKE_SELFIE = 'data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSIxNjAiIGhlaWdodD0iMTYwIj48Y2lyY2xlIGN4PSI4MCIgY3k9IjYwIiByPSIyOCIgZmlsbD0iIzllOWVhMyIvPjxyZWN0IHg9IjMyIiB5PSI5MCIgd2lkdGg9Ijk2IiBoZWlnaHQ9Ijc4IiByeD0iMzkiIGZpbGw9IiM5ZTllYTMiLz48L3N2Zz4='

interface Props {
  sessionId: string
  onAdvance: (selfie: SelfieResult) => void
  onAudit: (type: 'selfie.captured' | 'selfie.retry', data: Record<string, unknown>) => void
}

export function SelfieStep({ sessionId, onAdvance, onAudit }: Props) {
  const [captured, setCaptured] = useState(false)
  const mutation = useSubmitSelfie(sessionId)

  const capture = () => {
    setCaptured(true)
    onAudit('selfie.captured', { method: 'mock' })
    mutation.mutate(
      { imageData: FAKE_SELFIE },
      { onSuccess: (selfie) => onAdvance(selfie) },
    )
  }

  const retry = () => {
    onAudit('selfie.retry', {})
    mutation.reset()
    capture()
  }

  return (
    <Card>
      <h2 className={styles.heading}>Take a selfie</h2>
      <p className={styles.subheading}>This demo uses a simulated camera. In a real deployment, this step requests webcam access.</p>
      <div style={{ background: 'var(--vk-color-surface)', padding: 24, borderRadius: 'var(--vk-radius-sm)', display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: 200 }}>
        {captured ? <img src={FAKE_SELFIE} alt="Simulated selfie" width={160} height={160} className={styles.preview} /> : <span aria-hidden="true">📷</span>}
      </div>
      {mutation.isError && (
        <div className={styles.error} role="alert">
          <strong>Capture failed</strong>
          <span>{mutation.error.message}</span>
          <Button onClick={retry}>Retry</Button>
        </div>
      )}
      <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 16 }}>
        <Button onClick={capture} disabled={mutation.isPending}>
          {mutation.isPending ? <><span className={styles.spinner} aria-hidden="true" />&nbsp;Verifying…</> : 'Capture'}
        </Button>
      </div>
    </Card>
  )
}
```

- [ ] **Step 3: Create `address-step.tsx`**

```tsx
import { useState, type FormEvent } from 'react'
import { useSubmitAddress } from '../hooks/use-submit-address'
import { Button } from './primitives/button'
import { Card } from './primitives/card'
import { Input } from './primitives/input'
import styles from '../styles/components.module.css'
import type { AddressResult } from '../types'

interface Props {
  sessionId: string
  onAdvance: (address: AddressResult) => void
  onAudit: (type: 'address.submitted' | 'address.retry', data: Record<string, unknown>) => void
}

export function AddressStep({ sessionId, onAdvance, onAudit }: Props) {
  const [country, setCountry] = useState('ID')
  const [line1, setLine1] = useState('Jl. Sudirman No. 28')
  const [city, setCity] = useState('Jakarta')
  const [postalCode, setPostalCode] = useState('12190')
  const mutation = useSubmitAddress(sessionId)

  const submit = (e: FormEvent) => {
    e.preventDefault()
    onAudit('address.submitted', { country, city })
    mutation.mutate({ country, line1, city, postalCode }, { onSuccess: (a) => onAdvance(a) })
  }

  const retry = () => {
    onAudit('address.retry', {})
    mutation.reset()
    mutation.mutate({ country, line1, city, postalCode }, { onSuccess: (a) => onAdvance(a) })
  }

  return (
    <Card>
      <h2 className={styles.heading}>Confirm your address</h2>
      <p className={styles.subheading}>We cross-check this against your ID record.</p>
      <form onSubmit={submit} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <Input label="Country" value={country} onChange={(e) => setCountry(e.target.value)} required maxLength={2} />
        <Input label="Address line 1" value={line1} onChange={(e) => setLine1(e.target.value)} required />
        <Input label="City" value={city} onChange={(e) => setCity(e.target.value)} required />
        <Input label="Postal code" value={postalCode} onChange={(e) => setPostalCode(e.target.value)} required />
        {mutation.isError && (
          <div className={styles.error} role="alert">
            <strong>Lookup failed</strong>
            <span>{mutation.error.message}</span>
            <Button type="button" onClick={retry}>Retry</Button>
          </div>
        )}
        <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 8 }}>
          <Button type="submit" disabled={mutation.isPending}>
            {mutation.isPending ? <><span className={styles.spinner} aria-hidden="true" />&nbsp;Checking…</> : 'Submit'}
          </Button>
        </div>
      </form>
    </Card>
  )
}
```

- [ ] **Step 4: Create `decision-step.tsx`**

```tsx
import { useEffect, useMemo } from 'react'
import { useDecision } from '../hooks/use-decision'
import { Button } from './primitives/button'
import { Card } from './primitives/card'
import { OutcomeBadge } from './primitives/badge'
import styles from '../styles/components.module.css'
import type { DocumentResult, SelfieResult, AddressResult, VerificationResult } from '../types'

interface Props {
  sessionId: string
  document: DocumentResult
  selfie: SelfieResult
  address: AddressResult
  onComplete: (result: VerificationResult) => void
  onAudit: (type: 'risk.calculated' | 'decision.rendered', data: Record<string, unknown>) => void
}

export function DecisionStep({ sessionId, document, selfie, address, onComplete, onAudit }: Props) {
  const input = useMemo(() => ({ document, selfie, address }), [document, selfie, address])
  const { state, retry } = useDecision(input)

  useEffect(() => {
    if (state.status === 'success') {
      onAudit('risk.calculated', { score: state.data.score, outcome: state.data.outcome })
      const result: VerificationResult = {
        sessionId,
        outcome: state.data.outcome,
        score: state.data.score,
        signals: state.data.signals,
        completedAt: new Date().toISOString(),
      }
      onAudit('decision.rendered', { outcome: result.outcome })
      onComplete(result)
    }
  }, [state, onAudit, onComplete, sessionId])

  if (state.status === 'idle' || state.status === 'loading') {
    return (
      <Card>
        <h2 className={styles.heading}>Calculating risk score…</h2>
        <p className={styles.subheading}><span className={styles.spinner} aria-hidden="true" />&nbsp;Running rules engine</p>
      </Card>
    )
  }

  if (state.status === 'error') {
    return (
      <Card>
        <div className={styles.error} role="alert">
          <strong>Risk calculation failed</strong>
          <span>{state.error.message}</span>
          <Button onClick={retry}>Retry</Button>
        </div>
      </Card>
    )
  }

  return (
    <Card>
      <h2 className={styles.heading}>Verification result</h2>
      <p className={styles.scoreBig}>{state.data.score}</p>
      <OutcomeBadge outcome={state.data.outcome} />
      <div className={styles.signalList}>
        {state.data.signals.map((sig) => (
          <div key={`${sig.type}-${String(sig.value)}`} className={styles.signalRow}>
            <span>{sig.reason}</span>
            <span className={styles.signalImpact}>{sig.scoreImpact >= 0 ? '+' : ''}{sig.scoreImpact}</span>
          </div>
        ))}
      </div>
    </Card>
  )
}
```

- [ ] **Step 5: Typecheck**

Run: `pnpm typecheck`
Expected: 0 errors.

- [ ] **Step 6: Commit**

```bash
git add packages/sdk/src/components/document-step.tsx packages/sdk/src/components/selfie-step.tsx packages/sdk/src/components/address-step.tsx packages/sdk/src/components/decision-step.tsx
git commit -m "feat(sdk): document, selfie, address, decision step components"
```

---

### Task 15: SDK root component + public exports

**Files:**
- Create: `packages/sdk/src/VerifyKit.tsx`
- Create: `packages/sdk/src/index.ts`

- [ ] **Step 1: Create `VerifyKit.tsx`**

```tsx
import { useEffect, useReducer, useRef, useState } from 'react'
import { QueryClientProvider } from '@tanstack/react-query'
import { createQueryClient } from './lib/query-client'
import { emitAudit, makeAuditEvent } from './lib/audit-log'
import { ErrorBoundary } from './components/error-boundary'
import { StepIndicator } from './components/step-indicator'
import { DocumentStep } from './components/document-step'
import { SelfieStep } from './components/selfie-step'
import { AddressStep } from './components/address-step'
import { DecisionStep } from './components/decision-step'
import { useVerificationSession } from './hooks/use-verification-session'
import type {
  VerifyKitProps,
  VerificationStep,
  VerificationResult,
  DocumentResult,
  SelfieResult,
  AddressResult,
  AuditEventType,
} from './types'
import './styles/theme.css'

const DEFAULT_STEPS: VerificationStep[] = ['document', 'selfie', 'address', 'decision']

type FlowState =
  | { step: 'document'; sessionId: string }
  | { step: 'selfie'; sessionId: string; document: DocumentResult }
  | { step: 'address'; sessionId: string; document: DocumentResult; selfie: SelfieResult }
  | { step: 'decision'; sessionId: string; document: DocumentResult; selfie: SelfieResult; address: AddressResult }
  | { step: 'complete'; sessionId: string; result: VerificationResult }

type FlowAction =
  | { type: 'SESSION'; sessionId: string }
  | { type: 'DOCUMENT'; document: DocumentResult }
  | { type: 'SELFIE'; selfie: SelfieResult }
  | { type: 'ADDRESS'; address: AddressResult }
  | { type: 'COMPLETE'; result: VerificationResult }

function reducer(state: FlowState | null, action: FlowAction): FlowState | null {
  switch (action.type) {
    case 'SESSION':
      return { step: 'document', sessionId: action.sessionId }
    case 'DOCUMENT':
      if (state?.step === 'document') return { step: 'selfie', sessionId: state.sessionId, document: action.document }
      return state
    case 'SELFIE':
      if (state?.step === 'selfie') return { step: 'address', sessionId: state.sessionId, document: state.document, selfie: action.selfie }
      return state
    case 'ADDRESS':
      if (state?.step === 'address') return { step: 'decision', sessionId: state.sessionId, document: state.document, selfie: state.selfie, address: action.address }
      return state
    case 'COMPLETE':
      if (state?.step === 'decision') return { step: 'complete', sessionId: state.sessionId, result: action.result }
      return state
    default:
      return state
  }
}

function InnerFlow(props: VerifyKitProps & { rootRef: React.RefObject<HTMLDivElement | null> }) {
  const { apiKey, workspaceId, onComplete, onStepChange, rootRef } = props
  const [state, dispatch] = useReducer(reducer, null)
  const session = useVerificationSession()
  const sessionStartedRef = useRef(false)

  useEffect(() => {
    if (sessionStartedRef.current) return
    sessionStartedRef.current = true
    session.mutate(
      { apiKey, workspaceId },
      {
        onSuccess: (data) => {
          dispatch({ type: 'SESSION', sessionId: data.sessionId })
          if (rootRef.current) emitAudit(rootRef.current, makeAuditEvent('session.created', { sessionId: data.sessionId, scenario: data.scenario }))
        },
      },
    )
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    if (!state) return
    if (state.step !== 'complete') onStepChange?.(state.step)
  }, [state, onStepChange])

  const audit = (type: AuditEventType, data: Record<string, unknown>, step?: VerificationStep) => {
    if (rootRef.current) {
      emitAudit(rootRef.current, step !== undefined ? makeAuditEvent(type, data, step) : makeAuditEvent(type, data))
    }
  }

  if (session.isPending || !state) {
    return <div role="status" aria-live="polite">Initializing verification…</div>
  }

  if (session.isError) {
    return <div role="alert">Could not start verification: {session.error.message}</div>
  }

  if (state.step === 'document') {
    return <DocumentStep sessionId={state.sessionId} onAudit={(t, d) => audit(t, d, 'document')} onAdvance={(doc) => dispatch({ type: 'DOCUMENT', document: doc })} />
  }
  if (state.step === 'selfie') {
    return <SelfieStep sessionId={state.sessionId} onAudit={(t, d) => audit(t, d, 'selfie')} onAdvance={(sel) => dispatch({ type: 'SELFIE', selfie: sel })} />
  }
  if (state.step === 'address') {
    return <AddressStep sessionId={state.sessionId} onAudit={(t, d) => audit(t, d, 'address')} onAdvance={(addr) => dispatch({ type: 'ADDRESS', address: addr })} />
  }
  if (state.step === 'decision') {
    return (
      <DecisionStep
        sessionId={state.sessionId}
        document={state.document}
        selfie={state.selfie}
        address={state.address}
        onAudit={(t, d) => audit(t, d, 'decision')}
        onComplete={(result) => {
          dispatch({ type: 'COMPLETE', result })
          onComplete?.(result)
        }}
      />
    )
  }
  // state.step === 'complete' — DecisionStep keeps rendering its final view; nothing else to do.
  return null
}

export function VerifyKit(props: VerifyKitProps) {
  const queryClient = useState(() => createQueryClient())[0]
  const rootRef = useRef<HTMLDivElement | null>(null)
  const steps = props.config?.steps ?? DEFAULT_STEPS
  const theme = props.config?.theme ?? 'light'

  // Compute current step for indicator
  // (We re-read from internal state by lifting the indicator below into a sibling subscription pattern would be over-engineered;
  //  instead the indicator uses the same reducer via React context. For simplicity, we re-render the indicator inside InnerFlow.)

  return (
    <div ref={rootRef} className="verifykit-root" data-theme={theme}>
      <ErrorBoundary onError={props.onError} fallbackLabel="Verification unavailable">
        <QueryClientProvider client={queryClient}>
          <div style={{ maxWidth: 560, margin: '0 auto', padding: 24 }}>
            <StepIndicatorWrapper steps={steps} />
            <ErrorBoundary onError={props.onError} fallbackLabel="Step failed">
              <InnerFlow {...props} rootRef={rootRef} />
            </ErrorBoundary>
          </div>
        </QueryClientProvider>
      </ErrorBoundary>
    </div>
  )
}

function StepIndicatorWrapper({ steps }: { steps: VerificationStep[] }) {
  // Lightweight: subscribe to verifykit:audit events to know which step we're on.
  const [current, setCurrent] = useState<VerificationStep | 'complete'>(steps[0] ?? 'document')
  useEffect(() => {
    const handler = (e: Event) => {
      const detail = (e as CustomEvent<{ step?: VerificationStep; type: string }>).detail
      if (detail.step) setCurrent(detail.step)
      if (detail.type === 'decision.rendered') setCurrent('complete')
    }
    document.addEventListener('verifykit:audit', handler)
    return () => document.removeEventListener('verifykit:audit', handler)
  }, [])
  return <StepIndicator steps={steps} current={current} />
}
```

- [ ] **Step 2: Create `index.ts`**

```ts
export { VerifyKit } from './VerifyKit'
export type * from './types'
```

- [ ] **Step 3: Typecheck**

Run: `pnpm typecheck`
Expected: 0 errors.

- [ ] **Step 4: Commit**

```bash
git add packages/sdk/src/VerifyKit.tsx packages/sdk/src/index.ts
git commit -m "feat(sdk): root component, reducer-driven step flow, public exports"
```

---

### Task 16: SDK vite config + build verification

**Files:**
- Create: `packages/sdk/vite.config.ts`

- [ ] **Step 1: Create `vite.config.ts`**

```ts
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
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
        './types': './src/types/index.ts',
        './mocks': './src/api/browser.ts',
      },
      shared: {
        react: { singleton: true, requiredVersion: '^19.0.0' },
        'react-dom': { singleton: true, requiredVersion: '^19.0.0' },
        '@tanstack/react-query': { singleton: true },
      },
    }),
  ],
  build: {
    target: 'esnext',
    cssCodeSplit: false,
    modulePreload: false,
    minify: false,
  },
  server: { port: 5174, strictPort: true, cors: true },
  preview: { port: 5174 },
}))
```

- [ ] **Step 2: Build the SDK**

Run: `pnpm --filter @verifykit/sdk build`
Expected: build succeeds; `packages/sdk/dist/assets/remoteEntry.js` exists.

Run: `ls packages/sdk/dist/assets/ | grep remoteEntry`
Expected: `remoteEntry.js` listed.

If build fails with `@module-federation/vite` peer issues, verify the installed plugin version supports Vite ^5.4. Re-pin if needed via `pnpm add -DW @module-federation/vite@latest` and rerun.

- [ ] **Step 3: Commit**

```bash
git add packages/sdk/vite.config.ts
git commit -m "build(sdk): vite + module federation remote config"
```

---

## Checkpoint 4 — Host shell

### Task 17: Host config + Tailwind setup

**Files:**
- Create: `packages/host/tailwind.config.ts`
- Create: `packages/host/postcss.config.js`
- Create: `packages/host/src/styles/globals.css`
- Create: `packages/host/src/lib/cn.ts`

- [ ] **Step 1: Create `tailwind.config.ts`**

```ts
import type { Config } from 'tailwindcss'

export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  darkMode: ['class', '[data-theme="dark"]'],
  theme: {
    extend: {
      colors: {
        border: 'hsl(var(--border))',
        background: 'hsl(var(--background))',
        foreground: 'hsl(var(--foreground))',
        primary: { DEFAULT: 'hsl(var(--primary))', foreground: 'hsl(var(--primary-foreground))' },
        muted: { DEFAULT: 'hsl(var(--muted))', foreground: 'hsl(var(--muted-foreground))' },
      },
      fontFamily: { sans: ['ui-sans-serif', 'system-ui', '-apple-system', 'Segoe UI', 'Roboto'] },
    },
  },
  plugins: [],
} satisfies Config
```

- [ ] **Step 2: Create `postcss.config.js`**

```js
export default {
  plugins: { tailwindcss: {}, autoprefixer: {} },
}
```

- [ ] **Step 3: Create `src/styles/globals.css`**

```css
@tailwind base;
@tailwind components;
@tailwind utilities;

@layer base {
  :root {
    --background: 0 0% 100%;
    --foreground: 224 71% 4%;
    --border: 220 13% 91%;
    --primary: 221 83% 53%;
    --primary-foreground: 0 0% 100%;
    --muted: 220 14% 96%;
    --muted-foreground: 220 9% 46%;
  }
  [data-theme='dark'] {
    --background: 224 71% 4%;
    --foreground: 210 20% 98%;
    --border: 215 28% 17%;
    --primary: 217 91% 60%;
    --primary-foreground: 0 0% 100%;
    --muted: 215 28% 17%;
    --muted-foreground: 217 11% 65%;
  }
  body {
    @apply bg-background text-foreground antialiased;
    margin: 0;
    font-family: theme('fontFamily.sans');
  }
}
```

- [ ] **Step 4: Create `src/lib/cn.ts`**

```ts
import clsx, { type ClassValue } from 'clsx'
import { twMerge } from 'tailwind-merge'

export function cn(...inputs: ClassValue[]): string {
  return twMerge(clsx(inputs))
}
```

- [ ] **Step 5: Commit**

```bash
git add packages/host/tailwind.config.ts packages/host/postcss.config.js packages/host/src/styles/globals.css packages/host/src/lib/cn.ts
git commit -m "feat(host): tailwind + shadcn-style theme tokens"
```

---

### Task 18: Host MSW worker file

**Files:**
- Create: `packages/host/public/mockServiceWorker.js`

- [ ] **Step 1: Generate the MSW worker file**

Run: `cd packages/host && pnpm dlx msw init public --save && cd ../..`
Expected: a `public/mockServiceWorker.js` file is generated; the host's `package.json` gets an `msw.workerDirectory` field added by the init command.

If `pnpm dlx` is unavailable, run `pnpm exec msw init packages/host/public --save` from repo root.

- [ ] **Step 2: Verify the file**

Run: `head -5 packages/host/public/mockServiceWorker.js`
Expected: shows the MSW worker header comment with the package version.

- [ ] **Step 3: Commit**

```bash
git add packages/host/public/mockServiceWorker.js packages/host/package.json
git commit -m "chore(host): generate MSW service worker file"
```

---

### Task 19: Host bootstrap + nav + theme toggle + code-block

**Files:**
- Create: `packages/host/src/main.tsx`
- Create: `packages/host/src/components/nav.tsx`
- Create: `packages/host/src/components/theme-toggle.tsx`
- Create: `packages/host/src/components/code-block.tsx`
- Create: `packages/host/src/App.tsx`
- Create: `packages/host/src/sdk-loader.ts`

- [ ] **Step 1: Create `src/sdk-loader.ts`**

```ts
import { lazy } from 'react'
import type { ComponentType } from 'react'
import type { VerifyKitProps } from 'verifykit_sdk/types'

interface SdkMocks {
  setupVerifyKitMocks(): Promise<void>
}

interface SdkRoot {
  VerifyKit: ComponentType<VerifyKitProps>
}

export const VerifyKit = lazy(async () => {
  const mod = (await import('verifykit_sdk/VerifyKit')) as SdkRoot
  return { default: mod.VerifyKit }
})

export async function loadAndStartMocks(): Promise<void> {
  const mocks = (await import('verifykit_sdk/mocks')) as SdkMocks
  await mocks.setupVerifyKitMocks()
}
```

> The string literal `'verifykit_sdk/VerifyKit'` matches the `name` set in the SDK's federation config (Task 16) plus the `./VerifyKit` exposed entry. The `verifykit_sdk` module path is resolved at runtime by `@module-federation/vite`.

- [ ] **Step 2: Create `src/main.tsx`**

```tsx
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { loadAndStartMocks } from './sdk-loader'
import { App } from './App'
import './styles/globals.css'

async function bootstrap() {
  await loadAndStartMocks()
  const container = document.getElementById('root')
  if (!container) throw new Error('No #root element')
  createRoot(container).render(
    <StrictMode>
      <App />
    </StrictMode>,
  )
}

bootstrap().catch((err) => {
  console.error('Failed to bootstrap host:', err)
})
```

- [ ] **Step 3: Create `src/App.tsx`**

```tsx
import { HashRouter, Routes, Route, Navigate } from 'react-router-dom'
import { Nav } from './components/nav'
import { HomePage } from './pages/home'
import { VerifyPage } from './pages/verify'
import { DocsPage } from './pages/docs'

export function App() {
  return (
    <HashRouter>
      <div className="min-h-screen flex flex-col">
        <Nav />
        <main className="flex-1">
          <Routes>
            <Route path="/" element={<HomePage />} />
            <Route path="/verify" element={<VerifyPage />} />
            <Route path="/docs" element={<DocsPage />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </main>
      </div>
    </HashRouter>
  )
}
```

- [ ] **Step 4: Create `src/components/theme-toggle.tsx`**

```tsx
import { useEffect, useState } from 'react'
import { cn } from '../lib/cn'

export function ThemeToggle() {
  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    if (typeof document === 'undefined') return 'light'
    return (document.documentElement.dataset.theme as 'light' | 'dark') ?? 'light'
  })

  useEffect(() => {
    document.documentElement.dataset.theme = theme
  }, [theme])

  return (
    <button
      type="button"
      aria-label={`Switch to ${theme === 'light' ? 'dark' : 'light'} theme`}
      onClick={() => setTheme((t) => (t === 'light' ? 'dark' : 'light'))}
      className={cn('rounded-md border border-border px-3 py-1.5 text-sm hover:bg-muted')}
    >
      {theme === 'light' ? '🌙 Dark' : '☀️ Light'}
    </button>
  )
}
```

- [ ] **Step 5: Create `src/components/nav.tsx`**

```tsx
import { Link, NavLink } from 'react-router-dom'
import { ThemeToggle } from './theme-toggle'
import { cn } from '../lib/cn'

export function Nav() {
  const linkClass = ({ isActive }: { isActive: boolean }) =>
    cn('px-3 py-1.5 rounded-md text-sm', isActive ? 'bg-muted text-foreground' : 'text-muted-foreground hover:text-foreground')
  return (
    <header className="border-b border-border">
      <div className="max-w-5xl mx-auto px-4 h-14 flex items-center justify-between">
        <Link to="/" className="font-semibold tracking-tight">VerifyKit</Link>
        <nav className="flex items-center gap-2">
          <NavLink to="/" end className={linkClass}>Home</NavLink>
          <NavLink to="/verify" className={linkClass}>Try the demo</NavLink>
          <NavLink to="/docs" className={linkClass}>Docs</NavLink>
          <ThemeToggle />
        </nav>
      </div>
    </header>
  )
}
```

- [ ] **Step 6: Create `src/components/code-block.tsx`**

```tsx
export function CodeBlock({ children }: { children: string }) {
  return (
    <pre className="bg-muted rounded-md p-4 text-xs overflow-x-auto border border-border">
      <code>{children}</code>
    </pre>
  )
}
```

- [ ] **Step 7: Typecheck**

Run: `pnpm typecheck`
Expected: typecheck may fail because `verifykit_sdk/types` and `verifykit_sdk/VerifyKit` are not resolvable at compile time — `@module-federation/vite` resolves them at runtime. We add a TS shim in Task 22.

For now, this error is expected. Move on; we'll fix it.

- [ ] **Step 8: Commit**

```bash
git add packages/host/src/main.tsx packages/host/src/App.tsx packages/host/src/sdk-loader.ts packages/host/src/components/nav.tsx packages/host/src/components/theme-toggle.tsx packages/host/src/components/code-block.tsx
git commit -m "feat(host): bootstrap, router, nav, theme toggle"
```

---

### Task 20: Host pages

**Files:**
- Create: `packages/host/src/pages/home.tsx`
- Create: `packages/host/src/pages/verify.tsx`
- Create: `packages/host/src/pages/docs.tsx`
- Create: `packages/host/src/components/audit-log-panel.tsx`

- [ ] **Step 1: Create `src/pages/home.tsx`**

```tsx
import { Link } from 'react-router-dom'

const features = [
  { title: 'Module Federation', body: 'The SDK is delivered as a federated remote, loaded at runtime by the host shell via @module-federation/vite. No bundle coupling.' },
  { title: 'Risk Scoring', body: 'A pure rules engine runs in a Web Worker (Comlink). Deterministic, fully unit-tested, never blocks the main thread.' },
  { title: 'Playwright E2E', body: 'Six end-to-end specs cover the happy path, recovery, accessibility, and audit log ordering with seeded MSW scenarios.' },
]

export function HomePage() {
  return (
    <div className="max-w-5xl mx-auto px-4 py-16">
      <section className="text-center mb-16">
        <h1 className="text-4xl font-bold tracking-tight mb-4">VerifyKit</h1>
        <p className="text-lg text-muted-foreground max-w-2xl mx-auto mb-8">
          A demo identity verification SDK built as a federated micro-frontend. Embed it in any host shell, get a full KYC flow with audit log, risk scoring, and async UX patterns.
        </p>
        <Link to="/verify" className="inline-block bg-primary text-primary-foreground rounded-md px-6 py-3 text-sm font-medium hover:opacity-90">
          Try the demo
        </Link>
      </section>
      <section className="grid gap-6 md:grid-cols-3">
        {features.map((f) => (
          <div key={f.title} className="rounded-lg border border-border p-6">
            <h3 className="font-semibold mb-2">{f.title}</h3>
            <p className="text-sm text-muted-foreground">{f.body}</p>
          </div>
        ))}
      </section>
      <section className="text-center mt-16 text-sm text-muted-foreground">
        <a href="https://github.com/kevinciang1006/verifykit" className="underline">View on GitHub</a>
      </section>
    </div>
  )
}
```

- [ ] **Step 2: Create `src/components/audit-log-panel.tsx`**

```tsx
import { useEffect, useState } from 'react'
import type { AuditEvent } from 'verifykit_sdk/types'

export function AuditLogPanel() {
  const [events, setEvents] = useState<AuditEvent[]>([])

  useEffect(() => {
    const handler = (e: Event) => {
      const detail = (e as CustomEvent<AuditEvent>).detail
      setEvents((prev) => [...prev, detail])
    }
    document.addEventListener('verifykit:audit', handler)
    return () => document.removeEventListener('verifykit:audit', handler)
  }, [])

  return (
    <aside className="rounded-lg border border-border p-4 max-h-[600px] overflow-y-auto" aria-label="Audit log">
      <h2 className="font-semibold mb-3">Audit log</h2>
      {events.length === 0 ? (
        <p className="text-sm text-muted-foreground">Events will appear here as the user progresses.</p>
      ) : (
        <ol data-testid="audit-log-list" className="space-y-2 text-xs font-mono">
          {events.map((evt) => (
            <li key={evt.id} data-testid="audit-log-row" className="border-l-2 border-primary pl-2">
              <div className="text-muted-foreground">{new Date(evt.timestamp).toLocaleTimeString()}</div>
              <div className="font-semibold">{evt.type}</div>
              {Object.keys(evt.data).length > 0 && (
                <div className="text-muted-foreground">{JSON.stringify(evt.data)}</div>
              )}
            </li>
          ))}
        </ol>
      )}
    </aside>
  )
}
```

- [ ] **Step 3: Create `src/pages/verify.tsx`**

```tsx
import { Suspense } from 'react'
import { VerifyKit } from '../sdk-loader'
import { AuditLogPanel } from '../components/audit-log-panel'

export function VerifyPage() {
  return (
    <div className="max-w-6xl mx-auto px-4 py-8">
      <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
        <div>
          <Suspense fallback={<div className="text-sm text-muted-foreground p-8">Loading verification SDK…</div>}>
            <VerifyKit
              apiKey="demo-key"
              workspaceId="ws_demo"
              config={{ steps: ['document', 'selfie', 'address', 'decision'], theme: 'light', locale: 'en' }}
              onComplete={(r) => console.log('VerifyKit complete:', r)}
              onError={(e) => console.error('VerifyKit error:', e)}
              onStepChange={(s) => console.log('VerifyKit step:', s)}
            />
          </Suspense>
        </div>
        <AuditLogPanel />
      </div>
    </div>
  )
}
```

- [ ] **Step 4: Create `src/pages/docs.tsx`**

```tsx
import { CodeBlock } from '../components/code-block'

const EXAMPLE = `import { VerifyKit } from '@verifykit/sdk'

<VerifyKit
  apiKey="your-api-key"
  workspaceId="ws_123"
  config={{ steps: ['document', 'selfie', 'address'], theme: 'light' }}
  onComplete={(result) => console.log(result)}
  onError={(error) => console.error(error)}
  onStepChange={(step) => console.log('Now on:', step)}
/>`

export function DocsPage() {
  return (
    <div className="max-w-3xl mx-auto px-4 py-12">
      <h1 className="text-3xl font-bold mb-4">SDK API</h1>
      <p className="text-muted-foreground mb-8">VerifyKit ships a single React component with a typed prop interface and three event callbacks.</p>
      <h2 className="text-lg font-semibold mb-2">Example</h2>
      <CodeBlock>{EXAMPLE}</CodeBlock>
      <h2 className="text-lg font-semibold mt-8 mb-2">Props</h2>
      <ul className="text-sm space-y-2">
        <li><code className="text-xs bg-muted px-1 rounded">apiKey: string</code> — Required. Identifies your tenant.</li>
        <li><code className="text-xs bg-muted px-1 rounded">workspaceId: string</code> — Required. Workspace context.</li>
        <li><code className="text-xs bg-muted px-1 rounded">config</code> — Optional. Steps array, theme (light/dark), locale (en/id).</li>
        <li><code className="text-xs bg-muted px-1 rounded">onComplete</code> — Optional. Fires with the final VerificationResult.</li>
        <li><code className="text-xs bg-muted px-1 rounded">onError</code> — Optional. Fires when the SDK encounters a VerifyKitError.</li>
        <li><code className="text-xs bg-muted px-1 rounded">onStepChange</code> — Optional. Fires on each step transition.</li>
      </ul>
    </div>
  )
}
```

- [ ] **Step 5: Commit**

```bash
git add packages/host/src/pages/ packages/host/src/components/audit-log-panel.tsx
git commit -m "feat(host): home, verify, docs pages and audit log panel"
```

---

### Task 21: Host vite config + federation + TS shim

**Files:**
- Create: `packages/host/vite.config.ts`
- Create: `packages/host/src/federation.d.ts`

- [ ] **Step 1: Create `packages/host/src/federation.d.ts`**

```ts
declare module 'verifykit_sdk/VerifyKit' {
  export { VerifyKit } from '@verifykit/sdk'
}

declare module 'verifykit_sdk/types' {
  export * from '@verifykit/sdk'
}

declare module 'verifykit_sdk/mocks' {
  export function setupVerifyKitMocks(): Promise<void>
}
```

> This shim lets the host typecheck against the SDK's actual types (resolved via workspace package name) while Vite resolves the import at runtime via federation. Since `@verifykit/sdk`'s `package.json` does not declare a `main` or `exports` field pointing at source, we need to add one — Step 2.

- [ ] **Step 2: Add `exports` field to SDK package.json**

Edit `packages/sdk/package.json` and add the `exports` block:

```json
{
  "name": "@verifykit/sdk",
  "version": "0.0.0",
  "private": true,
  "type": "module",
  "exports": {
    ".": "./src/index.ts"
  },
  "scripts": { ... unchanged ... },
  "dependencies": { ... unchanged ... },
  "devDependencies": { ... unchanged ... }
}
```

This is a TypeScript-source export so `tsc -b` can resolve types from the host package without a build step.

- [ ] **Step 3: Create `packages/host/vite.config.ts`**

```ts
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { federation } from '@module-federation/vite'

export default defineConfig(({ mode }) => ({
  base: mode === 'production' ? '/verifykit/' : '/',
  plugins: [
    react(),
    federation({
      name: 'verifykit_host',
      remotes: {
        verifykit_sdk: {
          type: 'module',
          name: 'verifykit_sdk',
          entry:
            mode === 'production'
              ? '/verifykit/sdk/assets/remoteEntry.js'
              : 'http://localhost:5174/assets/remoteEntry.js',
        },
      },
      shared: {
        react: { singleton: true, requiredVersion: '^19.0.0' },
        'react-dom': { singleton: true, requiredVersion: '^19.0.0' },
        '@tanstack/react-query': { singleton: true },
      },
    }),
  ],
  build: { target: 'esnext', modulePreload: false, minify: false },
  server: { port: 5173, strictPort: true },
  preview: { port: 4173, strictPort: true },
}))
```

- [ ] **Step 4: Typecheck**

Run: `pnpm typecheck`
Expected: 0 errors. (The federation.d.ts shim resolves the federated imports against the SDK's workspace source via `@verifykit/sdk`.)

If typecheck still fails on `verifykit_sdk/...` imports, ensure `packages/host/tsconfig.json`'s `include` covers `src/**/*` (it does — `federation.d.ts` is under `src/`).

- [ ] **Step 5: Build host** (will require SDK to be built first)

Run: `pnpm --filter @verifykit/sdk build && pnpm --filter @verifykit/host build`
Expected: both packages build cleanly.

- [ ] **Step 6: Commit**

```bash
git add packages/host/vite.config.ts packages/host/src/federation.d.ts packages/sdk/package.json
git commit -m "build(host): federation host config + ts shims for remote modules"
```

---

### Task 22: Smoke-test dev + preview locally

**Files:** (no new files)

- [ ] **Step 1: Start dev mode**

Run: `pnpm dev` (in a separate terminal, or `run_in_background`)
Expected: SDK on `:5174`, host on `:5173`. Open `http://localhost:5173`. Home page renders.

- [ ] **Step 2: Navigate to /verify**

In the browser, click "Try the demo" → URL becomes `http://localhost:5173/#/verify`.
Expected: After ~300ms (session POST latency), the document upload UI appears. Audit log panel shows a `session.created` entry.

- [ ] **Step 3: Complete the flow manually**

Upload any image → wait → continue. Capture selfie. Submit address. Decision step shows a score and an "Approved" / "Manual review" / "Rejected" badge plus signal breakdown.

If the SDK doesn't load (white screen, console error about federation): verify the SDK build emitted `packages/sdk/dist/assets/remoteEntry.js` and the SDK dev server is serving it at `http://localhost:5174/assets/remoteEntry.js`.

- [ ] **Step 4: Stop dev, build, preview production locally**

Stop dev. Run:
```bash
pnpm build
rm -rf packages/host/dist/sdk && mkdir -p packages/host/dist/sdk && cp -r packages/sdk/dist/* packages/host/dist/sdk/
pnpm preview
```
Expected: host previews at `http://localhost:4173/verifykit/`. SDK loads from `/verifykit/sdk/assets/remoteEntry.js`. Same full flow works.

> This manual cp mimics what CI does in Task 25. Do NOT commit the copy in `packages/host/dist/` — `dist/` is gitignored.

- [ ] **Step 5: No commit needed for this verification step**

Move on to E2E tests.

---

## Checkpoint 5 — Testing & CI

### Task 23: Playwright config + happy-path E2E

**Files:**
- Create: `playwright.config.ts`
- Create: `tests/e2e/_helpers.ts`
- Create: `tests/e2e/happy-path.spec.ts`

- [ ] **Step 1: Install Playwright browsers**

Run: `pnpm exec playwright install chromium firefox webkit`
Expected: browsers download to `~/Library/Caches/ms-playwright/`.

- [ ] **Step 2: Create `playwright.config.ts`**

```ts
import { defineConfig, devices } from '@playwright/test'

const ci = Boolean(process.env.CI)

export default defineConfig({
  testDir: './tests/e2e',
  timeout: 30_000,
  expect: { timeout: 5_000 },
  fullyParallel: true,
  retries: ci ? 1 : 0,
  reporter: ci ? [['github'], ['html']] : [['list']],
  use: {
    baseURL: 'http://localhost:4173/verifykit/',
    trace: 'retain-on-failure',
    actionTimeout: 5_000,
  },
  projects: ci
    ? [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }]
    : [
        { name: 'chromium', use: { ...devices['Desktop Chrome'] } },
        { name: 'firefox', use: { ...devices['Desktop Firefox'] } },
        { name: 'webkit', use: { ...devices['Desktop Safari'] } },
      ],
  webServer: {
    command: 'pnpm --filter @verifykit/host preview',
    port: 4173,
    reuseExistingServer: !ci,
    timeout: 60_000,
  },
})
```

- [ ] **Step 3: Create `tests/e2e/_helpers.ts`**

```ts
import type { Page } from '@playwright/test'

export async function uploadFakeImage(page: Page) {
  const buffer = Buffer.from(
    'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNgAAIAAAUAAarVyFEAAAAASUVORK5CYII=',
    'base64',
  )
  await page.getByLabel('Upload ID document').setInputFiles({ name: 'id.png', mimeType: 'image/png', buffer })
}
```

- [ ] **Step 4: Create `tests/e2e/happy-path.spec.ts`**

```ts
import { test, expect } from '@playwright/test'
import { uploadFakeImage } from './_helpers'

test('happy path produces an approved outcome', async ({ page }) => {
  await page.goto('/#/verify?seed=happy')

  // Document step
  await uploadFakeImage(page)
  await page.getByRole('button', { name: 'Continue' }).click()

  // Selfie step
  await page.getByRole('button', { name: 'Capture' }).click()

  // Address step
  await page.getByRole('button', { name: 'Submit' }).click()

  // Decision step
  const badge = page.getByTestId('vk-outcome-badge')
  await expect(badge).toHaveText('Approved', { timeout: 10_000 })
})
```

- [ ] **Step 5: Build and run the test**

Run:
```bash
pnpm build
rm -rf packages/host/dist/sdk && mkdir -p packages/host/dist/sdk && cp -r packages/sdk/dist/* packages/host/dist/sdk/
pnpm test:e2e -- --project=chromium tests/e2e/happy-path.spec.ts
```
Expected: PASS in chromium.

If it fails on selectors, run `pnpm test:e2e -- --project=chromium --headed --debug` and inspect.

- [ ] **Step 6: Commit**

```bash
git add playwright.config.ts tests/e2e/_helpers.ts tests/e2e/happy-path.spec.ts
git commit -m "test(e2e): playwright config + happy path spec"
```

---

### Task 24: Remaining E2E specs

**Files:**
- Create: `tests/e2e/manual-review.spec.ts`
- Create: `tests/e2e/rejection.spec.ts`
- Create: `tests/e2e/error-recovery.spec.ts`
- Create: `tests/e2e/audit-log.spec.ts`
- Create: `tests/e2e/accessibility.spec.ts`

- [ ] **Step 1: Create `manual-review.spec.ts`**

```ts
import { test, expect } from '@playwright/test'
import { uploadFakeImage } from './_helpers'

test('low selfie confidence yields manual review', async ({ page }) => {
  await page.goto('/#/verify?seed=low-selfie')
  await uploadFakeImage(page)
  await page.getByRole('button', { name: 'Continue' }).click()
  await page.getByRole('button', { name: 'Capture' }).click()
  await page.getByRole('button', { name: 'Submit' }).click()
  await expect(page.getByTestId('vk-outcome-badge')).toHaveText('Manual review', { timeout: 10_000 })
})
```

- [ ] **Step 2: Create `rejection.spec.ts`**

```ts
import { test, expect } from '@playwright/test'
import { uploadFakeImage } from './_helpers'

test('expired document is rejected', async ({ page }) => {
  await page.goto('/#/verify?seed=expired')
  await uploadFakeImage(page)
  await page.getByRole('button', { name: 'Continue' }).click()
  await page.getByRole('button', { name: 'Capture' }).click()
  await page.getByRole('button', { name: 'Submit' }).click()
  await expect(page.getByTestId('vk-outcome-badge')).toHaveText('Rejected', { timeout: 10_000 })
})
```

- [ ] **Step 3: Create `error-recovery.spec.ts`**

```ts
import { test, expect } from '@playwright/test'
import { uploadFakeImage } from './_helpers'

test('one-shot document failure is recoverable via retry', async ({ page }) => {
  await page.goto('/#/verify?seed=fail-once')
  await uploadFakeImage(page)
  await page.getByRole('button', { name: 'Continue' }).click()

  // First attempt fails → inline error appears
  await expect(page.getByRole('alert').getByText('Upload failed')).toBeVisible({ timeout: 10_000 })

  // Click Retry → succeeds
  await page.getByRole('button', { name: 'Retry' }).click()

  // We should advance to the selfie step
  await expect(page.getByRole('button', { name: 'Capture' })).toBeVisible({ timeout: 10_000 })
})
```

- [ ] **Step 4: Create `audit-log.spec.ts`**

```ts
import { test, expect } from '@playwright/test'
import { uploadFakeImage } from './_helpers'

test('audit log records events in the expected order', async ({ page }) => {
  await page.goto('/#/verify?seed=happy')
  await uploadFakeImage(page)
  await page.getByRole('button', { name: 'Continue' }).click()
  await page.getByRole('button', { name: 'Capture' }).click()
  await page.getByRole('button', { name: 'Submit' }).click()
  await expect(page.getByTestId('vk-outcome-badge')).toBeVisible({ timeout: 10_000 })

  const rows = page.getByTestId('audit-log-row')
  const types = await rows.evaluateAll((els) =>
    els.map((el) => el.querySelector('.font-semibold')?.textContent?.trim() ?? ''),
  )

  const order = [
    'session.created',
    'document.uploaded',
    'document.verified',
    'selfie.captured',
    'address.submitted',
    'risk.calculated',
    'decision.rendered',
  ]
  // Verify all expected events appear in order (other events may be interleaved but order must hold)
  let idx = 0
  for (const t of types) {
    if (t === order[idx]) idx++
  }
  expect(idx).toBe(order.length)
})
```

- [ ] **Step 5: Create `accessibility.spec.ts`**

```ts
import { test, expect } from '@playwright/test'

test('full flow is reachable via keyboard only', async ({ page }) => {
  await page.goto('/#/verify?seed=happy')

  // Tab to file input
  await page.keyboard.press('Tab')
  // Use setInputFiles via the labeled input (keyboard activation of file pickers is OS-mediated)
  const buffer = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNgAAIAAAUAAarVyFEAAAAASUVORK5CYII=', 'base64')
  await page.getByLabel('Upload ID document').setInputFiles({ name: 'id.png', mimeType: 'image/png', buffer })

  // Tab to Continue and activate via Enter
  await page.keyboard.press('Tab')
  const continueBtn = page.getByRole('button', { name: 'Continue' })
  await expect(continueBtn).toBeFocused()
  await page.keyboard.press('Enter')

  // Capture button via keyboard
  const captureBtn = page.getByRole('button', { name: 'Capture' })
  await captureBtn.focus()
  await expect(captureBtn).toBeFocused()
  await page.keyboard.press('Enter')

  // Address form: Tab through inputs, then Enter on Submit
  const submitBtn = page.getByRole('button', { name: 'Submit' })
  await submitBtn.focus()
  await page.keyboard.press('Enter')

  await expect(page.getByTestId('vk-outcome-badge')).toBeVisible({ timeout: 10_000 })
})
```

- [ ] **Step 6: Run all E2E specs**

Run: `pnpm build && rm -rf packages/host/dist/sdk && mkdir -p packages/host/dist/sdk && cp -r packages/sdk/dist/* packages/host/dist/sdk/ && pnpm test:e2e -- --project=chromium`
Expected: all 6 specs pass.

If any fail due to flakiness or selector mismatches, fix the source component or test before proceeding — do not skip.

- [ ] **Step 7: Commit**

```bash
git add tests/e2e/manual-review.spec.ts tests/e2e/rejection.spec.ts tests/e2e/error-recovery.spec.ts tests/e2e/audit-log.spec.ts tests/e2e/accessibility.spec.ts
git commit -m "test(e2e): manual review, rejection, recovery, audit log, accessibility"
```

---

### Task 25: CI workflow

**Files:**
- Create: `.github/workflows/deploy.yml`

- [ ] **Step 1: Create `.github/workflows/deploy.yml`**

```yaml
name: Deploy

on:
  push:
    branches: [main]
  workflow_dispatch:

permissions:
  contents: read
  pages: write
  id-token: write

concurrency:
  group: pages
  cancel-in-progress: true

jobs:
  build-test-deploy:
    runs-on: ubuntu-latest
    environment:
      name: github-pages
      url: ${{ steps.deploy.outputs.page_url }}
    steps:
      - uses: actions/checkout@v4
      - uses: pnpm/action-setup@v4
        with:
          version: 9
      - uses: actions/setup-node@v4
        with:
          node-version: 20
          cache: pnpm
      - run: pnpm install --frozen-lockfile
      - run: pnpm typecheck
      - run: pnpm test
      - run: pnpm --filter @verifykit/sdk build
      - run: pnpm exec playwright install --with-deps chromium
      - name: Stage SDK assets for host preview
        run: |
          mkdir -p packages/host/dist/sdk
          cp -r packages/sdk/dist/* packages/host/dist/sdk/
      - run: pnpm --filter @verifykit/host build
      - name: Re-stage SDK into final host dist
        run: |
          rm -rf packages/host/dist/sdk
          mkdir -p packages/host/dist/sdk
          cp -r packages/sdk/dist/* packages/host/dist/sdk/
      - run: pnpm test:e2e
      - name: Assemble deploy directory
        run: |
          rm -rf deploy
          mkdir -p deploy
          cp -r packages/host/dist/* deploy/
      - uses: actions/configure-pages@v5
      - uses: actions/upload-pages-artifact@v3
        with:
          path: deploy
      - id: deploy
        uses: actions/deploy-pages@v4
```

> The double-stage of SDK assets handles the fact that `pnpm --filter @verifykit/host build` would otherwise wipe `packages/host/dist/`. We rebuild then re-stage.

- [ ] **Step 2: Validate YAML**

Run: `pnpm dlx js-yaml .github/workflows/deploy.yml > /dev/null`
Expected: no output (YAML is valid). If js-yaml is unavailable, paste into yamllint.com.

- [ ] **Step 3: Commit**

```bash
git add .github/workflows/deploy.yml
git commit -m "ci: github actions deploy to pages"
```

---

## Checkpoint 6 — Docs & final gate

### Task 26: CLAUDE.md + README.md

**Files:**
- Create: `CLAUDE.md`
- Create: `README.md`

- [ ] **Step 1: Create `CLAUDE.md`**

```markdown
# CLAUDE.md

Guidance for Claude Code working in this repo. Read in parallel with `AGENTS.md` (shared rules) and `PRD.md` (the spec).

## Project at a glance

- pnpm monorepo, two packages: `@verifykit/sdk` (federated remote) and `@verifykit/host` (consumer)
- React 19, TypeScript strict + `noUncheckedIndexedAccess` + `exactOptionalPropertyTypes`
- Module Federation via **`@module-federation/vite`** (NOT `@originjs/vite-plugin-federation` — the prompt mentioned that one but we chose `@module-federation/vite` for React 19 compatibility)
- MSW v2 intercepts all `/v1/verify/*` requests in dev, test, and production
- Risk engine runs in a Web Worker via Comlink
- Playwright E2E uses URL seeds (`?seed=happy|expired|low-selfie|fail-once`) for deterministic outcomes

## Hard rules (also in AGENTS.md — repeated for emphasis)

1. **Module Federation boundary is sacred** — SDK never imports from host. Host imports SDK only via federation entries (`verifykit_sdk/VerifyKit`, `verifykit_sdk/types`, `verifykit_sdk/mocks`).
2. **No Tailwind in the SDK** — SDK uses CSS modules + CSS variables. Tailwind is host-only.
3. **Risk scoring stays in the Web Worker** — main thread imports the pure function only for unit tests.
4. **Public SDK API is exactly what `packages/sdk/src/index.ts` exports** — nothing more.
5. **Async state is a discriminated union** — never `{ data, isLoading, error }` ad-hoc shapes.

## Where to find things

- Public SDK types: `packages/sdk/src/types/index.ts`
- Risk engine + tests: `packages/sdk/src/workers/risk-engine{,.test}.ts`
- MSW handlers + scenarios: `packages/sdk/src/api/`
- Federation configs: `packages/{sdk,host}/vite.config.ts`
- E2E tests: `tests/e2e/`
- Design spec: `docs/superpowers/specs/2026-05-12-verifykit-design.md`

## When changing anything

- If you touch the public SDK surface, update `packages/sdk/src/types/index.ts` AND the docs page in `packages/host/src/pages/docs.tsx`.
- If you add an endpoint, add it to `EndpointName` in `scenarios.ts` and to MSW handlers.
- If you add an audit event type, add it to `AuditEventType` in types and to whatever step emits it.

## Verification gates

Before reporting work as done, run in order:

```
pnpm install
pnpm typecheck
pnpm lint
pnpm test
pnpm build
pnpm test:e2e
```

If any step fails, fix the root cause — do not skip or `--no-verify` around it.

## Deviations from CLAUDE_CODE_PROMPT.md

That prompt was the seed for this build, but a few choices diverged after brainstorming:

- `@module-federation/vite` instead of `@originjs/vite-plugin-federation`
- Optional callback props typed as `((args) => void) | undefined` rather than bare `?:`, to play nicely with `exactOptionalPropertyTypes`
- The PRD's GET `/v1/verify/:id/decision` endpoint is intentionally NOT on the verification happy path — the worker is canonical. The endpoint exists in MSW for completeness.

Decisions are in `docs/superpowers/specs/2026-05-12-verifykit-design.md` §1.
```

- [ ] **Step 2: Create `README.md`**

```markdown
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
```

- [ ] **Step 3: Commit**

```bash
git add CLAUDE.md README.md
git commit -m "docs: claude.md project guidance and readme"
```

---

### Task 27: Final verification gate

**Files:** (none — verification only)

- [ ] **Step 1: Clean install**

Run: `rm -rf node_modules packages/*/node_modules && pnpm install --frozen-lockfile`
Expected: pnpm reproduces the workspace from `pnpm-lock.yaml` without changes.

- [ ] **Step 2: Typecheck**

Run: `pnpm typecheck`
Expected: 0 errors across all references.

- [ ] **Step 3: Lint**

Run: `pnpm lint`
Expected: 0 errors. Warnings tolerated but not desired.

- [ ] **Step 4: Unit tests**

Run: `pnpm test`
Expected: all tests pass. Risk engine reports 100% branch coverage when run with `--coverage`.

- [ ] **Step 5: Build**

Run: `pnpm build`
Expected: both packages build cleanly. `packages/sdk/dist/assets/remoteEntry.js` and `packages/host/dist/index.html` both exist.

- [ ] **Step 6: Preview + manual smoke**

Run:
```bash
rm -rf packages/host/dist/sdk && mkdir -p packages/host/dist/sdk && cp -r packages/sdk/dist/* packages/host/dist/sdk/
pnpm preview
```
Open `http://localhost:4173/verifykit/`. Click "Try the demo". Complete full flow.
Expected: outcome badge renders; audit log fully populated.

- [ ] **Step 7: E2E**

Run: `pnpm test:e2e -- --project=chromium`
Expected: all 6 specs PASS.

- [ ] **Step 8: Final commit (if any housekeeping needed)**

If steps 1–7 surfaced any fixes, commit them now:

```bash
git status
# If there are changes:
git add -A
git commit -m "chore: final verification fixes"
```

- [ ] **Step 9: Summary**

At this point the spec §13 verification gates are all green:

1. ✅ `pnpm install` clean
2. ✅ `pnpm typecheck` 0 errors
3. ✅ `pnpm lint` 0 errors
4. ✅ `pnpm test` green, risk engine 100% branch
5. ✅ `pnpm build` both packages
6. ✅ `pnpm preview` manual flow completes
7. ✅ `pnpm test:e2e` 6/6 green

The repo is now ready to push to `kevinciang1006/verifykit` once the user creates the remote. Suggested follow-up commands (DO NOT run without user confirmation):

```bash
# After user creates the GitHub repo:
git remote add origin git@github.com:kevinciang1006/verifykit.git
git push -u origin main
```

After push, GitHub Actions runs `.github/workflows/deploy.yml` and deploys to GitHub Pages. The user must enable Pages with source "GitHub Actions" in repo settings.

---

## Self-review note

Reviewed against spec §1-16:
- §1 decisions: all five locked into the corresponding tasks (Tasks 16, 21, 9, 7, 3).
- §2 architecture: realized in Tasks 9, 15, 19, 21.
- §3 package layout: covered exhaustively in Tasks 2, 10–20.
- §4 federation: Tasks 16, 21.
- §5 public types: Task 3.
- §6 data flow: Tasks 11, 14, 15.
- §7 error handling: Tasks 13 (error boundary), 10 (api-client → VerifyKitError), 11 (worker timeout), 14 (in-step error UI).
- §8 scenarios: Tasks 6, 7, 9.
- §9 worker: Tasks 4, 5, 11.
- §10 audit log: Tasks 10 (emitter), 20 (consumer panel).
- §11 testing: Tasks 4–7 (unit), 23–24 (E2E).
- §12 CI: Task 25.
- §13 verification gates: Task 27.
- §14 out of scope: respected throughout (no back navigation, single locale, etc.).
- §15 risks: SDK build verification (Task 16), MSW SW scope (Task 18 + manual smoke in 22), worker timeout (Task 11), federation singleton config (Tasks 16, 21).

No placeholders. No "TODO". Type names referenced across tasks (`RiskInput`, `RiskOutput`, `Scenario`, `VerifyKitError`, `AuditEvent`, `EndpointName`) are all defined in the earlier task that introduces them. Verified.
