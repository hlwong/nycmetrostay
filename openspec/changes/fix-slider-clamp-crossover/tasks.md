# Tasks — fix-slider-clamp-crossover

## 1. Fix `clampRange()` in slider component

- [ ] Replace the broken `clampRange()` logic in `frontend-v2/src/components/ui/slider.tsx` with two independent checks:
  1. `if (clampedFirst > clampedSecond)` → swap to `[clampedSecond, clampedFirst]`
  2. `if (clampedSecond - clampedFirst < step)` → push second forward to `[clampedFirst, clampedFirst + step]`
- [ ] Verify no TypeScript errors: `npx tsc --noEmit` in `frontend-v2/`

## 2. Add spec requirement

- [ ] Create `openspec/specs/frontend-v2-ui-controls/spec.md` with slider crossover and minimum-gap requirements
- [ ] Register the new spec capability (`frontend-v2-ui-controls`) in `openspec/changes/fix-slider-clamp-crossover/proposal.md`

## 3. Verify

- [ ] Run `frontend-v2` dev server and test:
  - Drag left thumb past right thumb — should swap, not jump both thumbs
  - Drag thumbs within one step — right thumb should stay ≥ left + step
- [ ] Run `npx tsc --noEmit` — no errors
- [ ] Run `npx biome check --write src/components/ui/slider.tsx` — clean

### Hard Requirements (must all pass before archiving)
- [ ] V.1 Run `cd frontend-v2 && npm run build` — verify no TypeScript errors.
- [ ] V.2 Run `rtk openspec validate --type change fix-slider-clamp-crossover` — spec requirements must pass.
- [ ] V.3 Execute **all** QA validation tasks in [`qa-validation-tasks.md`](qa-validation-tasks.md) (6 scenarios across 3 phases). **No task may be skipped without documented justification.** UX interaction testing is a hard requirement per QA-validation-template.md.

## 4. Commit

- [ ] `fix(frontend): clamp slider thumbs to prevent crossover and enforce minimum gap`
- [ ] Add `openspec/changes/fix-slider-clamp-crossover/` to commit
- [ ] Update `TODO.md` with shipped reference

## 5. Archive

- [ ] Archive the change via OpenSpec workflow after commit
