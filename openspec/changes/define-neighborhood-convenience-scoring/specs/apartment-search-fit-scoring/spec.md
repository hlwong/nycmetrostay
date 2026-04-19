## ADDED Requirements

### Requirement: The application SHALL calculate a formal Search Fit Score
The application SHALL calculate a `Search Fit Score` from 0 to 100 for each apartment.

The `Search Fit Score` SHALL combine:
- `Location Fit`: 0 to 50
- `Apartment Spec Fit`: 0 to 50

The application SHALL publish each score as a whole number.

#### Scenario: Search Fit Score combines location and apartment-spec fit
- **WHEN** the application evaluates an apartment with enough available scoring inputs
- **THEN** it returns `Search Fit Score`, `Location Fit`, and `Apartment Spec Fit`

### Requirement: The application SHALL expose one top-level confidence state for scored apartments
The application SHALL expose one top-level confidence state for scored apartments using these values:
- `High`
- `Medium`
- `Low`

The confidence state SHALL describe data completeness and fallback usage for the overall score rather than for each individual subscore.

#### Scenario: Confidence summarizes score completeness at the apartment level
- **WHEN** the application calculates a scored apartment result
- **THEN** it returns one top-level confidence value for that apartment's score set

### Requirement: The application SHALL support an optional post-tour Review Adjustment
The application SHALL support an optional `Review Adjustment` from `-20` to `+20` that can be applied after a tour or deeper manual review.

The `Review Adjustment` SHALL use these weighted review categories:
- `Layout / Space Reality`: 7
- `Building / Common Areas`: 5
- `Street / Noise / Feel`: 5
- `Value After Seeing It`: 3

Each review category SHALL be rated on a 1 to 5 scale and SHALL use these adjustment factors:
- `1`: -1.0
- `2`: -0.5
- `3`: 0
- `4`: +0.5
- `5`: +1.0

The application SHALL calculate each category adjustment as `weight * factor`, sum those adjustments, round the result to a whole number, and clamp the total `Review Adjustment` to the range `-20` to `+20`.

#### Scenario: A reviewed apartment can move up or down from its baseline
- **WHEN** a user records post-tour review ratings for an apartment
- **THEN** the application calculates a `Review Adjustment` that can increase or decrease the apartment's baseline fit score

### Requirement: The application SHALL calculate Final Decision Score from baseline plus review adjustment
When a `Review Adjustment` exists, the application SHALL calculate `Final Decision Score` as `Search Fit Score + Review Adjustment`.

The application SHALL preserve `Search Fit Score` as the visible pre-tour baseline and SHALL NOT overwrite it with post-tour review.

The application SHALL clamp `Final Decision Score` to the range `0` to `100`.

#### Scenario: Final Decision Score preserves the original baseline
- **WHEN** an apartment has both `Search Fit Score` and `Review Adjustment`
- **THEN** the application shows the baseline `Search Fit Score`
- **THEN** it also shows `Review Adjustment` and `Final Decision Score` separately

### Requirement: Location Fit SHALL prioritize commute, subway access, and daily essentials
The application SHALL calculate `Location Fit` on a 0 to 50 scale using:
- `Commute`: 20 points
- `Subway Access`: 15 points
- `Daily Essentials`: 15 points

Commute convenience SHALL be calculated from one fixed, user-configurable commute scenario that includes:
- one destination address
- public transit mode
- weekday travel
- an arrive-by time, with `9:00 AM` as the default assumption

`Commute` SHALL use these score bands:
- `<= 30 minutes`: 20
- `31-35 minutes`: 18
- `36-40 minutes`: 16
- `41-45 minutes`: 13
- `46-50 minutes`: 10
- `51-60 minutes`: 6
- `61-70 minutes`: 2
- `> 70 minutes`: 0

`Subway Access` SHALL use:
- nearest subway walking time: 12 points
- nearby line diversity bonus: 3 points

