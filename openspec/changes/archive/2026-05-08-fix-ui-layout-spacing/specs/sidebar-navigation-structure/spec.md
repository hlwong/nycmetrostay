# sidebar-navigation-structure Delta Spec

## MODIFIED Requirements

### Requirement: Sidebar SHALL have a footer area for workspace status

The AppSidebar SHALL include a SidebarFooter containing the workspace status information that was previously in SectionCards. The footer SHALL show the workspace mode (e.g., "Cache-first") and status badge (e.g., "Active") when the sidebar is expanded. When the sidebar is collapsed to icon-only mode, the entire footer content SHALL be hidden — no text, badge, or indicator SHALL remain visible.

#### Scenario: Sidebar footer displays workspace status when expanded

- **WHEN** the sidebar is in expanded state
- **THEN** a SidebarFooter SHALL display the workspace status text and badge
- **AND** the status SHALL be read from a `workspaceStatus` prop

#### Scenario: Sidebar footer is fully hidden when collapsed

- **WHEN** the sidebar is in collapsed icon mode
- **THEN** the SidebarFooter SHALL be hidden entirely
- **AND** no status text or badge SHALL be visible
- **AND** no orphaned pill or indicator SHALL remain
