## 0. Delivery gates

- [x] 0.1 Keep the current shell layout intact.
- [x] 0.2 Keep the current compare surface intact and separate.
- [x] 0.3 Keep map viewport and POI interaction out of scope for this change.

## UX pressure test

- [x] 0.4 Make sure the slide-over feels like part of the workspace, not a blocking modal.
- [x] 0.5 Make sure create vs edit is obvious at a glance.
- [x] 0.6 Make sure the current browsing context stays visible and usable while the slide-over is open.
- [x] 0.7 Make sure the compare surface still feels separate and familiar.
- [x] 0.8 Make sure closing the slide-over returns the user to the same place when possible.

## 1. Workspace Slide-Over

- [x] 1.1 Open a workspace slide-over for apartment create/edit workflows.
- [x] 1.2 Open the slide-over in `create` mode from Add apartment.
- [x] 1.3 Open the slide-over in `edit` mode from the selected apartment.
- [x] 1.4 Make the active mode obvious in the title and primary action.
- [x] 1.5 Keep the current selection and compare context unchanged when the slide-over opens and closes.
- [x] 1.6 Return focus to where the user came from when possible.

## 2. Form behavior

- [x] 2.1 In `create` mode, require `address` and keep the other fields optional.
- [x] 2.2 In `edit` mode, show the selected apartment values.
- [x] 2.3 Save changes back into the current apartment list without disturbing unrelated workspace state.
- [x] 2.4 Keep unknown or empty values explicit instead of collapsing them into misleading defaults.
- [x] 2.5 Use clear save/cancel copy so the slide-over feels like part of the workspace, not a separate modal product.

## 3. Regression coverage

- [x] 3.1 Add tests for opening the slide-over in create mode from Add apartment.
- [x] 3.2 Add tests for opening the slide-over in edit mode from the selected apartment.
- [x] 3.3 Add tests that saving create mode inserts a new apartment and keeps the current workspace intact.
- [x] 3.4 Add tests that saving edit mode updates the selected apartment without disturbing compare state.
- [x] 3.5 Add tests for cancel/close behavior and focus return where practical.

## 4. Verify

- [x] 4.1 Run `cd frontend-v2 && npm test`.
- [x] 4.2 Run `cd frontend-v2 && npm run build`.
- [x] 4.3 Run `rtk openspec validate --type change workspace-slide-over`.
