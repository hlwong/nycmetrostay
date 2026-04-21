---
name: go-test
description: Run Go tests and vet after backend edits. Use whenever you have finished modifying .go files to verify correctness before committing. Acts as a companion to golang-format — format first, then test.
license: MIT
compatibility: Requires a Go toolchain installed in PATH.
---

Run Go tests and static analysis on changed packages after editing `.go` files.

## When to Use

After every edit that modifies backend code (`.go` files), especially scoring logic, API handlers, or data layer changes. Always run before committing.

## Steps

1. **Identify affected packages**

   Run:
   ```bash
   cd backend && git diff --name-only | grep '\.go$' | xargs -I{} dirname {} | sort -u
   ```

2. **Run vet (fast static analysis)**

   From the `backend/` directory:
   ```bash
   go vet ./...
   ```

   This catches issues like unreachable code, misformatted Printf args, and nil pointer dereferences — faster than a full test run.

3. **Run tests for affected packages**

   If specific packages changed:
   ```bash
   go test -count=1 ./internal/scoring/... ./internal/app/...
   ```

   Or all backend tests if unsure which package was touched:
   ```bash
   cd backend && go test -count=1 ./...
   ```

4. **Handle failures**

   - If a test fails, report the failing test name and output
   - Do NOT revert code changes — fix only if it's an obvious bug in your edits
   - If a pre-existing test fails (not introduced by your changes), note it but continue

5. **Report results**

   Summarize:
   ```
   ✓ vet passed
   ✓ 4/4 tests passed (scoring, app)
   ```

## Guardrails

- Always use `-count=1` to bypass the test cache — ensures freshly compiled code is tested.
- Run from the `backend/` directory where `go.mod` lives.
- Do NOT add new tests unless explicitly asked — only run existing ones.
- If a test flaps (fails intermittently), note it but do not retry more than once.
