# sidebar-navigation-structure Specification

## Purpose
UX audit improvement: Enhance the AppSidebar with a header (branding), group label for navigation items, and footer for workspace status display.

## Requirements

### Requirement: Sidebar SHALL have a header area with app branding

The AppSidebar component SHALL include a SidebarHeader containing app branding (icon and name). The branding SHALL be visible when the sidebar is expanded and hidden (icon-only) when collapsed.

#### Scenario: Sidebar header renders app name when expanded

- **WHEN** the sidebar is in expanded state (hovered or pinned open)
- **THEN** a SidebarHeader SHALL display an icon and "NYCMetroStay" text
- **AND** the branding SHALL be visually distinct from menu items

#### Scenario: Sidebar header shows only icon when collapsed

- **WHEN** the sidebar is in collapsed icon mode
- **THEN** the SidebarHeader SHALL display only the app icon
- **AND** the app name text SHALL be hidden

### Requirement: Sidebar menu items SHALL be grouped with a label

The Filter and Scoring popover triggers SHALL be wrapped in a SidebarGroup with a SidebarGroupLabel providing context. The group label SHALL read "Navigation" or an equivalent descriptive label.

#### Scenario: Sidebar group label visible when expanded

- **WHEN** the sidebar is in expanded state
- **THEN** a group label SHALL appear above the Filter and Scoring menu items
- **AND** the label SHALL use muted typography (text-muted-foreground, text-xs)

#### Scenario: Sidebar group label hidden when collapsed

- **WHEN** the sidebar is in collapsed icon mode
- **THEN** the group label SHALL not be visible
- **AND** only the menu item icons SHALL remain visible

### Requirement: Sidebar SHALL have a footer area for workspace status

The AppSidebar SHALL include a SidebarFooter containing the workspace status information that was previously in SectionCards. The footer SHALL show the workspace mode (e.g., "Cache-first") and status badge (e.g., "Active").

#### Scenario: Sidebar footer displays workspace status when expanded

- **WHEN** the sidebar is in expanded state
- **THEN** a SidebarFooter SHALL display the workspace status text and badge
- **AND** the status SHALL be read from a `workspaceStatus` prop

#### Scenario: Sidebar footer shows badge only when collapsed

- **WHEN** the sidebar is in collapsed icon mode
- **THEN** the SidebarFooter SHALL display only the status badge indicator
- **AND** the text label SHALL be hidden

### Requirement: Existing popover behavior SHALL remain unchanged

The Filter and Scoring popover triggers SHALL continue to open Radix Popover panels on click with the same content, positioning (side="right", align="start"), and sizing (w-[360px], max-h-[80vh]) as before this change.

#### Scenario: Filters popover opens and closes as before

- **WHEN** user clicks the Filters menu button
- **THEN** a popover SHALL open to the right containing the full FilterPopover component
- **AND** clicking outside or pressing Escape SHALL close the popover

#### Scenario: Scoring popover opens and closes as before

- **WHEN** user clicks the Scoring menu button
- **THEN** a popover SHALL open to the right containing the full ScoringConfigPanel component
- **AND** clicking outside or pressing Escape SHALL close the popover
