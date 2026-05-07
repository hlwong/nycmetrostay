## ADDED Requirements

### Requirement: Sidebar SHALL use collapsible icon mode

The application sidebar SHALL use the shadcn sidebar-07 pattern with `collapsible="icon"`. In collapsed state, the sidebar SHALL show only icon buttons (approximately 48px wide). On hover or focus, the sidebar SHALL expand to show both icons and labels.

#### Scenario: Sidebar collapses to icon-only mode
- **WHEN** the application loads
- **THEN** the sidebar renders in collapsed icon mode at approximately 48px width
- **THEN** sidebar entries display only icons without text labels

#### Scenario: Hovering sidebar expands to show labels
- **WHEN** a user hovers over the collapsed sidebar
- **THEN** the sidebar expands to full width showing icons with text labels
- **THEN** the sidebar collapses back to icon mode when the cursor leaves

### Requirement: Sidebar SHALL contain exactly two navigation entries

The sidebar SHALL display exactly two entries: a "Filters" entry and a "Scoring" entry. Each entry SHALL use a `SidebarMenuButton` with an icon and, when expanded, a visible label.

#### Scenario: Filters entry is visible
- **WHEN** the sidebar is expanded (hovered or focused)
- **THEN** a "Filters" entry is visible with a filter icon and label text
- **THEN** clicking the entry opens the FilterPopover

#### Scenario: Scoring entry is visible
- **WHEN** the sidebar is expanded (hovered or focused)
- **THEN** a "Scoring" entry is visible with a sliders icon and label text
- **THEN** clicking the entry opens the ScoringPopover

### Requirement: Sidebar footer content SHALL be removed

The current sidebar footer section (branding, "Powered by", help text) SHALL be removed. In icon mode, there is no natural placement for footer content, and it provides low value for the user.

#### Scenario: No footer content in collapsed sidebar
- **WHEN** the sidebar renders in icon mode
- **THEN** no footer text, branding, or help content is visible below the two navigation entries

#### Scenario: No footer content in expanded sidebar
- **WHEN** the sidebar is expanded on hover or focus
- **THEN** no footer text, branding, or help content is visible
- **THEN** only the Filters and Scoring entries are displayed
