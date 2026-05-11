# QA Validation Tasks — async-refresh-polling

**Generated:** 2026-05-11  
**Source specs:** async-apartment-refresh, frontend-api-layer  
**MCP tools:** Chrome DevTools (desktop only)

---

## QA-01: Refresh returns immediately (no blocking)

| #   | Task                                                         | MCP Tools                                  | Source Spec                | Expected Result                                                  | Actual | Verdict |
| --- | ------------------------------------------------------------ | ------------------------------------------ | -------------------------- | ---------------------------------------------------------------- | ------ | ------- |
| 1.1 | Navigate to app, click Edit on apartment, click Refresh      | navigate_page, click, take_snapshot        | async-apartment-refresh T1 | "Refreshing…" toast appears within 1s                            |        |         |
| 1.2 | Verify no spinner blocks the UI during refresh               | take_snapshot                              | async-apartment-refresh T1 | User can still interact with other elements (search, sort, etc.) |        |         |
| 1.3 | Check network: POST /api/apartments/{id}/refresh returns 202 | list_network_requests, get_network_request | async-apartment-refresh T1 | Response status is 202 Accepted                                  |        |         |

## QA-02: Polling completes with success

| #   | Task                                                               | MCP Tools     | Source Spec                | Expected Result                                            | Actual | Verdict |
| --- | ------------------------------------------------------------------ | ------------- | -------------------------- | ---------------------------------------------------------- | ------ | ------- |
| 2.1 | After triggering refresh, wait for completion toast                | wait_for      | async-apartment-refresh T2 | "Refresh complete" or apartment card updates with new data |        |         |
| 2.2 | Verify apartment data reloaded (scores/computed fields may change) | take_snapshot | async-apartment-refresh T2 | Apartment card shows updated transit/commute values        |        |         |

## QA-03: Loading state visible

| #   | Task                                                     | MCP Tools                      | Source Spec                | Expected Result                                             | Actual | Verdict |
| --- | -------------------------------------------------------- | ------------------------------ | -------------------------- | ----------------------------------------------------------- | ------ | ------- |
| 3.1 | During refresh, check apartment card shows pending state | take_snapshot, take_screenshot | async-apartment-refresh T4 | Apartment row/card shows "Refreshing…" or loading indicator |        |         |
| 3.2 | After completion, loading state disappears               | wait_for, take_snapshot        | async-apartment-refresh T4 | Loading indicator removed; normal data displayed            |        |         |

## QA-04: Duplicate refresh rejected

| #   | Task                                                         | MCP Tools             | Source Spec                | Expected Result                             | Actual | Verdict |
| --- | ------------------------------------------------------------ | --------------------- | -------------------------- | ------------------------------------------- | ------ | ------- |
| 4.1 | Trigger refresh then quickly trigger again on same apartment | click, take_snapshot  | async-apartment-refresh T5 | Second attempt shows warning or is disabled |        |         |
| 4.2 | Check network for 409 response                               | list_network_requests | async-apartment-refresh T5 | POST returns 409 Conflict                   |        |         |
