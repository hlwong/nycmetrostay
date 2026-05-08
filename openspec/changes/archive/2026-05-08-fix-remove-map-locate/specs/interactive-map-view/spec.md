# interactive-map-view Delta Spec

## REMOVED Requirements

### Requirement: Map SHALL provide zoom and locate controls

**Reason:** MapLocateControl (GPS-based locate) is not useful for apartment search — physical user location is irrelevant. The Recenter button (bottom-left) already provides re-centering on the selected apartment, which is the relevant navigation behavior. Zoom ± and fullscreen controls remain.

**Migration:** Zoom ± (top-left), Fullscreen (top-right), and Recenter (bottom-left) controls remain. No GPS-based locate functionality replaces MapLocateControl — users re-center via the Recenter button or by selecting an apartment.
