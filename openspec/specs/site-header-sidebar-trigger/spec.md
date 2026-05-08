# site-header-sidebar-trigger Specification

## Purpose
UX audit improvement: Add a SidebarTrigger button and vertical separator to the SiteHeader so users can toggle the sidebar between icon and expanded modes.

## Requirements

### Requirement: SiteHeader SHALL include a SidebarTrigger button

The SiteHeader component SHALL render a SidebarTrigger button that toggles the sidebar between collapsed icon mode and expanded mode. The trigger SHALL be positioned before the page title with a visual separator.

#### Scenario: SidebarTrigger renders in SiteHeader

- **WHEN** the app is rendered
- **THEN** a SidebarTrigger button SHALL be visible in the SiteHeader
- **AND** the button SHALL be positioned at the left of the header content area

#### Scenario: SidebarTrigger toggles sidebar

- **WHEN** user clicks the SidebarTrigger button
- **THEN** the sidebar SHALL toggle between collapsed icon mode and expanded mode
- **AND** the toggle SHALL use the built-in SidebarProvider state management

### Requirement: SidebarTrigger SHALL be visually separated from the title

A vertical Separator SHALL render between the SidebarTrigger button and the page title to visually distinguish the navigation control from the content title.

#### Scenario: Separator renders between trigger and title

- **WHEN** SiteHeader renders
- **THEN** a vertical Separator (`orientation="vertical"`, height ~24px) SHALL appear between the SidebarTrigger and the title block
- **AND** the separator SHALL use muted styling

### Requirement: Existing header content SHALL retain its typography and spacing

The page title SHALL retain its current styling (`font-medium text-base`) and the subtitle SHALL retain `text-muted-foreground text-xs`. The flex row containing SidebarTrigger, Separator, and the title block SHALL use `gap-1 sm:gap-2` to allow natural compaction at narrower viewports without text truncation.

#### Scenario: Title and count display as before

- **WHEN** SiteHeader renders with `totalListings=42`
- **THEN** the title SHALL read "Apartment search" with `font-medium text-base` styling
- **AND** the subtitle SHALL read "42 listings" with `text-muted-foreground text-xs` styling
- **AND** the flex row SHALL use responsive gap spacing (`gap-1 sm:gap-2`)
