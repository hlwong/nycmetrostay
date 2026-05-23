# React / TypeScript Idiomatic Patterns Checklist

Severity key: **critical** (causes bugs, crashes, or a11y failures), **should** (degrades performance/maintainability), **could** (stylistic improvement)

---

## 1. Component Composition

| # | Check | Pattern | Sev |
|---|-------|---------|-----|
| 1.1 | No god components | Files >250 lines flagged for extraction review (heuristic) | **should** |
| 1.2 | Business logic extracted into custom hooks | `useState`/`useEffect` logic >20 lines extracted (heuristic) | **should** |
| 1.3 | No class inheritance for components | All components are functions; no `extends React.Component` | **should** |
| 1.4 | Components are single-responsibility | One component = one concern | **should** |
| 1.5 | Presentational vs container separation | Data-fetching logic in hooks; components focus on rendering | **could** |
| 1.6 | Default exports or named exports consistent | Project convention followed consistently | **could** |

## 2. Rendering Patterns

| # | Check | Pattern | Sev |
|---|-------|---------|-----|
| 2.1 | List keys are stable identifiers | `key` on `.map()` uses unique ID, not array index (dynamic lists) | **critical** |
| 2.2 | No `Math.max(...spread)` on large arrays | `.reduce()` used instead for safety on >125k elements | **should** |
| 2.3 | `useMemo` for expensive derived values | Computed values passed to memoized children wrapped | **should** |
| 2.4 | `useCallback` for stable callbacks | Callback props extracted to avoid child re-renders | **should** |
| 2.5 | Inline arrow functions in JSX flagged | `onClick={() => ...}` extracted to `useCallback` | **should** |
| 2.6 | No array index as key for dynamic lists | Only static lists may use index; dynamic lists use stable IDs | **should** |
| 2.7 | Conditional rendering is explicit | `{condition && <Component />}` pattern used correctly | **could** |

## 3. State Management

| # | Check | Pattern | Sev |
|---|-------|---------|-----|
| 3.1 | State colocated with consumers | State in nearest common ancestor, not hoisted unnecessarily | **should** |
| 3.2 | No derived state in `useState` | Values derivable from existing state use `useMemo` instead | **should** |
| 3.3 | `useEffect` dependency arrays complete | All referenced vars in deps; no `biome-ignore` without justification | **critical** |
| 3.4 | No stale closures | `useCallback`/`useEffect` correctly reference latest state via deps | **should** |
| 3.5 | State updates are atomic | Multiple state updates batched; no intermediate stale reads | **should** |
| 3.6 | No `queueMicrotask` for state races | Race conditions handled via state management patterns, not microtask hacks | **should** |
| 3.7 | `useReducer` for complex state | Multiple dependent state pieces use `useReducer` | **could** |

## 4. TypeScript Strictness

| # | Check | Pattern | Sev |
|---|-------|---------|-----|
| 4.1 | No `any` without justification | `any` flagged unless `// biome-ignore lint/suspicious/noExplicitAny: <reason>` | **should** |
| 4.2 | Discriminated unions for variant types | `status: "active" | "inactive"` not `status: string` | **should** |
| 4.3 | Meaningful generic constraints | `<T extends SomeType>` not bare `<T>` | **should** |
| 4.4 | `satisfies` operator for type-safe exhaustiveness | Used for type-narrowing without widening | **could** |
| 4.5 | Proper `interface` vs `type` usage | Types for unions/intersections; interfaces for object shapes | **could** |
| 4.6 | Strict `null`/`undefined` handling | No non-null assertions (`!`) without justification | **should** |
| 4.7 | Enums are const or replaced with union types | `const enum` or `type X = "a" | "b"` preferred | **could** |

## 5. Error Handling and Boundaries

| # | Check | Pattern | Sev |
|---|-------|---------|-----|
| 5.1 | Error boundaries at feature subtree level | Not just root; feature-level boundaries prevent full-page crashes | **should** |
| 5.2 | Async errors surface to users | Failed fetch/refresh shows toast or inline error | **should** |
| 5.3 | Non-critical errors documented if swallowed | Telemetry `.catch(() => {})` has inline comment explaining | **should** |
| 5.4 | try/catch on promise-returning operations | Async operations inside handlers have error handling | **should** |
| 5.5 | `ErrorBoundary` component exists and is used | At least one error boundary wrapping feature areas | **should** |

## 6. Accessibility

| # | Check | Pattern | Sev |
|---|-------|---------|-----|
| 6.1 | Semantic HTML landmarks | `<main>`, `<nav>`, `<aside>`, `<header>`, `<footer>` used | **should** |
| 6.2 | Heading hierarchy (`h1`→`h6`) | Logical hierarchy, no skipped levels | **should** |
| 6.3 | Keyboard navigation | All interactive elements reachable via Tab, focus order logical | **critical** |
| 6.4 | Focus trap in modals/sheets | Focus locked inside open modal; closed on Escape | **critical** |
| 6.5 | Non-semantic elements have ARIA roles | `role`, `aria-label`, `aria-hidden` on interactive divs/spans | **should** |
| 6.6 | Keyboard handlers for clickable non-semantic elements | `onKeyDown` (Enter/Space) for `div` with `onClick` | **should** |
| 6.7 | Images have alt text | `alt` attribute present; empty string for decorative images | **should** |
| 6.8 | Icons have `aria-hidden` | Decorative icons hidden from screen readers | **should** |

## 7. Dead Code

| # | Check | Pattern | Sev |
|---|-------|---------|-----|
| 7.1 | Unused components | Component exported but never imported outside test file | **should** |
| 7.2 | Dead exports | Function/type/constant never imported outside its own module | **could** |
| 7.3 | Commented-out code | No large blocks of commented-out production code | **could** |
| 7.4 | Unused imports | Imported symbols not used in file | **should** |

## 8. Context API

| # | Check | Pattern | Sev |
|---|-------|---------|-----|
| 8.1 | Context values are memoized | Object/array context values wrapped in `useMemo` | **should** |
| 8.2 | Context not overused | Context used only for truly global state; shallow trees pass props | **should** |
| 8.3 | Context providers at appropriate level | Not wrapping entire app unnecessarily | **could** |
| 8.4 | Context has default value | `createContext(defaultValue)` handles no-provider case | **should** |

## 9. Side Effect Cleanup

| # | Check | Pattern | Sev |
|---|-------|---------|-----|
| 9.1 | useEffect cleanup for subscriptions | Cleanup function returns for intervals, listeners, subscriptions | **should** |
| 9.2 | Fetch calls pass AbortSignal | `fetch(url, { signal })` inside useEffect | **should** |
| 9.3 | Timer cleanup | `setInterval` / `setTimeout` cleared in useEffect cleanup | **critical** |
| 9.4 | No memory leaks from unsubscribed observers | ResizeObserver, IntersectionObserver disconnected in cleanup | **should** |
