## 1. React 19: useContext → use()

- [ ] 1.1 `sidebar.tsx:46` — `useContext(SidebarContext)` → `use(SidebarContext)`; remove `useContext` import, add `use` from 'react'
- [ ] 1.2 `toggle-group.tsx:63` — `useContext(ToggleGroupContext)` → `use(ToggleGroupContext)`
- [ ] 1.3 `map.tsx:240,261,973` — all `useContext(...)` → `use(...)`; remove `useContext` import

## 2. Cascading setState → useReducer

- [ ] 2.1 `ScoringConfigPanel.tsx:47` — consolidate 3 setState in useEffect into useReducer
- [ ] 2.2 `MapViewport.tsx:343` — consolidate cascading state updates into useReducer
- [ ] 2.3 `place-autocomplete.tsx:182` — consolidate fetch + state sync into useReducer

## 3. Derived useState → useMemo

- [ ] 3.1 `sidebar.tsx:72` — `useState(defaultOpen)` → `useMemo(() => computeOpen(defaultOpen))`
- [ ] 3.2 `MapViewport.tsx` — ensure `poiRadiusTier` recalculates when `currentZoom` changes (useMemo or useEffect sync)
- [ ] 3.3 `place-autocomplete.tsx:264` — derived state from props → useMemo

## 4. Format, type-check, verify

- [ ] 4.1 Run `npx biome check --write src/` in `frontend-v2/`
- [ ] 4.2 Run `npx tsc --noEmit` in `frontend-v2/`
- [ ] 4.3 Run `npx vitest run`
- [ ] 4.4 Run react-doctor scan — verify score improved from 80
