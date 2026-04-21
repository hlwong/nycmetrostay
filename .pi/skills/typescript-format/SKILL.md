---
name: typescript-format
description: Run Prettier on TypeScript/JavaScript files after editing. Use whenever you have finished modifying .ts, .tsx, .js, or .jsx files to ensure consistent formatting and style.
license: MIT
compatibility: Requires Node.js with npx available; Prettier will be auto-installed via npx if not present locally.
---

Run `prettier` on all modified TypeScript/JavaScript files before finalizing any changes.

## When to Use

After every edit that modifies `.ts`, `.tsx`, `.js`, or `.jsx` files — whether adding new code, refactoring, or fixing bugs. Always format before committing.

## Steps

1. **Identify changed TS/JS files**

   Run:
   ```bash
   git diff --name-only | grep -E '\.(ts|tsx|js|jsx)$'
   ```

2. **Format with Prettier**

   For each file, run (from the project root or frontend directory):
   ```bash
   npx prettier --write <file>
   ```

   Or for all TS/JS files in the frontend at once:
   ```bash
   cd frontend && find src -name '*.{ts,tsx}' -exec npx --yes prettier --write {} +
   ```

3. **Check for formatting changes**

   Run `git diff` to verify what changed. If there are unexpected diffs, review them before proceeding.

4. **(Optional) Check with ESLint**

   If an ESLint config exists:
   ```bash
   cd frontend && npx eslint src/ --fix 2>&1 | head -30
   ```

   Report any issues found. Note: ESLint warnings are informational — fix only if they indicate real problems or linting is enforced in CI.

5. **Stage formatted changes**

   If formatting altered files, stage them alongside your code changes:
   ```bash
   git add <formatted-files>
   ```

## Guardrails

- Always run `prettier --write` (in-place) rather than just checking — the goal is to fix formatting automatically.
- Do NOT use TypeScript's built-in formatter alone — Prettier handles JSX/TSX consistently with ESLint rules.
- If a file has intentional non-standard formatting that Prettier would break, document why and skip it.
- Report what was formatted so the user knows the extent of changes.
- Run from the `frontend/` directory where `package.json` lives, or use absolute paths to avoid module resolution issues.
