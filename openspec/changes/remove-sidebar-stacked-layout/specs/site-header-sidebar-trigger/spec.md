# site-header-sidebar-trigger Specification (Delta)

## REMOVED Requirements

### Requirement: SiteHeader SHALL include a SidebarTrigger button

**Reason**: Sidebar removed — no sidebar to toggle. SidebarTrigger button and its associated Separator are no longer needed.

**Migration**: Remove `<SidebarTrigger>` and `<Separator>` from `SiteHeader`. Title and count display unchanged.

### Requirement: SidebarTrigger SHALL be visually separated from the title

**Reason**: Removed along with SidebarTrigger.

**Migration**: No action needed. Separator removed with trigger.

### Requirement: Existing header content SHALL retain its typography and spacing

**Reason**: This requirement remains valid. Title and count typography are preserved. Only the SidebarTrigger and Separator are removed from the flex row.

**Migration**: Header content styling unchanged.
