# QA Validation Tasks — async-refresh-polling

**Generated:** 2026-05-11 (updated post-oracle v2 review)  
**Source specs:** async-apartment-refresh, frontend-api-layer  
**MCP tools:** Chrome DevTools (desktop only)  
**Environment note:** QA-07 requires Docker (`docker compose restart backend`).

---

## QA-01: Refresh returns immediately (no blocking)

| #   | Task                                                         | MCP Tools                                  | Source Spec                | Expected Result                                                     | Actual | Verdict |
| --- | ------------------------------------------------------------ | ------------------------------------------ | -------------------------- | ------------------------------------------------------------------- | ------ | ------- |
| 1.1 | Navigate to app, click Edit on apartment, click Refresh      | navigate_page, click, take_snapshot        | async-apartment-refresh R1 | "Refreshing…" toast appears within 1s                               |        |         |
| 1.2 | Verify no spinner blocks UI during refresh                   | take_snapshot, click                       | async-apartment-refresh R1 | User can interact with other elements (search, sort, add apartment) |        |         |
| 1.3 | Check network: POST /api/apartments/{id}/refresh returns 202 | list_network_requests, get_network_request | async-apartment-refresh R1 | Status 202, body `{ data: { accepted: true } }`                     |        |         |

## QA-02: Lightweight status endpoint

| #   | Task                                         | MCP Tools             | Source Spec                | Expected Result                                                             | Actual | Verdict |
| --- | -------------------------------------------- | --------------------- | -------------------------- | --------------------------------------------------------------------------- | ------ | ------- |
| 2.1 | Check network: polling uses /status endpoint | list_network_requests | async-apartment-refresh R4 | Requests to `GET /api/apartments/{id}/status`, not `/api/apartments/{id}`   |        |         |
| 2.2 | Verify status response is lightweight        | get_network_request   | async-apartment-refresh R4 | Response contains only `{ id, refresh_status }`, no scoring/computed fields |        |         |

## QA-03: Polling completes with success

| #   | Task                                                              | MCP Tools             | Source Spec                | Expected Result                                                 | Actual | Verdict |
| --- | ----------------------------------------------------------------- | --------------------- | -------------------------- | --------------------------------------------------------------- | ------ | ------- |
| 3.1 | After triggering refresh, wait for completion toast               | wait_for              | async-apartment-refresh R5 | "Refresh complete" toast or apartment data reloads              |        |         |
| 3.2 | Verify apartment data updated (scores/computed fields may change) | take_snapshot         | async-apartment-refresh R5 | Apartment card shows updated transit/commute values             |        |         |
| 3.3 | Verify polling stops after completion (no more /status requests)  | list_network_requests | async-apartment-refresh R5 | No further polling requests after status changes to `completed` |        |         |

## QA-04: Loading state visible

| #   | Task                                                         | MCP Tools                      | Source Spec                | Expected Result                                                                | Actual | Verdict |
| --- | ------------------------------------------------------------ | ------------------------------ | -------------------------- | ------------------------------------------------------------------------------ | ------ | ------- |
| 4.1 | During refresh, check apartment card/row shows pending state | take_snapshot, take_screenshot | async-apartment-refresh R6 | Apartment row/card shows "Refreshing…" indicator (from optimistic local state) |        |         |
| 4.2 | After completion, loading state disappears                   | wait_for, take_snapshot        | async-apartment-refresh R6 | Loading indicator removed; normal data displayed                               |        |         |

## QA-05: Duplicate refresh rejected

| #   | Task                                                         | MCP Tools                                  | Source Spec                | Expected Result                                                        | Actual | Verdict |
| --- | ------------------------------------------------------------ | ------------------------------------------ | -------------------------- | ---------------------------------------------------------------------- | ------ | ------- |
| 5.1 | Trigger refresh then quickly trigger again on same apartment | click, take_snapshot                       | async-apartment-refresh R7 | Second attempt shows warning or is prevented                           |        |         |
| 5.2 | Check network for 409 response                               | list_network_requests, get_network_request | async-apartment-refresh R7 | POST returns 409, body `{ data: { accepted: false, conflict: true } }` |        |         |

## QA-06: Polling cleanup on navigation

| #   | Task                                          | MCP Tools             | Source Spec                | Expected Result                                                        | Actual | Verdict |
| --- | --------------------------------------------- | --------------------- | -------------------------- | ---------------------------------------------------------------------- | ------ | ------- |
| 6.1 | Trigger refresh, immediately close Edit sheet | click, take_snapshot  | async-apartment-refresh R5 | No orphaned polling requests continue after sheet closes               |        |         |
| 6.2 | Verify no console errors after unmount        | list_console_messages | async-apartment-refresh R5 | No uncaught errors or AbortError warnings (AbortError caught silently) |        |         |

## QA-07: Server restart clears stale pending (requires Docker)

| #   | Task                                                                                     | MCP Tools            | Source Spec                | Expected Result                                                 | Actual | Verdict |
| --- | ---------------------------------------------------------------------------------------- | -------------------- | -------------------------- | --------------------------------------------------------------- | ------ | ------- |
| 7.1 | Trigger refresh, kill backend mid-refresh, restart with `docker compose restart backend` | bash                 | async-apartment-refresh R8 | After restart, apartment status is `idle` (not stuck `pending`) |        |         |
| 7.2 | Verify apartment can be refreshed again after restart                                    | click, wait_for      | async-apartment-refresh R8 | Refresh works normally after unstuck                            |        |         |
| 7.3 | Check backend logs for stale pending reset count                                         | bash (`docker logs`) | async-apartment-refresh R8 | Log message shows how many apartments were reset                |        |         |
