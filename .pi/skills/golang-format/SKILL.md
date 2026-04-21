---
name: golang-format
description: Run gofmt (and optionally go vet) on Go files after editing. Use whenever you have finished modifying .go files to ensure proper formatting and basic correctness checks.
license: MIT
compatibility: Requires gofmt and go vet from a Go toolchain installed in PATH.
---

Run `gofmt` on all modified Go files before finalizing any changes.

## When to Use

After every edit that modifies `.go` files — whether adding new code, refactoring, or fixing bugs. Always format before committing.

## Steps

1. **Identify changed Go files**

   Run:
   ```bash
   git diff --name-only | grep '\.go$'
   ```

2. **Format with gofmt**

   For each file, run:
   ```bash
   gofmt -w <file>
   ```

   Or for all Go files in the project at once:
   ```bash
   find backend -name '*.go' ! -path '*/vendor/*' -exec gofmt -w {} +
   ```

3. **Check for formatting changes**

   Run `git diff` to verify what changed. If there are unexpected diffs, review them before proceeding.

4. **(Optional) Run go vet**

   For a quick static check:
   ```bash
   go vet ./...
   ```

   Report any issues found. Note: `go vet` warnings are informational — fix only if they indicate real problems.

5. **Stage formatted changes**

   If formatting altered files, stage them alongside your code changes:
   ```bash
   git add <formatted-files>
   ```

## Guardrails

- Always run `gofmt -w` (in-place) rather than just checking — the goal is to fix formatting automatically.
- Do NOT use `goimports` unless explicitly requested — it may reorder imports unexpectedly.
- If a file has intentional non-standard formatting that gofmt would break, document why and skip it.
- Report what was formatted so the user knows the extent of changes.
