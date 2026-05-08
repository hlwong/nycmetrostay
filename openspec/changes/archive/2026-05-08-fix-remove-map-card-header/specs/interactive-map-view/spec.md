# interactive-map-view Delta Spec

## REMOVED Requirements

### Requirement: MapViewport SHALL render without Card wrapper or decorative header

**Reason:** The CardHeader block ("Map viewport" title + "Interactive map view" subtitle) was left intact after `fix-ui-layout-spacing` — a regression. This decorative header wastes vertical space and provides no functional value. All content the user needs is already visible on the map surface.

**Migration:** Map content fills the panel without a CardHeader. Map controls (zoom, fullscreen, recenter) remain as overlays. No title or subtitle replaces the CardHeader.
