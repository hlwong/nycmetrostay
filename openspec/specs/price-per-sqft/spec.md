# price-per-sqft Specification

## Purpose

Add a computed price-per-square-foot row to the comparison workbench, enabling
direct affordability comparison across apartments of different sizes without
requiring mental calculation.

## ADDED Requirements

### Requirement: The workbench SHALL display price per sqft

The comparison workbench SHALL show a "Price/sqft" row that displays the
derived metric (rent divided by square feet) formatted as $X/sqft for each
apartment column.

The value SHALL be computed as `Math.round(rent / squareFeet)` and displayed
with dollar sign and per-square-foot unit label.

#### Scenario: Price per square foot displays correctly for valid data

- **WHEN** an apartment has both rent ($3,200) and square feet (850)
- **THEN** the price/sqft row displays "$4/sqft" for that apartment

#### Scenario: Price per square foot shows N/A when rent is missing

- **WHEN** an apartment has square feet but rent is 0 or null
- **THEN** the price/sqft row displays "N/A" for that apartment

#### Scenario: Price per square foot shows N/A when square feet is zero

- **WHEN** an apartment has rent but square feet is 0
- **THEN** the price/sqft row displays "N/A" for that apartment

#### Scenario: Price per square foot shows N/A when both fields are missing

- **WHEN** an apartment has neither rent nor square feet populated
- **THEN** the price/sqft row displays "N/A" for that apartment
