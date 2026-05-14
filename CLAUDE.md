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
