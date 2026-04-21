---
name: openspec-diff
description: Check spec-vs-implementation drift before committing. Use when you've finished implementing changes and want to verify that the code matches OpenSpec requirements. Acts as a lightweight pre-commit guard for the OpenSpec workflow.
license: MIT
compatibility: Requires git and an OpenSpec-aware editor (pi). Uses heuristics to match spec language against actual code — not fully automated, best used interactively.
---

Verify that implemented code matches OpenSpec requirements before committing. This is a lightweight pre-commit guard — it uses pattern matching and semantic inspection rather than exhaustive validation.

## When to Use

- After implementing tasks from an OpenSpec change (use with `openspec-apply-change`)
- Before committing changes that touch scoring, API contracts, or frontend types
- When you want to double-check spec compliance before archiving a change
- During gap analysis sessions to verify fixes against original specs

## Steps

### 1. Identify active OpenSpec changes

```bash
cd /Users/henry.wong/Projects/NYCMetroStay
find openspec/changes -name '.openspec.yaml' | grep -v archive | xargs grep -l 'schema:'
```

List the change names and their spec directories:
```
clarify-poi-cache-contracts → specs/route-based-location-scoring/, specs/location-refresh-invalidation/, specs/stable-location-display-context/
sync-frontend-types-with-backend → specs/frontend-type-sync/
define-neighborhood-convenience-scoring → specs/apartment-comparison-workbench/
test-store-persistence → specs/store-persistence/
```

### 2. Extract requirements from spec files

For each active change, read the `spec.md` files and extract `Requirement:` lines:

```bash
# Example: find all requirement headers in a spec
grep -n "^### Requirement:" openspec/changes/<change-name>/specs/*/*.md
```

Each requirement has:
- A **requirement statement** (the text after "SHALL"/"MUST")
- Optional **scenarios** under `#### Scenario:`

### 3. Check implementation against requirements

For each requirement, verify the corresponding code exists. Common patterns:

| Spec keyword | Where to look | What to check |
|---|---|---|
| "SHALL declare" in frontend types | `frontend/src/types.ts` | Interface properties exist with correct types |
| "SHALL clamp" or range bounds | Backend scoring files | Clamp logic present (e.g., `-20, 20`) |
| "SHALL display" fields | Frontend components | JSX/rendering includes the field |
| "SHALL match" between layers | Both `types.ts` and backend models | Field names/types align |
| "SHALL normalize" scoring | Backend scoring logic | Normalization formula present |
| Scenario test existence | Test files | Corresponding test exists |

### 4. Report findings

Summarize in this format:

```
## Spec vs Implementation Check

**Change:** clarify-poi-cache-contracts
✅ PASS — "SHALL use route-based scoring" → providers.go has route-based calls
✅ PASS — "SHALL fallback to haversine" → providers.go has haversine fallback path
⚠️  WARN — "SHALL invalidate cache on location change" → no explicit invalidation logic found (verify if implicit via TTL)

**Change:** sync-frontend-types-with-backend  
✅ PASS — "SHALL declare rent as number" → types.ts has `rent: number`
✅ PASS — "formatCurrency(0) returns Unknown" → api.ts formatCurrency() handles 0
```

### 5. Flag issues for review

For each warning or failure, provide:
- The spec requirement text
- What was found in the code (or absence thereof)
- Whether it's likely a real gap or false positive

## Guardrails

- This skill uses **heuristic matching**, not exhaustive verification. It flags potential gaps but doesn't prove compliance.
- Do NOT modify code based on this check alone — flag issues and let the user decide.
- Focus on "SHALL" / "MUST" requirements (hard requirements), not "SHOULD" or "MAY".
- If a spec requirement references a file that has been refactored, note the mismatch but don't assume non-compliance.
- Always run `go test ./...` and `npm test -- --run` after any changes suggested by this check.
