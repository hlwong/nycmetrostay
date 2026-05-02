## ADDED Requirements

### Requirement: Refresh failures display visible error state

When a refresh operation fails (network error, backend unavailable, or API returns non-200), the system SHALL display a visible error message to the user instead of reporting success. The error message shall indicate what failed and offer a retry option.

#### Scenario: Single apartment refresh fails
- **WHEN** the user clicks "Refresh" on a single apartment and the backend returns an error or is unreachable
- **THEN** a flash banner displays "Failed to refresh apartment at [address]. Tap to retry." with a clickable retry button

#### Scenario: Batch refresh partially fails
- **WHEN** the user initiates batch refresh (selected apartments or all visible) and some but not all succeed
- **THEN** a flash message shows partial results: "Refreshed X of Y apartments. [Z] failed — tap to retry." with a clickable retry button for failed items

#### Scenario: Batch refresh fully fails
- **WHEN** the user initiates batch refresh and all operations fail
- **THEN** a flash banner displays "Failed to refresh any apartment. Tap to retry." with a clickable retry button

### Requirement: Save failures display visible error state

When an apartment save operation fails, the system SHALL display a visible error message to the user instead of silently failing or reporting success. The save button shall return to its non-busy state so the user can attempt again.

#### Scenario: Add apartment save fails
- **WHEN** the user clicks "Add apartment" in the drawer and the backend returns an error
- **THEN** a flash banner displays "Failed to add apartment. Please try again." and the drawer remains open with the draft data intact

#### Scenario: Edit apartment save fails
- **WHEN** the user clicks "Save changes" in the drawer and the backend returns an error
- **THEN** a flash banner displays "Failed to update apartment. Please try again." and the drawer remains open with the draft data intact

### Requirement: Error state persists until dismissed or resolved

Error messages SHALL remain visible until the user explicitly dismisses them (by clicking elsewhere) or the operation succeeds on retry. Errors shall not auto-dismiss after a timeout.

#### Scenario: User dismisses error by clicking away
- **WHEN** an error flash banner is displayed and the user clicks anywhere outside it
- **THEN** the error message is dismissed

#### Scenario: Retry succeeds clears error
- **WHEN** an error state is active and the user retries the operation successfully
- **THEN** the error message is cleared and a success confirmation is shown instead
