## ADDED Requirements

### Requirement: Error banner SHALL be dismissible
When an error occurs and the ErrorBanner is displayed, the user SHALL be able to dismiss it via a close/dismiss button. Dismissing the banner SHALL clear the error state.

#### Scenario: User dismisses error banner
- **WHEN** an error banner is visible showing an error message
- **THEN** a dismiss button is rendered on the banner
- **WHEN** the user clicks the dismiss button
- **THEN** the error banner disappears and the error state is cleared

### Requirement: Duplicate address detection SHALL disable form submission
When the Add/Edit Apartment form detects a duplicate address, the submit button SHALL be disabled until the address is changed to a non-duplicate value. An inline error message SHALL be displayed.

#### Scenario: Duplicate address blocks submission
- **WHEN** a user types an address that already exists in the workspace
- **THEN** inline red error text "That address already exists." is displayed
- **THEN** the submit button is disabled
- **WHEN** the user changes the address to a unique value
- **THEN** the error text clears and the submit button re-enables

### Requirement: Form fields SHALL have placeholder text
All text input and textarea fields in the Add/Edit Apartment form SHALL include placeholder text describing expected input.

#### Scenario: Listing URL has placeholder
- **WHEN** the Add/Edit Apartment form is in edit mode
- **THEN** the "Listing URL" input has placeholder text (e.g., "https://streeteasy.com/...")
- **THEN** the "Detailed Note" textarea has placeholder text (e.g., "Additional details...")
