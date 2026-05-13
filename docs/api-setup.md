# API Keys & External Services Setup

NYCMetroStay integrates three external APIs: Google Maps Platform (geocoding

- Directions), OpenRouteService (walking routes), and RentCast (property data).
  This document covers signup, pricing, and configuration for local development
  with Docker Compose.

---

## Quick Decision Matrix

| Service                                           | Env Var                    | Required? | What Breaks Without It                                                                                                                                                                            |
| ------------------------------------------------- | -------------------------- | --------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Google Maps Platform** (Geocoding + Directions) | `GOOGLE_MAPS_API_KEY`      | Yes\*     | Geocoding and commute routing are both unavailable. Geocoding falls back to OpenStreetMap Nominatim (free) — coordinates still resolve, but no Place IDs. Commute tab: transit times unavailable. |
| **OpenRouteService** (Walking Directions)         | `OPENROUTESERVICE_API_KEY` | No        | Subway scoring and POI walking times fall back to the free OSRM public router (`router.project-osrm.org`). Works fine without it.                                                                 |
| **RentCast** (Property Data API)                  | `RENTCAST_API_KEY`         | No        | Vendor/property data section is empty. UI renders gracefully with no errors.                                                                                                                      |

\* Technically optional — backend starts either way, but geocoding and commute features provide limited value without Google Maps Platform.

---

## 1. Google Maps Platform (Geocoding + Directions API)

**Used by**: `geocode()` and `commute()` in `backend/internal/integrations/providers.go`
**Endpoints used**: Geocoding API (address → coordinates + Place ID), Directions API (`mode=transit`), Find Place API (POI name → Place ID)
**Purpose**: Primary geocoding with Place ID returns, real-time public transit commute calculation, and POI Place ID resolution for deep-linked Google Maps URLs.

### Setup Walkthrough

#### Step 1: Create Google Cloud Project

