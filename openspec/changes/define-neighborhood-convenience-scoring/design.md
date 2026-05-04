## Context

The application is now a short-lived personal comparison tool for apartment hunting in the NYC metro area. Discovery happens on external listing sites such as StreetEasy or Zillow, while the application exists to collect promising apartments, enrich them when possible, calculate convenient-to-compare signals, and help two users discuss trade-offs visually.

The technical constraints remain pragmatic: Go backend, React frontend-v2, standalone deployment through Docker Compose, low operational overhead, and careful API spend. The product is desktop-browser-first, with Safari and Chrome as the primary targets. The product can tolerate review steps and partial automation if that keeps costs down and avoids brittle scraping dependencies.

## Goals / Non-Goals

**Goals:**
- Make address-first intake reliable enough that the app remains useful even without successful listing import.
- Support optional listing enrichment from one vendor without turning vendor lookup into a hard dependency.
- Let users configure apartment preferences for price, size, bed or bath count, and building features.
- Provide a formal pre-tour `Search Fit Score` that combines location convenience and apartment-spec fit.
- Show real subway walking access, configurable POI context, and apartment fact fit together in a side-by-side comparison view.
- Keep weaker or noisier location signals visible without letting them dominate ranking.
- Optimize for desktop browser use rather than mobile-responsive parity.

**Non-Goals:**
- Build a listing marketplace or apartment discovery surface.
- Depend on scraping protected consumer listing sites as a core requirement.
- Optimize for long-lived production operations, large-user scale, or enterprise workflows.
- Deliver a mobile-first or small-screen-first user experience.
- Treat all POI categories as equally authoritative or equally important to ranking.
- Resolve every post-tour judgment through automated scoring.

## Decisions

### 1. The app is a personal apartment comparison workbench

The application begins after a user has already found a promising apartment elsewhere. This keeps the product focused on comparison and decision support instead of trying to compete with listing platforms.

Alternative considered: integrate discovery directly into the application.
Why not chosen: it would push the app toward scraping, marketplace search, and operational complexity that do not fit a personal-use tool.

### 2. Address is the canonical identity for apartment intake

Every apartment starts with an address. A listing URL is optional provenance, not the primary ingestion contract. This avoids making the product depend on unreliable URL import from protected sites.

Alternative considered: URL-first listing import.
Why not chosen: bot protections and site-specific markup make URL import too fragile to serve as the foundation of the tool.

### 3. Vendor enrichment is optional, reviewed, and advisory

The system may enrich a newly added apartment with listing facts from a single configured vendor. Imported values are suggestions that can fill gaps or create conflicts, but they do not become working truth until the user reviews or edits them.

All enrichment and other expensive lookups are refresh-on-demand only. The application caches the latest successful results and does not perform background refresh or periodic automatic re-querying in the initial version.

Users can refresh one apartment at a time or refresh a selected set of apartments from the comparison workbench.

Alternative considered: mandatory or always-authoritative vendor enrichment.
Why not chosen: vendor data can be stale, unit-ambiguous, or incomplete, and the app must remain useful when enrichment is weak.

Alternative considered: automatic refresh after save or on page load.
Why not chosen: strict manual refresh keeps API costs predictable, prevents silent score drift during comparison, and better fits a personal-use tool.

### 4. Search preferences are configurable and not overly strict by default

The app supports numeric apartment preferences such as price range, square footage, bedrooms, and bathrooms, plus feature preferences for elevator, washer or dryer, doorman, live-in super, and dishwasher. Feature preferences use importance modes such as must-have, nice-to-have, and don't-care.

Unknown imported feature data does not hard-fail an apartment by default. This avoids over-filtering from incomplete listings.

Alternative considered: treat unknown feature values as hard failures for must-have preferences.
Why not chosen: consumer listing data is too incomplete for that behavior to be trustworthy.

### 5. Use a formal Search Fit Score for pre-tour ranking

The application's primary formal score is `Search Fit Score`, which combines:
- `Location Fit`: 0 to 50
- `Apartment Spec Fit`: 0 to 50

This separates the two main questions users ask before touring:
- how convenient is the location?
- how well does the apartment match our practical requirements?

