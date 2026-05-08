# section-cards-grid Delta Spec

## REMOVED Requirements

### Requirement: Metrics display as individual cards in a responsive grid

**Reason**: SectionCards panel removed entirely to reclaim ~390px vertical space. Metrics move to compact inline badges in the DataTable toolbar.

**Migration**: Aggregate metrics (total listings, median rent, best score, selected apartment) render as `Badge` components in the DataTable action bar area. No dedicated card grid remains.

### Requirement: Each metric card SHALL display label, value, and description

**Reason**: Replaced by compact DataTable toolbar badges that show value only (label implied by badge color/variant). Full descriptions are no longer displayed inline — they were never read after first load.

**Migration**: Users understand metrics from context (listing count is already duplicated in header + DataTable badge; score context is the DataTable score column; median rent is self-evident). No replacement for card footer descriptions.

### Requirement: Selected apartment card SHALL handle empty state

**Reason**: Selected apartment display moves to DataTable prop-driven context (row highlighting persists) and is no longer a standalone card.

**Migration**: Selected apartment is visually indicated by row highlighting in DataTable and map pin selection. No separate card needed.

### Requirement: Each metric card SHALL have a subtle gradient background

**Reason**: Card components with gradient backgrounds are removed entirely.

**Migration**: No gradient backgrounds needed — metric badges use standard Badge variant styling.

### Requirement: Workspace status SHALL NOT appear in SectionCards

**Reason**: SectionCards component is removed entirely. Workspace status was already relocated to sidebar footer.

**Migration**: Workspace status remains in sidebar footer. No action needed.
