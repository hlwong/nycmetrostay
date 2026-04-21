---
name: typescript-test
description: Run TypeScript type checking and Vitest tests after frontend edits. Use whenever you have finished modifying .ts, .tsx, .js, or .jsx files to verify correctness before committing. Acts as a companion to typescript-format — format first, then check types and run tests.
license: MIT
compatibility: Requires Node.js (v18+) with pnpm/npm/yarn available; vitest installed in frontend/package.json devDependencies.
---

Run TypeScript type checking and Vitest tests on changed frontend files after editing `.ts`, `.tsx`, `.js`, or `.jsx` files.

## When to Use

After every edit that modifies frontend code, especially:
- React component changes (App.tsx, components/, hooks/)
- API layer changes (api.ts)
- Data/model changes (types.ts, data.ts, workbench.ts)
- Store/persistence logic changes

Always run before committing.

## Steps

1. **Identify affected files**

   Run:
   ```bash
   cd frontend && git diff --name-only | grep -E '\.(ts|tsx|js|jsx)$'
   ```

2. **Type check with TypeScript compiler**

   From the `frontend/` directory:
   ```bash
   npx tsc --noEmit
   ```

   This catches type mismatches, missing imports, and interface violations — faster than a full test run and catches many bugs before they manifest at runtime.

3. **Run Vitest tests**

   From the `frontend/` directory:
   ```bash
   npm test -- --run
   ```

   Or for a specific test file:
   ```bash
   npx vitest run src/App.test.tsx
   ```

4. **Handle failures**

   - If type checking fails, report the error and location — do NOT skip fixing it
   - If a test fails, report the failing test name and output
   - Do NOT revert code changes — fix only if it's an obvious bug in your edits
   - If a pre-existing test fails (not introduced by your changes), note it but continue

5. **Report results**

   Summarize:
   ```
   ✓ type check passed (0 errors)
   ✓ 6/6 tests passed (App.test.tsx)
   ```

## Guardrails

- Always run from the `frontend/` directory where `package.json` and `tsconfig.json` live.
- Do NOT add new test files unless explicitly asked — only run existing ones.
- If a test flaps (fails intermittently), note it but do not retry more than once.
- The type check (`tsc --noEmit`) is fast (~50ms) and should always be run before tests.
- If `tsconfig.app.json` has strict mode enabled, pay attention to any new warnings — they may indicate real issues.
