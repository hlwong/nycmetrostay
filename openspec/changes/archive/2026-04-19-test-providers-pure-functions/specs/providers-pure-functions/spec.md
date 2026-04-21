## ADDED Requirements

### Requirement: haversineMinutes calculates walking time from great-circle distance
The `haversineMinutes` function SHALL convert the great-circle distance between two coordinates into an estimated walking time in minutes using a 4.8 km/h walking speed.

#### Scenario: Zero distance returns zero minutes
- **WHEN** both coordinates are identical (lat1=lat2, lon1=lon2)
- **THEN** `haversineMinutes` returns 0

#### Scenario: Short distance (~1 mile) returns expected minutes
- **WHEN** coordinates are approximately 1 mile apart (e.g., 40.7128, -74.0060 to 40.7306, -73.9972)
- **THEN** `haversineMinutes` returns a value between 18 and 22 minutes

#### Scenario: Known reference distance produces consistent result
- **WHEN** coordinates are Central Park (40.7829, -73.9654) to Statue of Liberty (40.6892, -74.0445)
- **THEN** `haversineMinutes` returns a value between 95 and 105 minutes

#### Scenario: Long distance (~10 miles) returns proportionally higher minutes
- **WHEN** coordinates are approximately 10 miles apart
- **THEN** `haversineMinutes` returns a value between 180 and 220 minutes

#### Scenario: Negative coordinates work correctly
- **WHEN** coordinates are in the Southern Hemisphere (e.g., -33.8688, 151.2093 to -33.9173, 151.1960)
- **THEN** `haversineMinutes` returns a positive value

### Requirement: classifyPOI maps Overpass tags to category
The `classifyPOI` function SHALL categorize OpenStreetMap POI elements based on their `shop`, `amenity`, `tourism`, `leisure`, `sport`, and `aeroway` tags into a single category string.

#### Scenario: supermarket maps to grocery
- **WHEN** `tags["shop"] == "supermarket"`
- **THEN** `classifyPOI` returns `"grocery"`

#### Scenario: grocery maps to grocery
- **WHEN** `tags["shop"] == "grocery"`
- **THEN** `classifyPOI` returns `"grocery"`

#### Scenario: convenience maps to bodega
- **WHEN** `tags["shop"] == "convenience"`
- **THEN** `classifyPOI` returns `"bodega"`

#### Scenario: pharmacy maps to pharmacy
- **WHEN** `tags["amenity"] == "pharmacy"`
- **THEN** `classifyPOI` returns `"pharmacy"`

#### Scenario: restaurant maps to restaurant
- **WHEN** `tags["amenity"] == "restaurant"`
- **THEN** `classifyPOI` returns `"restaurant"`

#### Scenario: cafe maps to restaurant
- **WHEN** `tags["amenity"] == "cafe"`
- **THEN** `classifyPOI` returns `"restaurant"`

#### Scenario: fast_food maps to restaurant
- **WHEN** `tags["amenity"] == "fast_food"`
- **THEN** `classifyPOI` returns `"restaurant"`

#### Scenario: bar maps to restaurant
- **WHEN** `tags["amenity"] == "bar"`
- **THEN** `classifyPOI` returns `"restaurant"`

#### Scenario: fitness_centre maps to gym
- **WHEN** `tags["leisure"] == "fitness_centre"`
- **THEN** `classifyPOI` returns `"gym"`

#### Scenario: sports_centre maps to gym
- **WHEN** `tags["leisure"] == "sports_centre"`
- **THEN** `classifyPOI` returns `"gym"`

#### Scenario: gym maps to gym
- **WHEN** `tags["amenity"] == "gym"`
- **THEN** `classifyPOI` returns `"gym"`

#### Scenario: tennis maps to tennis
- **WHEN** `tags["sport"] == "tennis"`
- **THEN** `classifyPOI` returns `"tennis"`

#### Scenario: library maps to library
- **WHEN** `tags["amenity"] == "library"`
- **THEN** `classifyPOI` returns `"library"`

#### Scenario: aerodrome maps to airport
- **WHEN** `tags["aeroway"] == "aerodrome"`
- **THEN** `classifyPOI` returns `"airport"`

