# AGENTS.md

Guidance for AI coding agents (Claude Code, Codex) working in this repo.

## Project context

VerifyKit is a portfolio demo of a micro-frontend identity verification SDK. It is a pnpm monorepo with two packages: `@verifykit/sdk` (the federated remote) and `@verifykit/host` (the demo consumer). See `PRD.md` for full spec.

This repo demonstrates **Spec-Driven Development**: every non-trivial change should trace back to a requirement in PRD.md. If a requirement is unclear or missing, surface it before coding.

## Architectural rules — do not violate

1. **Module Federation boundary is sacred.** The SDK is consumed as a federated remote. Do not import from `@verifykit/host` inside `@verifykit/sdk`. The SDK must be self-contained.
2. **No Tailwind classes in the SDK.** The SDK ships its own scoped styles (CSS modules or inline) so consumers do not need a specific styling system. Tailwind is for the host shell only.
3. **MSW handlers stay in the SDK package.** They are bundled with the SDK so the demo works standalone.
4. **Risk scoring runs in a Web Worker.** Never inline the rules engine on the main thread.
5. **Public SDK API is the only export.** Internal modules are not re-exported from `packages/sdk/src/index.ts`.

## TypeScript rules

- `strict: true`, `noUncheckedIndexedAccess: true`, `exactOptionalPropertyTypes: true`
- **No `any`.** Use `unknown` and narrow.
- All component props typed via interface, not inline.
- All async state modeled as a discriminated union: `{ status: 'idle' } | { status: 'loading' } | { status: 'success'; data: T } | { status: 'error'; error: E }`.
- Public types exported from `packages/sdk/src/types/index.ts`.

## React rules

- React 19, functional components only.
- Use `useTransition` for non-blocking step transitions.
- Suspense boundaries around any data-fetching component.
- No `useEffect` for derived state — derive during render.
- TanStack Query for all network calls; never raw `fetch` in components.
- Error boundaries at the SDK root and around each step.

## Styling rules

- **Host shell**: Tailwind + shadcn/ui.
- **SDK**: CSS modules with CSS variables for theming (`--vk-color-primary`, `--vk-radius`, etc.). Theme switched via `data-theme="light|dark"` on the SDK root element.
- All interactive elements have visible `:focus-visible` states.
- Mobile-first: design at 375px width, scale up.

## Testing rules

- Risk engine: 100% branch coverage in Vitest.
- E2E tests in `tests/e2e/` use Playwright; one file per user journey.
- Tests must not depend on real network — MSW intercepts everything.
- Use `data-testid` only when semantic selectors (role, label) are insufficient.

## File and naming conventions

- Files: `kebab-case.ts`, components: `PascalCase.tsx`.
- One default export per component file.
- Tests co-located: `risk-engine.ts` → `risk-engine.test.ts`.
- No barrel files inside packages except the public SDK entry.

## Commit and PR conventions

- Conventional commits: `feat:`, `fix:`, `chore:`, `docs:`, `test:`, `refactor:`.
- Each feature commit references the PRD section it implements.

## When in doubt

- Read `PRD.md` first.
- If a behavior is ambiguous, choose the option that makes the demo more obviously production-shaped (real loading states, real error handling, real async UX) over the one that ships faster but reads as a prototype.
- Prefer explicit over clever. This is a portfolio demo — readability is the feature.