Alternative considered: a single score driven mostly by neighborhood-style signals.
Why not chosen: apartment-specific fit is too important to be secondary in this use case.

### 6. Location Fit should prioritize the strongest location signals

`Location Fit` is driven primarily by:
- commute convenience
- subway access
- daily essentials access

The `Location Fit` total is fixed at 50 points and is divided into:
- `Commute`: 20
- `Subway Access`: 15
- `Daily Essentials`: 15

Commute convenience is defined against one fixed, user-configurable commute scenario:
- one destination address
- public transit mode
- weekday travel
- arrive-by time, with `9:00 AM` as the default assumption

This keeps comparison fair by scoring every apartment against the same daily-life question: how hard is a typical weekday morning commute to work from this location?

`Commute` uses broad time bands rather than fine-grained minute math.

`Subway Access` is split into:
- nearest subway walking time: 12
- nearby line diversity bonus: 3

The system shows a real walking result to the nearest subway station and indicates whether access is within 10 minutes. The 10-minute threshold acts both as a user-facing convenience badge and as a scoring input.

`Daily Essentials` is split into:
- nearest grocery access: 8
- nearest pharmacy access: 4
- redundancy bonus from nearby grocery or pharmacy options: 3

The user-configurable POI radius affects nearby context display, but not the fixed scoring logic for `Location Fit`.

Alternative considered: a broader amenity-heavy location score.
Why not chosen: weaker POI categories can be useful for context but are not equally trustworthy as ranking signals.

### 7. Apartment Spec Fit should use ranges and feature importance, not brittle hard filters

`Apartment Spec Fit` uses a weighted, preference-relative model on a 0 to 50 scale. The default weights are:
- `Budget`: 12
- `Bedrooms`: 8
- `Bathrooms`: 7
- `Square Footage`: 7
- `Elevator`: 8
- `Laundry`: 4
- `Dishwasher`: 2
- `Doorman`: 1
- `Live-in Super`: 1

Active preferences are normalized over active weights only, so `don't care` criteria disappear from the denominator instead of weakly influencing the result.

Numeric criteria use preference-relative satisfaction rules rather than hardcoded pass/fail gates:
- budget prioritizes staying at or below the preferred maximum
- square footage uses minimum acceptable and ideal target values
- bedrooms and bathrooms use target-range satisfaction with softer penalties for slightly exceeding the range than for falling below it

Feature criteria use importance-aware satisfaction values:
- `must have`: yes = full credit, unknown = half credit, no = zero
- `nice to have`: yes = full credit, unknown = partial credit, no = reduced but non-zero credit
- `don't care`: excluded from scoring

Laundry is modeled separately from simple yes/no amenities so the score can distinguish in-unit, in-building, unknown, and none.

This keeps the scoring flexible enough for apartment hunting, where many good candidates partially match preferences.

Alternative considered: rigid pass/fail filtering.
Why not chosen: it would hide potentially worthwhile apartments too early, especially when listing data is incomplete.

### 8. POIs are displayed broadly, but only some should influence ranking strongly

The application supports configurable-radius display of groceries, restaurants, pharmacies, gyms, tennis courts, libraries, airports, bodegas, museums, bookstores, and other shopping. However, weaker categories such as bodegas and general shopping remain context-only. Other softer categories can support interpretation without dominating the main score.

Alternative considered: score all displayed POI categories equally.
Why not chosen: this would make weak, inconsistent, or preference-sensitive categories look more authoritative than they are.

### 9. Manual review should adjust the baseline score rather than replace it

The comparison workbench supports manual ratings, tags, warnings, notes, and workflow states such as new, maybe, toured, shortlist, and rejected. Post-tour or deeper manual review does not change the baseline `Search Fit Score`. Instead, it produces an optional `Review Adjustment` from `-20` to `+20`, which can be added to the baseline to create a `Final Decision Score`.

The `Review Adjustment` uses four weighted manual categories:
- `Layout / Space Reality`: 7
- `Building / Common Areas`: 5
- `Street / Noise / Feel`: 5
- `Value After Seeing It`: 3

Each review category is rated on a 1 to 5 scale and maps to these adjustment factors:
- `1`: -1.0
- `2`: -0.5
- `3`: 0
- `4`: +0.5
- `5`: +1.0