#### Scenario: museum maps to museum
- **WHEN** `tags["tourism"] == "museum"`
- **THEN** `classifyPOI` returns `"museum"`

#### Scenario: books maps to bookstore
- **WHEN** `tags["shop"] == "books"`
- **THEN** `classifyPOI` returns `"bookstore"`

#### Scenario: uncategorized shop maps to shopping
- **WHEN** `tags["shop"] == "clothing"` (not a recognized specialty)
- **THEN** `classifyPOI` returns `"shopping"`

#### Scenario: unrecognized tags return empty string
- **WHEN** `tags` is empty or contains no recognized keys
- **THEN** `classifyPOI` returns `""`

### Requirement: routeTopCandidatesWith routes top-N candidates by distance
The `routeTopCandidatesWith` function SHALL sort candidates by distance, attempt to route the top N, skip candidates that fail routing, and return the successfully routed candidates sorted by walking time.

#### Scenario: All candidates route successfully
- **WHEN** 3 candidates with distances 1, 2, 3 and route times 10, 5, 8
- **THEN** the function returns 3 candidates sorted by route time (5, 8, 10)

#### Scenario: Some candidates fail routing
- **WHEN** 4 candidates where the closest one fails to route but others succeed
- **THEN** the function returns only the successfully routed candidates

#### Scenario: All candidates fail routing returns error
- **WHEN** all route function calls return errors
- **THEN** the function returns an error

#### Scenario: Fewer candidates than limit
- **WHEN** 2 candidates with limit=5
- **THEN** the function returns both candidates (no panic or bounds error)

### Requirement: parseLines splits subway line tags
The `parseLines` function SHALL split a tag value string into unique, sorted subway line identifiers using comma, semicolon, space, and slash as delimiters.

#### Scenario: Comma-separated lines
- **WHEN** `tags["route_ref"] == "1,2,3"`
- **THEN** `parseLines` returns `["1", "2", "3"]`

#### Scenario: Semicolon-separated lines
- **WHEN** `tags["route_ref"] == "A;C;E"`
- **THEN** `parseLines` returns `["A", "C", "E"]`

#### Scenario: Mixed delimiters
- **WHEN** `tags["route_ref"] == "1, 2; 3/4"`
- **THEN** `parseLines` returns `["1", "2", "3", "4"]`

#### Scenario: Whitespace and empty parts are filtered
- **WHEN** `tags["route_ref"] == "  ,  ,  "`
- **THEN** `parseLines` returns an empty slice

#### Scenario: Lines are sorted alphabetically
- **WHEN** `tags["route_ref"] == "Z, A, M, 1"`
- **THEN** `parseLines` returns `["1", "A", "M", "Z"]`

### Requirement: nextWeekdayArrival advances to next weekday
The `nextWeekdayArrival` function SHALL advance the current time by 24 hours repeatedly until it lands on a weekday (Monday–Friday), then set the time to the specified hour and minute.

#### Scenario: Saturday advances to Monday
- **WHEN** current date is a Saturday
- **THEN** `nextWeekdayArrival(9, 0)` returns the following Monday at 09:00

#### Scenario: Sunday advances to Monday
- **WHEN** current date is a Sunday
- **THEN** `nextWeekdayArrival(9, 0)` returns the following Monday at 09:00

#### Scenario: Friday advances to Saturday (then Monday)
- **WHEN** current date is a Friday
- **THEN** `nextWeekdayArrival(9, 0)` returns the following Monday at 09:00

#### Scenario: Weekday returns next same-day weekday
- **WHEN** current date is a Wednesday
- **THEN** `nextWeekdayArrival(9, 0)` returns the next Wednesday at 09:00

### Requirement: coordinatesChanged detects geocode drift
The `coordinatesChanged` function SHALL return true when the absolute difference between two coordinate pairs exceeds 0.00001 degrees.

#### Scenario: Identical coordinates return false
- **WHEN** both coordinate pairs are exactly equal
- **THEN** `coordinatesChanged` returns `false`

#### Scenario: Difference at epsilon boundary returns false
- **WHEN** latitude difference is exactly 0.00001
- **THEN** `coordinatesChanged` returns `false`

#### Scenario: Difference above epsilon returns true
- **WHEN** latitude difference is 0.00002
- **THEN** `coordinatesChanged` returns `true`