The nearest subway walking time SHALL use these bands:
- `<= 4 minutes`: 12
- `5-6 minutes`: 10
- `7-8 minutes`: 8
- `9-10 minutes`: 6
- `11-12 minutes`: 3
- `13-15 minutes`: 1
- `> 15 minutes`: 0

The nearby line diversity bonus SHALL use these bands within a 10-minute walk:
- `3 or more lines`: 3
- `2 lines`: 2
- `1 line`: 1
- `0 lines`: 0

`Daily Essentials` SHALL use:
- nearest grocery access: 8 points
- nearest pharmacy access: 4 points
- nearby redundancy bonus: 3 points

Nearest grocery access SHALL use these bands:
- `<= 5 minutes`: 8
- `6-8 minutes`: 6
- `9-12 minutes`: 4
- `13-15 minutes`: 2
- `> 15 minutes`: 0

Nearest pharmacy access SHALL use these bands:
- `<= 5 minutes`: 4
- `6-8 minutes`: 3
- `9-12 minutes`: 2
- `13-15 minutes`: 1
- `> 15 minutes`: 0

The nearby redundancy bonus SHALL use combined grocery and pharmacy count bands within a fixed scoring window:
- `4 or more`: 3
- `2-3`: 2
- `1`: 1
- `0`: 0

The application SHALL calculate and display a real walking result to the nearest subway access.

The application SHALL indicate whether the nearest subway access is within a 10-minute walk, and that 10-minute threshold SHALL influence scoring as well as display.

The user-configurable POI radius SHALL affect nearby context display but SHALL NOT change the fixed scoring bands used for `Location Fit`.

#### Scenario: Commute is scored against one stable weekday transit assumption
- **WHEN** the application calculates `Location Fit` for multiple apartments under the same configured commute settings
- **THEN** it scores each apartment against the same weekday transit destination and arrive-by time assumption
- **THEN** the resulting commute comparison remains stable across those apartments

#### Scenario: Nearest subway access is both shown and scored
- **WHEN** the application evaluates an apartment's location
- **THEN** it reports the nearest subway walking result
- **THEN** it also reports whether the apartment is within the 10-minute subway threshold used by the score

#### Scenario: Display radius does not change Location Fit ranking logic
- **WHEN** a user changes the configured POI display radius
- **THEN** the application updates nearby context display
- **THEN** it keeps the same fixed band logic for `Location Fit`

### Requirement: Apartment Spec Fit SHALL use configured user preferences
The application SHALL calculate `Apartment Spec Fit` on a 0 to 50 scale.

The default weighted criteria SHALL be:
- `Budget`: 12 points
- `Bedrooms`: 8 points
- `Bathrooms`: 7 points
- `Square Footage`: 7 points
- `Elevator`: 8 points
- `Laundry`: 4 points
- `Dishwasher`: 2 points
- `Doorman`: 1 point
- `Live-in Super`: 1 point

The application SHALL calculate `Apartment Spec Fit` by:
- assigning each active criterion a weighted satisfaction result
- summing earned weighted points
- normalizing earned points over the total weight of active criteria only
- publishing the normalized result as a whole number from 0 to 50

Criteria set to `don't care` SHALL be excluded from the active-weight denominator.

The application SHALL derive `Apartment Spec Fit` from configured user preferences for:
- budget fit
- square footage fit
- bedroom fit
- bathroom fit
- feature preference fit

Budget fit SHALL use the preferred maximum as the primary constraint and SHALL use these default satisfaction bands:
- `price <= preferred maximum`: 1.0
- `0-5% above preferred maximum`: 0.7
- `5-10% above preferred maximum`: 0.4
- `more than 10% above preferred maximum`: 0.0

Square footage fit SHALL support a minimum acceptable value and an ideal target value and SHALL use these default satisfaction rules:
- `square footage >= ideal target`: 1.0
- `minimum acceptable <= square footage < ideal target`: `0.6 + 0.4 * ((value - minimum) / (ideal - minimum))`
- `within 10% below minimum acceptable`: 0.3
- `more than 10% below minimum acceptable`: 0.0

