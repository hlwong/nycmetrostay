---
name: go-compile
description: Build the Go backend and verify compilation succeeds with no errors or warnings. Use before committing changes to ensure all code compiles cleanly. Acts as a gatekeeper between editing and testing.
license: MIT
compatibility: Requires a Go toolchain installed in PATH (Go 1.21+).
---

Run `go build ./...` on the backend to verify everything compiles cleanly before committing or running tests.

## When to Use

- After any edit that modifies `.go` files, especially scoring logic, API handlers, models, or integrations
- Before running `go test` — if it doesn't compile, tests can't run
- After pulling changes from another branch to verify the working tree is consistent
- Before creating a commit (as a final gate)

## Steps

1. **Navigate to backend directory**

   ```bash
   cd /Users/henry.wong/Projects/NYCMetroStay/backend
   ```

2. **Build all packages**

   Run:
   ```bash
   go build ./...
   ```

   This compiles every package in the module, including test binaries. If any file has a type error, missing import, or undefined reference, it will fail here.

3. **Check for warnings**

   `go build` itself is quiet on success. If there are errors, they appear as:
   ```
   internal/scoring/scoring.go:42:15: cannot use x (type Y) as type Z in assignment
   ```

   For each error:
   - Read the file at the reported line
   - Fix the issue (type mismatch, missing import, etc.)
   - Re-run `go build ./...` until clean

4. **Verify no stale build artifacts**

   If you recently renamed or moved packages:
   ```bash
   go clean -cache
   go build ./...
   ```

5. **Report results**

   Summarize in this format:
   ```
   ✓ Build succeeded — all packages compile cleanly
   ```

   Or on failure:
   ```
   ✗ Build failed (2 errors):
     - internal/scoring/scoring.go:42:15: cannot use X as Y
     - internal/app/server.go:89: undefined: handleSomething
   ```

## Guardrails

- Always run from the `backend/` directory where `go.mod` lives.
- Do NOT skip to tests if compilation fails — fix compile errors first.
- If a build error is in code you didn't touch, report it but don't attempt to fix unrelated issues.
- This skill does NOT run tests — use `go-test` after successful compilation.
