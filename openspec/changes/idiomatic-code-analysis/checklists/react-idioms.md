# React/TypeScript Idiomatic Audit Checklist

Each dimension maps to a spec requirement in `specs/react-idiomatic-audit/spec.md`.

## Severity Legend

- **critical**: Causes bugs, crashes, or accessibility failures
- **should**: Degrades performance, maintainability, or type safety
- **could**: Stylistic improvement or minor optimization

---

## 1. Component Composition

- [ ] **God component threshold**: Components exceeding 250 lines reviewed for extraction (heuristic signal, not pass/fail)
- [ ] **Hook extraction**: Business logic (>20 lines of hooks/effects) extracted to named custom hooks (heuristic signal)
- [ ] **Composition over inheritance**: No class components or `extends` — all functional components
- [ ] **Single responsibility**: Each component handles one concern; no mixed CRUD + filters + localStorage in same module
- [ ] **File-per-component**: One component per file, co-located with its styles and tests (where practical)

## 2. Rendering Patterns

- [ ] **Stable key props**: List items use stable identifiers (IDs), not array indices (unless list is static)
- [ ] **No Math.max(...spread)**: Large arrays use `.reduce()` not spread to avoid V8 argument limit
- [ ] **useMemo/useCallback appropriate**: Derived values passed to memoized children are memoized; inline callbacks extracted
- [ ] **No inline callbacks in JSX**: `onClick={() => doX()}` in JSX flagged for `useCallback` extraction
- [ ] **Reduce vs map**: React element arrays use `.map()`, not `.reduce()` (reduce implies accumulation, not transformation)
- [ ] **No duplicate JSX trees**: Narrow/wide layout trees deduplicated via conditional rendering or render prop

## 3. State Management

- [ ] **State colocation**: State declared in nearest common ancestor, not lifted to app root
- [ ] **No derived state in useState**: Computed values use `useMemo` or inline derivation, not separate `useState`
- [ ] **useEffect dependencies complete**: All external variables in dependency array; no `biome-ignore` without documented justification
- [ ] **No stale closures**: `useCallback`/`useEffect` capture correct variable values
- [ ] **Atomic state updates**: Multiple related state values updated together or replaced with `useReducer`

## 4. TypeScript Strictness

- [ ] **No bare `any`**: `any` types have `// biome-ignore lint/suspicious/noExplicitAny: <reason>` justification
- [ ] **Discriminated unions**: Variant types use literal discriminant fields for exhaustive switches
- [ ] **Generic constraints**: Type params have meaningful `extends` constraints, not bare `<T>`
- [ ] **satisfies operator**: Type-safe exhaustiveness checks use `satisfies` where applicable
- [ ] **No `as` casts**: Type assertions have explicit comment; prefer type guards over casts
- [ ] **Strict null checks**: No unsound `!` non-null assertions without documented safety guarantee

## 5. Error Handling and Boundaries

- [ ] **Error boundaries at feature subtrees**: Not just root-level; feature boundaries wrapped for isolation
- [ ] **Async errors surface to users**: Failed fetches show toast or inline error, not silent failure
- [ ] **Try/catch on async ops**: Promises that may reject are caught and handled
- [ ] **Non-critical fire-and-forget documented**: Telemetry `.catch(() => {})` patterns have inline comment explaining why
- [ ] **Fallback UI**: Error boundary fallback provides meaningful recovery, not just crash message

## 6. Accessibility — Semantic HTML

- [ ] **Landmark elements**: `<main>`, `<nav>`, `<aside>`, `<header>`, `<footer>` used appropriately
- [ ] **Heading hierarchy**: `h1` → `h2` → `h3` in logical descending order, no skipped levels
- [ ] **Lists as `<ul>`/`<ol>`**: Grouped items use list elements, not generic divs
- [ ] **Form labels**: Inputs have associated `<label>` elements with `htmlFor`

## 7. Accessibility — Keyboard Navigation

- [ ] **Tab order logical**: Focus follows visual reading order
- [ ] **Interactive elements focusable**: Buttons, links, inputs reachable via Tab
- [ ] **Focus traps in modals/sheets**: Focus stays within open dialogs, returns on close
- [ ] **Skip links**: Skip-to-content link for keyboard users (if app has significant chrome)

## 8. Accessibility — ARIA Labels and Roles

- [ ] **Non-semantic interactive elements**: `div`/`span` with `onClick` have `role`, `tabIndex`, `onKeyDown`
- [ ] **aria-label on icon buttons**: Icon-only buttons have `aria-label` for screen readers
- [ ] **aria-expanded for toggles**: Disclosure widgets (accordion, dropdown) toggle `aria-expanded`
- [ ] **aria-current for navigation**: Current page/section marked with `aria-current="page"`

## 9. Accessibility — Images and Media

- [ ] **All `<img>` have alt**: Every `<img>` has `alt` attribute (empty string for decorative images)
- [ ] **Icons hidden from screen readers**: Decorative SVG icons have `aria-hidden="true"`
- [ ] **SVG accessibility**: Meaningful SVGs have `<title>` and `<desc>` elements
- [ ] **No text in images**: Critical text rendered as actual text, not embedded in images

## 10. Dead Code

- [ ] **Unused components**: Component files never imported outside their own test
- [ ] **Unused exports**: Exported functions, types, constants with no external imports
- [ ] **Unused imports**: Cleaned by Biome, but double-check for manual edits

## 11. Context API Usage

- [ ] **Context values memoized**: Object/array context values wrapped in `useMemo` for referential stability
- [ ] **Context not overused**: Not used as prop drilling substitute for 1-2 level shallow trees
- [ ] **Context split by concern**: Separate providers for independent state (not one mega-context)
- [ ] **Default values meaningful**: `createContext` defaults are sensible or explicitly `null`

## 12. Side Effect Cleanup

- [ ] **useEffect cleanup functions**: Subscriptions, intervals, event listeners return teardown function
- [ ] **AbortSignal on fetch**: API calls inside `useEffect` pass `AbortSignal` to cancel on unmount
- [ ] **No setState after unmount**: Guards prevent state updates on unmounted components
- [ ] **IntersectionObserver/MutationObserver disconnected**: Observers disconnected in cleanup
