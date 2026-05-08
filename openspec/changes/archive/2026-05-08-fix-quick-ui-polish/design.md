## Context

Two single-line fixes. No architectural decisions needed.

## Decisions

### D1: POI legend → bottom-right

Move one CSS class from `left-3` to `right-3`. Bottom-right has no competing controls (Locate was removed). Bottom-left has Recenter. No overlap of any kind.

### D2: Remove rent badge from sheet header

The rent value is already displayed in the form fields below the header. The badge is redundant decoration.
