# sidebar-navigation-structure Specification (Delta)

## REMOVED Requirements

### Requirement: Sidebar SHALL have a header area with app branding

**Reason**: Sidebar removed entirely. App branding is now in the `SiteHeader`.

**Migration**: No action needed. Header handles branding.

### Requirement: Sidebar menu items SHALL be grouped with a label

**Reason**: Sidebar removed. Filter and Scoring controls moved to inline filter bar and popovers.

**Migration**: No action needed. Controls accessible from filter bar.

### Requirement: Sidebar SHALL have a footer area for workspace status

**Reason**: Cache status badge removed — internal concern, not user-facing.

**Migration**: No action needed.

### Requirement: Existing popover behavior SHALL remain unchanged

**Reason**: Sidebar removed. Popovers now triggered from filter bar buttons instead of sidebar menu items.

**Migration**: Filter and Scoring popovers open from filter bar buttons with same content and behavior.
