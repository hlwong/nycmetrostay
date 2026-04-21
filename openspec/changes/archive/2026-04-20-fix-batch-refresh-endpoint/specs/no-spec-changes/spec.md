## No Spec Changes

This change is a code-only cleanup. It removes dead-code route registration from `server.go` with zero behavioral or requirement changes.

No spec files were created because:
- The original task (from `persist-review-ratings`) was marked complete but never applied to code
- Removing the duplicate endpoint does not alter any user-visible behavior
- No API contracts change — both routes mapped to the same handler