1. Go to [console.cloud.google.com](https://console.cloud.google.com) — sign in with (or create) a Google account
2. Click **Create new project** → [direct link](https://console.cloud.google.com/projectcreate)
3. Name it `nycmetrostay-dev` (or similar)
4. Accept the generated Project ID
5. Location: "No organization" — click **Create**

#### Step 2: Link a Billing Account

1. Go to [Billing → Manage billing accounts](https://console.cloud.google.com/billing)
2. Click **Add billing account** or link an existing one
3. Choose Personal or Business, enter credit/debit card, accept terms

> **Note**: A billing account is required even though you will not
> be charged while staying within the free tier.
>
> To shut down the project and stop all billing at any time: go to the
> [Projects page](https://console.cloud.google.com/iam-admin/projects),
> select the project, click **Delete**.

#### Step 3: Enable the Directions API

Go to — [Enable Directions API (Legacy) — direct link](https://console.cloud.google.com/apis/library/directions-backend.googleapis.com)

Verify under [API Library](https://console.cloud.google.com/apis/library) that it shows as "Enabled APIs."

#### Step 4: Create and Restrict an API Key

1. Go to [Credentials page](https://console.cloud.google.com/project/_/google/maps-apis/credentials)
2. Click **Create credentials → API key** — copy the generated key (`AIzaSy...`)
3. Click on your new key, then under **Key restrictions**:
    - Click **Restrict key**
    - Select **Directions API (Legacy)**, **Geocoding API**, and **Places API** from the dropdown
    - Application restrictions: leave open for local development
    - Click **Save**

#### Step 5: Test It

```bash
# Test Geocoding API
curl "https://maps.googleapis.com/maps/api/geocode/json?address=Grand+Central+Terminal,+NYC&key=YOUR_API_KEY" | python3 -m json.tool | head -20

# Test Directions API
curl "https://maps.googleapis.com/maps/api/directions/json?origin=Grand+Central+Terminal,+NYC&destination=Boston,+MA&mode=transit&key=YOUR_API_KEY" | python3 -m json.tool | head -40
```

Look for `"status": "OK"` in the response. If you see `REQUEST_DENIED`, re-check steps 2–4.

### Pricing (as of April 2026)

| Detail                   | Value                                                                  |
| ------------------------ | ---------------------------------------------------------------------- |
| **Free tier**            | $200 monthly credit shared across all Maps Platform SKUs               |
| Directions API cost      | ~$5.00 / 1,000 requests (after free credit exhausted)                  |
| Geocoding API cost       | ~$5.00 / 1,000 requests                                                |
| Find Place API cost      | ~$2.83 / 1,000 requests                                                |
| Budget for local testing | Effectively $0 — a few dozen apartment refreshes uses negligible calls |

Recommendation: Set up a budget alert at $5/month ([Billing → Budgets & alerts](https://console.cloud.google.com/billing/budgets)) so Google emails you before your card is charged.

### Sign-up Links

- Console: [console.cloud.google.com](https://console.cloud.google.com)
- Directions API docs: [developers.google.com/maps/documentation/directions](https://developers.google.com/maps/documentation/directions/overview)

---

## 2. OpenRouteService (Walking Directions API)

**Used by**: `routeWalkingMinutes()` and `routeTopCandidates()` in `backend/internal/integrations/providers.go`
**Purpose**: Calculate actual walking times to nearby subway stations and POIs (grocery stores, pharmacies), not just straight-line distance. Used for subway scoring and convenience scoring.

### Setup

1. Create a free account at [app.openrouteservice.org](https://app.openrouteservice.org) or [account.heigit.org](https://account.heigit.org) (HEIG-VD is the current owner)
2. Generate an API key from your dashboard under **My Account → API Keys**

### Pricing (as of April 2026)

| Detail        | Value                                                               |
| ------------- | ------------------------------------------------------------------- |
| **Free tier** | ~2,000 requests/day for Directions API                              |
| Paid plans    | Scale up from free tier with higher rate limits and request volumes |

### Fallback Behavior

OpenRouteService is **not required**. If `OPENROUTESERVICE_API_KEY` is empty or unset, the code falls back to the free public OSRM router:

```go
// Falls through to free public OSRM if OpenRouteService key is not set
query := fmt.Sprintf("https://router.project-osrm.org/route/v1/foot/%f,%f;%f,%f?overview=false", ...)
```

OSRM's public endpoint has no authentication requirement and works for local development.

### Sign-up Links

- Signup: [app.openrouteservice.org](https://app.openrouteservice.org)
- Homepage: [openrouteservice.org](https://openrouteservice.org/)

---

## 3. RentCast API (Property Data API)

**Used by**: `fetchRentCast()` in `backend/internal/integrations/providers.go`
**Purpose**: Fetch rental property data including rent estimates, bedroom/bathroom counts, square footage, and source confidence for a given address.

### Setup

1. Sign up at [app.rentcast.io](https://app.rentcast.io/) (user portal — free signup)
2. API documentation available at [developers.rentcast.io/reference/property-data](https://developers.rentcast.io/reference/property-data)

### Pricing (as of April 2026)

| Plan       | Monthly Cost | Requests/mo | Additional Requests |
| ---------- | ------------ | ----------- | ------------------- |
| Developer  | **$0**       | **50**      | $0.20 each          |
| Foundation | $74          | 1,000       | $0.06 each          |
| Growth     | $199         | 5,000       | $0.03 each          |
| Scale      | $449         | 25,000      | $0.015 each         |

For local development and testing, the Developer plan ($0/mo, 50 free calls) covers all reasonable usage — you'll be adding apartments one at a time and won't come close to exhausting 50 calls per month.

### Enabling Enrichment

RentCast enrichment requires setting two environment variables:

```bash
RENTCAST_API_KEY=your_actual_key_here
RENTCAST_ENRICHMENT_ENABLED=true
```

The `RENTCAST_ENRICHMENT_ENABLED` variable acts as a policy gate — even with a valid `RENTCAST_API_KEY`, enrichment is blocked unless this is set to `true`. It defaults to `false`.

### Fallback Behavior

RentCast is **toggleable and optional**. When disabled (default), vendor enrichment calls are blocked at the policy level. Cached vendor data from previous fetches remains available. If `RENTCAST_API_KEY` is empty, `RENTCAST_ENRICHMENT_ENABLED` is false, or the API returns an error:

```go
if c.rentCastKey == "" || strings.TrimSpace(address) == "" {
    return models.VendorResult{}, fmt.Errorf("rentcast unavailable")
}
```

The vendor/suggestion fields remain empty but the rest of the app continues working without any errors or crashes. To enable RentCast enrichment, toggle the `vendor` refresh domain in the frontend UI.

### Sign-up Links

- User portal (free signup): [app.rentcast.io](https://app.rentcast.io/)
- API docs: [developers.rentcast.io](https://developers.rentcast.io/reference/property-data)
- Pricing: [rentcast.io/pricing](https://www.rentcast.io/pricing/)

---

## Environment Variables for Docker Compose

All three keys are read by the compose file using `${VAR:-}` syntax (empty string defaults to no API key):

```yaml
# docker-compose.yml excerpt
environment:
    GOOGLE_MAPS_API_KEY: ${GOOGLE_MAPS_API_KEY:-}
    OPENROUTESERVICE_API_KEY: ${OPENROUTESERVICE_API_KEY:-}
    RENTCAST_API_KEY: ${RENTCAST_API_KEY:-}
```

### Option A: Export in your shell before running compose

```bash
export GOOGLE_MAPS_API_KEY="AIzaSy...your_key"
export OPENROUTESERVICE_API_KEY="your_ors_key"  # optional
export RENTCAST_API_KEY="your_rentcast_key"     # optional

docker compose up --build
```

### Option B: Use a `.env` file alongside `docker-compose.yml`

Create a file called `.env` in the project root (at the same level as `docker-compose.yml`):

```bash
GOOGLE_MAPS_API_KEY=AIzaSy...your_key
OPENROUTESERVICE_API_KEY=your_ors_key  # optional
RENTCAST_API_KEY=your_rentcast_key     # optional
```

Then Docker Compose automatically reads it:

```bash
docker compose up --build
```

> ⚠️ **Important**: Add `.env` to `.gitignore` — never commit API keys to version control. The project's root-level `.gitignore` should already exclude `.env`. If not, verify and add it:
>
> ```bash
> echo ".env" >> .gitignore
> ```

---

## Quick Start: Minimum Viable Setup

To get the full app working with real data in Docker Compose, you only need **one key**:

```bash
export GOOGLE_MAPS_API_KEY="AIzaSy...your_key"
docker compose up --build
```

This gives you:

- ✅ Geocoding (via Nominatim fallback)
- ✅ Transit commute times (via Google Directions API)
- ⚠️ No rental property data (RentCast not configured — vendor section stays empty)
- ✅ Subway scoring (via OSRM walking routes — no ORS key needed for the code path used here)
- ✅ POI convenience scoring (via OSRM walking routes and OpenStreetMap Overpass queries)

### Full Experience Setup

For all features active:

```bash
export GOOGLE_MAPS_API_KEY="AIzaSy...your_key"
export RENTCAST_API_KEY="your_rentcast_api_key_here"
# OpenRouteService is optional — OSRM public router works as a fallback
docker compose up --build
```

---

## Troubleshooting

### `REQUEST_DENIED` on commute refresh

- Your Directions API may not be enabled. Visit [API Library](https://console.cloud.google.com/apis/library) to verify.
- Your billing account may not be linked to the project. Check under [Billing](https://console.cloud.google.com/billing).
- The key may have been restricted to APIs that don't include Directions API. Edit the key restrictions.

### Backend starts but commute tab is empty/erroring

- The `GOOGLE_MAPS_API_KEY` environment variable isn't being read by the container. Verify via:

    ```bash
    docker compose exec backend sh -c 'echo $GOOGLE_MAPS_API_KEY'
    ```

    This should print your key (last 4 characters). If it prints nothing, the env var isn't reaching the container.

### OSRM walking routes failing without OpenRouteService key

- The public OSRM router (`router.project-osrm.org`) can occasionally be slow or return errors under high load. If subway/POI scoring feels unreliable, sign up for an OpenRouteService key.
