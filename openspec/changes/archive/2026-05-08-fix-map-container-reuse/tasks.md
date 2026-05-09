## 1. Fix isNarrowLayout race condition

- [ ] 1.1 In `App.tsx`, change `useState(false)` to `useState(() => typeof window !== 'undefined' && window.innerWidth < 768)` for `isNarrowLayout`

## 2. Format, type-check, verify

- [ ] 2.1 Run `npx biome check --write src/` in `frontend-v2/`
- [ ] 2.2 Run `npx tsc --noEmit` in `frontend-v2/`
- [ ] 2.3 Run `npx vitest run`
- [ ] 2.4 Verify on `localhost:5173`: no "Map container reused" error, layout switches correctly on resize
