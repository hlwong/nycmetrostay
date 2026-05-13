## ADDED Requirements

### Requirement: Normalize address before RentCast query

The system SHALL strip unit number suffixes (text starting with `#` followed by alphanumeric characters) from the apartment address before querying RentCast endpoints. The normalized address SHALL be used only for RentCast API calls and SHALL NOT modify `apartment.AddressInput`.

#### Scenario: Address with unit number is stripped

- **WHEN** refreshing vendor data for apartment with `addressInput` = "400 West 113th Street #710"
- **THEN** the RentCast query uses address "400 West 113th Street"
- **AND** `apartment.AddressInput` remains "400 West 113th Street #710"

#### Scenario: Address without unit number is unchanged

- **WHEN** refreshing vendor data for apartment with `addressInput` = "92 E 7th St, New York, NY"
- **THEN** the RentCast query uses the same address "92 E 7th St, New York, NY"

#### Scenario: Address with multi-character unit suffix

- **WHEN** normalizing address "620 West 153rd Street #6A"
- **THEN** the result is "620 West 153rd Street"

#### Scenario: Address already includes state

- **WHEN** normalizing address "350 5th Ave, New York, NY"
- **THEN** the result is "350 5th Ave, New York, NY" (unchanged)

### Requirement: Fetch property records from RentCast

The system SHALL call RentCast's Property Records endpoint (`GET /v1/properties`) with the normalized address and extract `id`, `bedrooms`, `bathrooms`, `squareFootage`, `yearBuilt`, `lastSalePrice`, `propertyType`, and `features` from the first result.

#### Scenario: Successful property records lookup

- **WHEN** RentCast returns property records for normalized address "400 West 113th Street"
- **THEN** `VendorResult.SourceListingID` SHALL be set to the property `id`
- **AND** `VendorResult.Bedrooms` SHALL be set to the `bedrooms` value
- **AND** `VendorResult.Bathrooms` SHALL be set to the `bathrooms` value
- **AND** `VendorResult.SquareFeet` SHALL be set to the `squareFootage` value
- **AND** `VendorResult.YearBuilt` SHALL be set to the `yearBuilt` value
- **AND** `VendorResult.LastSalePrice` SHALL be set to the `lastSalePrice` value
- **AND** `VendorResult.FeaturesJSON` SHALL contain the serialized `features` object
- **AND** `VendorResult.Provider` SHALL be "rentcast"

#### Scenario: Property records returns no results

- **WHEN** RentCast returns an empty array or 404 for the address
- **THEN** vendor enrichment SHALL fail with "rentcast empty" or appropriate error
- **AND** the `vendor` domain SHALL be added to `failedDomains`

#### Scenario: Property records API error

- **WHEN** RentCast returns a non-200 status for the property records request
- **THEN** vendor enrichment SHALL fail with the status code error
- **AND** the `vendor` domain SHALL be added to `failedDomains`

#### Scenario: Both property records and rent estimate fail

- **WHEN** property records returns a 404
- **THEN** vendor enrichment SHALL fail immediately without attempting rent estimate
- **AND** the `vendor` domain SHALL be added to `failedDomains`
- **AND** no partial `VendorSuggestion` SHALL be set

### Requirement: Fetch rent estimate from RentCast

After successful property records lookup, the system SHALL call RentCast's Rent Estimate endpoint (`GET /v1/avm/rent/long-term`) with the normalized address. It SHOULD pass `propertyType`, `bedrooms`, `bathrooms`, and `squareFootage` from the property records response for higher-quality estimates. The system SHALL extract `rent`, `rentRangeLow`, and `rentRangeHigh` from the response.

#### Scenario: Successful rent estimate with property attributes

- **WHEN** property records returns `propertyType`: "Apartment", `bedrooms`: 1, `bathrooms`: 1, `squareFootage`: 700
- **AND** Rent Estimate is called with those attributes
- **THEN** `VendorResult.Rent` SHALL be set to the `rent` value from the estimate
- **AND** `VendorResult.RentRangeLow` SHALL be set to the `rentRangeLow` value
- **AND** `VendorResult.RentRangeHigh` SHALL be set to the `rentRangeHigh` value

#### Scenario: Rent estimate fails but property records succeeded

- **WHEN** property records lookup succeeds but rent estimate returns 404 or error
- **THEN** `VendorResult.Rent`, `RentRangeLow`, `RentRangeHigh` SHALL remain at their zero values
- **AND** other property data from property records SHALL be preserved
- **AND** the `vendor` domain SHALL NOT be in `failedDomains` (partial success is still success)
- **AND** `VendorResult.Provider` SHALL still be "rentcast"

#### Scenario: Rent estimate called without property attributes

- **WHEN** property records succeeded but returned zero for bedrooms/bathrooms/squareFootage
- **THEN** Rent Estimate SHALL be called with only the normalized address (no property attribute params)
- **AND** the response `rent` SHALL still be extracted if available

### Requirement: Store combined vendor payload

The system SHALL serialize the complete `VendorResult` (including both property records and rent estimate data) into `apartment.VendorPayloadJSON` and set `apartment.VendorSuggestion` to the result. The `VendorRefreshedAt` timestamp SHALL be updated.

#### Scenario: Full enrichment succeeds

- **WHEN** both property records and rent estimate succeed
- **THEN** `apartment.VendorPayloadJSON` SHALL contain a JSON blob with all fields
- **AND** `apartment.VendorSuggestion` SHALL be non-nil with all populated fields
- **AND** `apartment.VendorRefreshedAt` SHALL be set to the current UTC time

#### Scenario: Cached vendor data is served on subsequent refresh

- **WHEN** an apartment already has `vendorPayloadJSON` from a previous successful enrichment
- **AND** the address has not changed
- **THEN** `cachedRentCastSuggestion()` SHALL return the cached result without making API calls