This lets tours or deeper manual review correct the baseline score while keeping the original pre-tour comparison visible.

Alternative considered: replace the pre-tour score with a second full review score.
Why not chosen: it would blur the distinction between pre-tour listing fit and post-tour lived impressions, and make it harder to compare toured and untoured apartments fairly.

### 10. The comparison board is the primary interface

The main user experience is a side-by-side comparison board that keeps apartment identity, scores, key facts, POI context, notes, and status visible together. The workbench is optimized for desktop browsers so it can use wider comparison layouts, dense tables or grids, and sticky labels without collapsing into a mobile-first layout. Editing uses a structured flow that preserves this comparison context.

The workbench also serves as the main control point for explicit refresh actions, including refreshing a single apartment or refreshing a selected set of apartments on demand.

The default comparison experience sorts by the best currently available score, meaning `Final Decision Score` when review data exists and otherwise `Search Fit Score`. The default board keeps the core score, fit, commute, subway, essentials, must-have status, key features, tags, warnings, and short notes visible while softer POI context remains collapsed by default.

Must-have results are surfaced in three states:
- `Matches must-haves`
- `Has unresolved must-haves`
- `Fails must-have`

Failed must-haves remain visible by default and are handled as strong warnings rather than silent exclusion.

Alternative considered: detail-page-first navigation.
Why not chosen: the app's primary job is choosing between several apartments, not deeply analyzing one at a time.

### 11. Confidence should stay simple and visible at the top level

The application uses one top-level confidence indicator for scored apartments with three values:
- `High`
- `Medium`
- `Low`

Confidence appears next to the baseline `Search Fit Score` and next to `Final Decision Score` when a final score exists. Must-have status remains a separate concept so data completeness is not conflated with apartment suitability.

Alternative considered: per-subscore confidence breakdowns.
Why not chosen: they would add complexity without enough decision value for the initial version.

### 12. Providers remain configurable in spec, but the intended stack is fixed in design

The spec stays provider-agnostic so implementation can swap vendors or services later, but the intended initial stack is:
- geocoding: `Geoapify`
- transit reference: local `MTA GTFS`
- POIs: `Overpass`
- walking routes: `OpenRouteService`
- commute routing: `Google Directions`
- listing enrichment: `RentCast`

Alternative considered: bake specific providers directly into the requirements.
Why not chosen: configurability is useful for long-term flexibility even in a small personal tool.

### 13. The v1 data model should store current truth, refresh metadata, and hidden backend snapshots

The initial application stores:
- current resolved apartment facts
- source metadata
- one raw vendor payload blob when enrichment exists
- cached external result blobs
- per-domain refresh timestamps
- top-level confidence
- must-have summary state
- hidden backend snapshot history for current-truth recovery and provenance

The initial application does not include:
- full audit trail
- per-field provenance history
- restore or rollback UI

This keeps the persistence model focused on current comparison state while still preserving backend-only recovery and provenance snapshots.

## Risks / Trade-offs

- [Vendor matches may be building-level rather than unit-level] -> Keep enrichment advisory and require review for unit-sensitive facts.
- [POI tagging quality varies by category] -> Keep softer categories visible as context and avoid letting them dominate ranking.
- [Configurable preferences can make scoring feel opaque if not explained] -> Surface score contributors and preserve visible raw facts for major dimensions such as commute, subway, and specs.
- [Commute estimates feel precise but depend on one scenario assumption] -> Use one explicit commute scenario: transit to one user-configured destination on a weekday arrive-by schedule, defaulting to 9:00 AM.
- [Uncached vendor or routing lookups can raise costs quietly] -> Cache enrichment, geocoding, POI, subway access, and commute results after first resolution and refresh them only on explicit user action.
- [Desktop-only assumptions could limit casual access from phones or tablets] -> Make desktop-browser support explicit in the product scope and optimize the comparison workbench for Safari and Chrome only in the initial version.

## Migration Plan

- No migration is required because the repository has not yet implemented the earlier scoring direction in application code.
- Future implementation should treat the updated capabilities as the source of truth for intake, preference handling, scoring, and comparison behavior.

## Open Questions