Bedroom fit SHALL use the configured target range with these default satisfaction rules:
- `within target range`: 1.0
- `one above configured maximum`: 0.75
- `one below configured minimum`: 0.2
- `otherwise`: 0.0

Bathroom fit SHALL use the configured target range with these default satisfaction rules:
- `within target range`: 1.0
- `0.5 above configured maximum`: 0.85
- `0.5 below configured minimum`: 0.4
- `otherwise`: 0.0

Feature preference fit SHALL interpret `must have`, `nice to have`, and `don't care` differently for yes/no style features using these default satisfaction values:
- `must have`: yes = 1.0, unknown = 0.5, no = 0.0
- `nice to have`: yes = 1.0, unknown = 0.75, no = 0.5
- `don't care`: excluded from scoring

Laundry SHALL distinguish:
- `in unit`
- `in building`
- `none`
- `unknown`

For a laundry preference where in-unit is preferred, the default satisfaction rules SHALL be:
- `must have`: in-unit = 1.0, in-building = 0.8, unknown = 0.5, none = 0.0
- `nice to have`: in-unit = 1.0, in-building = 0.9, unknown = 0.75, none = 0.5

#### Scenario: Apartment Spec Fit reflects user-defined requirements
- **WHEN** a user configures an apartment preference profile and the application scores an apartment
- **THEN** the apartment's listed facts are evaluated against those configured preferences to produce `Apartment Spec Fit`

#### Scenario: Don't-care features do not dilute Apartment Spec Fit
- **WHEN** a user marks doorman and live-in super as `don't care`
- **THEN** those criteria are excluded from the active-weight denominator used to normalize `Apartment Spec Fit`

#### Scenario: Unknown must-have data reduces fit without acting as an automatic zero
- **WHEN** a user marks elevator as `must have` and the apartment's elevator value is unknown
- **THEN** the elevator criterion contributes partial credit rather than zero
- **THEN** the apartment remains comparable instead of being treated as an automatic hard failure

### Requirement: The application SHALL support nearby POI display for requested categories
The application SHALL support displaying nearby points of interest within the configured radius for:
- grocery stores
- restaurants
- pharmacies
- gyms
- tennis courts
- libraries
- airports
- bodegas
- museums
- bookstores
- other shopping

Bodegas and general shopping SHALL remain context-only categories.

#### Scenario: Context-only categories are shown without dominating fit scoring
- **WHEN** the application displays nearby POIs for an apartment
- **THEN** bodegas and general shopping are visible as context
- **THEN** they do not become primary drivers of `Search Fit Score`

### Requirement: Partial scoring data SHALL lower confidence rather than forcing zero-value penalties
The application SHALL NOT treat unavailable upstream data as an automatic zero-value fit signal.

When one or more scoring inputs are unavailable, the application SHALL:
- calculate earned points from successful inputs only
- calculate available points from successful inputs only
- normalize the result back to the appropriate score range
- lower confidence to indicate partial evidence or fallback usage

If commute routing is unavailable, the application SHALL preserve the apartment for comparison and SHALL NOT treat missing commute data as a zero-value commute score.

The application SHALL cache external scoring inputs and SHALL recompute them only when the user explicitly refreshes the apartment or changes the underlying source inputs such as address or commute settings.

High confidence SHALL mean all major scoring inputs were available without fallback.

Medium confidence SHALL mean the apartment remained broadly scoreable but one or more important inputs used fallback logic or remained unresolved.

Low confidence SHALL mean one or more major scoring inputs were partial or unavailable.

#### Scenario: Failed POI or routing lookup lowers confidence but preserves scoring continuity
- **WHEN** part of the location or apartment-fit input data is unavailable
- **THEN** the application normalizes the score from the remaining successful inputs
- **THEN** it reports a lower confidence state rather than treating the missing input as a zero-value apartment trait

#### Scenario: Cached scoring data remains stable until explicit refresh
- **WHEN** a user revisits the comparison board without refreshing an apartment or changing its source inputs
- **THEN** the application reuses the cached geocoding, routing, POI, and commute results for scoring and display
