## ADDED Requirements

### Requirement: Apartment CRUD lifecycle SHALL be managed by a dedicated store hook

The system SHALL provide a `useApartmentStore(faro)` hook that owns the apartment array state, API loading lifecycle, mutation actions, and error management. The hook SHALL NOT manage filter state or derived computations.

#### Scenario: Hook loads apartments from API on mount

- **WHEN** `useApartmentStore` is invoked
- **THEN** it calls `loadApartments()` and sets `apartments` to the result
- **AND** sets `status` to `"loaded"` on success or populates `error` on failure

#### Scenario: saveApartment performs optimistic update with rollback

- **WHEN** a caller invokes `saveApartment({ addressInput: "123 Main St", ... }, true)`
- **THEN** the apartment is optimistically added to the state immediately
- **AND** if the API call fails, the state rolls back to the pre-save snapshot
- **AND** returns `{ success: false, error: "..." }` on failure

#### Scenario: refresh reloads apartments from API

- **WHEN** a caller invokes `refresh()`
- **THEN** `loadApartments()` is called and `apartments` is updated with the latest data
- **AND** existing filter state applied to the new data produces correct derived results

### Requirement: Filter state and derived computations SHALL be managed by a separate hook

The system SHALL provide a `useWorkspaceFilters(apartments: Apartment[])` hook that manages filter state, localStorage persistence, and derived computations (filtering, sorting, median rent). The hook SHALL NOT own apartment mutations or API loading.

#### Scenario: Hook computes filtered and sorted apartments from input

- **WHEN** `useWorkspaceFilters` receives `apartments` and filter state is changed to bedrooms `"1br"`
- **THEN** `derived.visibleApartments` contains only 1-bedroom apartments, sorted by the active sort dimension

#### Scenario: Filter state persists to and restores from localStorage

- **WHEN** `saveFilters()` is called after setting search query to `"midtown"`
- **THEN** the filter state is written to `localStorage` under the `frontend-v2:workspace-filters` key
- **AND** on next mount, the search query restores to `"midtown"`

### Requirement: App component SHALL compose both hooks

The system SHALL wire `useApartmentStore` and `useWorkspaceFilters` together in `App.tsx` such that `useWorkspaceFilters` receives `apartments` from `useApartmentStore`.

#### Scenario: Filter changes do not trigger API reload

- **WHEN** a user changes the search query
- **THEN** only `useWorkspaceFilters` recomputes `derived.visibleApartments`
- **AND** `useApartmentStore` does not reload from API
