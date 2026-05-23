## ADDED Requirements

### Requirement: React/TypeScript source files audited for idiomatic patterns

The system SHALL audit every `.ts` and `.tsx` file in the `frontend-v2/src/` directory against a defined checklist of idiomatic React 18 and TypeScript patterns.

#### Scenario: All frontend source files are covered

- **WHEN** the audit executes
- **THEN** every `.ts` and `.tsx` file under `frontend-v2/src/` is examined, excluding `node_modules/` and generated files

#### Scenario: Test files are included in audit

- **WHEN** the audit runs
- **THEN** `*.test.ts` and `*.test.tsx` files are audited for test-specific idioms

### Requirement: Component composition audited

The system SHALL check that components follow single-responsibility, avoid god components, properly extract custom hooks for reusable logic, and use composition over inheritance.

#### Scenario: No god components exceeding size threshold

- **WHEN** a component file exceeds 250 lines
- **THEN** it SHALL be flagged for potential extraction of sub-components or custom hooks

#### Scenario: Business logic is in hooks, not components

- **WHEN** a component contains `useState`, `useEffect`, or business logic exceeding 20 lines
- **THEN** the logic SHALL be extracted into a named custom hook, unless it is trivially local

#### Scenario: Components use composition over inheritance

- **WHEN** a component uses class inheritance or `extends`
- **THEN** it SHALL be flagged for refactoring to functional composition

### Requirement: Rendering patterns follow React 18 best practices

The system SHALL check for stable key props in lists, avoidance of index-as-key for dynamic lists, proper use of `useMemo`/`useCallback` (not premature but not absent where needed), and no `Math.max(...spread)` with unbounded arrays.

#### Scenario: List items have stable keys

- **WHEN** a `.map()` renders React elements
- **THEN** each element SHALL have a `key` prop using a stable identifier, not array index unless the list is static

#### Scenario: Math.max uses reduce for large arrays

- **WHEN** `Math.max(...spread)` or `Math.min(...spread)` is used
- **THEN** it SHALL be flagged to use `.reduce()` to avoid V8 argument count limits

#### Scenario: useMemo/useCallback used where beneficial

- **WHEN** a derived value is computed from props/state and passed to memoized children
- **THEN** it SHALL be wrapped in `useMemo` for referential stability

#### Scenario: Inline callbacks in JSX are avoided

- **WHEN** a callback prop (e.g., `onClick`, `onChange`) is defined as an inline arrow function in JSX
- **THEN** it SHALL be flagged for extraction to a `useCallback` or named function to prevent child re-renders

### Requirement: State management follows React idioms

The system SHALL check that state is co-located with its consumers, state updates are atomic, derived state is computed rather than stored, and `useEffect` dependencies are complete and correctly listed.

#### Scenario: State is colocated

- **WHEN** state is only used by a single component subtree
- **THEN** it SHALL be declared in the nearest common ancestor, not lifted to the app root

#### Scenario: No derived state in useState

- **WHEN** a `useState` value can be derived from existing state or props
- **THEN** it SHALL be computed inline or via `useMemo`, not stored as separate state

#### Scenario: useEffect dependencies are complete

- **WHEN** a `useEffect` references external variables
- **THEN** those variables SHALL appear in the dependency array, and the rule SHALL not be suppressed with biome-ignore comments without documented justification

### Requirement: TypeScript strictness audited

The system SHALL verify use of strict TypeScript features: no `any` types (or documented justification), discriminated unions for variant types, `satisfies` operator for type-safe exhaustiveness, and proper generic constraints.

#### Scenario: No unsafe any types

- **WHEN** the `any` type is used
- **THEN** it SHALL be flagged unless accompanied by a `// eslint-disable-next-line @typescript-eslint/no-explicit-any` with documented justification

#### Scenario: Discriminated unions for variant types

- **WHEN** a type has a discriminant field (e.g., `status`, `kind`)
- **THEN** it SHALL use a discriminated union with literal types for exhaustive switch handling

#### Scenario: Generic constraints are meaningful

- **WHEN** a generic type parameter is declared
- **THEN** it SHALL have a constraint (`extends`) that reflects actual usage, not bare `<T>`

### Requirement: Error handling and boundary audit

The system SHALL verify that React error boundaries are placed at appropriate component tree levels, async operations handle errors with user-visible feedback, and try/catch blocks are used where promises may reject.

#### Scenario: Error boundaries at meaningful boundaries

- **WHEN** the component tree is examined
- **THEN** error boundaries SHALL wrap feature-level subtrees, not just the root

#### Scenario: Async errors surface to users

- **WHEN** an async operation (fetch, refresh) fails
- **THEN** the error SHALL result in a toast notification or inline error message, not a silent failure

### Requirement: Accessibility baseline audited

The system SHALL check for semantic HTML landmarks, ARIA labels on interactive elements, keyboard navigation support, and color contrast compliance.

#### Scenario: Interactive elements are keyboard-accessible

- **WHEN** a click handler is attached to a non-interactive element (div, span)
- **THEN** the element SHALL have `role`, `tabIndex`, and `onKeyDown` handlers, or be replaced with a semantic element (button, a)

#### Scenario: Images have alt text

- **WHEN** an `<img>` element is used
- **THEN** it SHALL have an `alt` attribute (empty string for decorative images)

### Requirement: Findings cataloged with severity and references

The system SHALL produce a structured findings catalog with severity (`critical`, `should`, `could`), file path, line range, checklist dimension, and concrete fix recommendation for each finding.

#### Scenario: Each finding has severity

- **WHEN** a finding is recorded
- **THEN** it SHALL include exactly one severity: `critical` (causes bugs, crashes, or a11y failures), `should` (degrades performance/maintainability), or `could` (stylistic improvement)

#### Scenario: Each finding references source location

- **WHEN** a finding is recorded
- **THEN** it SHALL include the file path and line range where the issue occurs

#### Scenario: Each finding includes fix recommendation

- **WHEN** a finding is recorded
- **THEN** it SHALL include a concrete, actionable recommendation for remediation

### Requirement: Prioritized task backlog produced

The system SHALL group related findings into themed task groups, rank them by severity × impact, and produce a prioritized backlog suitable for follow-on OpenSpec changes.

#### Scenario: Findings are grouped by theme

- **WHEN** findings are cataloged
- **THEN** related findings SHALL be grouped under thematic categories (e.g., "component architecture", "state management", "typescript strictness", "accessibility")

#### Scenario: Groups are ranked by priority

- **WHEN** groups are formed
- **THEN** groups containing `critical` findings SHALL appear before `should` and `could` groups
