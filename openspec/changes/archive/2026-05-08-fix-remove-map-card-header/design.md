## Context

CardHeader block in MapViewport was supposed to be removed in fix-ui-layout-spacing but was left intact. Remove it now.

## Decisions

### D1: Remove CardHeader block

Lines 517-522: CardHeader with title "Map viewport" + subtitle "Interactive map view". Remove the block and its imports. The map content (CardContent with Leaflet container) remains — it already fills the available space.
