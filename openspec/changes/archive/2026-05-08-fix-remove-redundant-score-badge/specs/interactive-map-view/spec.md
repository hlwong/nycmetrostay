# interactive-map-view Delta Spec

## REMOVED Requirements

### Requirement: Score badge renders as map surface overlay

**Reason:** Score appears in 4 places when an apartment is selected: pin dial (colored circle), map popup Badge, DataTable score column, and map overlay badge. The overlay badge and popup badge are redundant — removing both eliminates visual clutter without losing information.

**Migration:** Score remains visible via pin dial (colored circle on each pin) and DataTable score column. No overlay badge on the map surface. No score Badge in the popup. Transit info in the popup stays.
