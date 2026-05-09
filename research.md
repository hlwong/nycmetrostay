# Research: Google Maps URL API — Coordinate Support

## Summary

Yes, Google Maps fully supports raw `lat,lng` coordinates in URL parameters for both location search and directions. Your current implementation (`?q=lat,lng`) works, but the official cross-platform format is `/search/?api=1&query=lat,lng`, which deep-links into the Google Maps mobile app. Directions also accept coordinate pairs as `origin`/`destination`. The main caveat is that Google _recommends_ including a `query_place_id` for known places — not applicable for apartment coordinates.

## Findings

1. **Coordinates in search/location URLs: fully supported.** Both `?q=lat,lng` and `/search/?api=1&query=lat,lng` accept comma-separated decimal latitude/longitude (e.g., `40.726,-73.985`). They drop a pin at that location. [Google Maps URLs Docs](https://developers.google.com/maps/documentation/urls/get-started)

2. **Coordinates in directions: fully supported.** The `/dir/?api=1` endpoint accepts `origin=lat,lng` and `destination=lat,lng` (or a mix of coordinates and place names). Example: `https://www.google.com/maps/dir/?api=1&origin=40.726,-73.985&destination=40.758,-73.985&travelmode=transit`. [Google Maps URLs Docs — Directions](https://developers.google.com/maps/documentation/urls/get-started#directions-action)

3. **Three coordinate URL formats exist, with different behaviors:**
    - **`?q=lat,lng`** — Classic search query. Works everywhere, drops a pin. Your current `buildApartmentMapsUrl` and `buildPOIMapsUrl` use this. Slightly "legacy" but fully functional.
    - **`/search/?api=1&query=lat,lng`** — Official cross-platform Maps URL (introduced ~2017). The `api=1` flag tells Google Maps to interpret the URL as an intent, enabling deep-linking into the mobile app. Otherwise identical behavior.
    - **`/@lat,lng,zoom`** — Centers the map at coordinates **without dropping a pin**. Google's own "share" button generates URLs like `https://maps.app.goo.gl/...` which redirect to a complex `@lat,lng,17z/data=...` format. Not suitable for your use case (no pin). [Stack Overflow — URL parameters](https://stackoverflow.com/questions/2660201/what-parameters-should-i-use-in-a-google-maps-url-to-go-to-a-lat-lon)

4. **Lat/lng ordering:** Latitude first, longitude second. Must be decimal format (not DMS). Negative for west/south. Example: `40.726,-73.985` for New York.

5. **Google's official recommendation:** "Avoid using only latitude/longitude coordinates in the query parameter when your goal is to display a specific place's details." They suggest appending `query_place_id` for known places. This is irrelevant for apartments without Place IDs — coordinates are the correct input. [Google Maps Architecture Docs](https://developers.google.com/maps/architecture/maps-url)

6. **Current implementation assessment:** `buildApartmentMapsUrl` uses `?q=lat,lng` — correct and working. `buildCommuteMapsUrl` uses `/dir/?api=1&origin=lat,lng&destination=ADDRESS&travelmode=transit` — correct and follows the official format. `buildPOIMapsUrl` uses `?q=lat,lng` — correct.

7. **The `?q=` vs `/search/?api=1` debate:** The `api=1` variant has two advantages: (a) guaranteed mobile app deep-link behavior on Android/iOS, (b) it's the officially documented way. The `?q=` variant is simpler, shorter, and has worked since ~2005. Both are stable and neither is deprecated.

## Sources

- **Kept:** [Google Maps URLs — Get Started (developers.google.com)](https://developers.google.com/maps/documentation/urls/get-started) — Official documentation for all URL actions, parameter formats, and coordinate support.
- **Kept:** [Google Maps URLs Architecture (developers.google.com)](https://developers.google.com/maps/architecture/maps-url) — Confirms caveat about coordinate-only queries and `query_place_id` recommendation.
- **Kept:** [Stack Overflow — What parameters for lat-lon (276 upvotes)](https://stackoverflow.com/questions/2660201/what-parameters-should-i-use-in-a-google-maps-url-to-go-to-a-lat-lon) — Comprehensive community reference for all URL parameter formats.
- **Kept:** [GoToAppleMaps — Google Maps URL Formats Explained](https://gotoapplemaps.com/guides/google-maps-url-formats-explained/) — Clear comparison of coordinate, search, and directions URL formats.
- **Kept:** [Stack Overflow — Create Google Maps links based on coordinates](https://stackoverflow.com/questions/30544268/create-google-maps-links-based-on-coordinates) — Confirms `/search/?api=1&query=lat,lng` drops a pin (unlike `@lat,lng` format).
- **Kept:** [Stack Overflow — Directions with lat/long](https://stackoverflow.com/questions/45116011/generate-a-google-map-link-with-directions-using-latitude-and-longitude) — Confirms coordinates work in directions URLs.
- **Kept:** [Moz — Everything You Never Wanted to Know About Google Maps' Parameters](https://moz.com/blog/everything-you-never-wanted-to-know-about-google-maps-parameters) — Deep dive into legacy URL parameters, confirms lat/lng in `q=`.
- **Dropped:** Google Maps Community threads about "only shows lat/long" — User support issues, not API documentation.
- **Dropped:** SerpApi/Medium articles — Third-party scraping context, not relevant to URL construction.
- **Dropped:** LinkedIn/Reddit/Facebook posts — Informal, no authoritative value.

## Gaps

- **Place ID integration:** If apartments ever get Google Place IDs (e.g., from a Places API integration), adding `query_place_id` to URLs would improve pinpoint accuracy per Google's recommendation. Not actionable now.
- **Zoom level control:** The current `?q=lat,lng` format doesn't allow specifying zoom level. The `@lat,lng,zoom` format does, but only centers the map (no pin). Hybrid approaches (combining `?q=` with `?z=`) are unreliable — this is a known limitation.
- **Mobile vs. desktop behavior differences:** `?q=lat,lng` opens in browser → redirects to Maps app on mobile. `/search/?api=1&query=lat,lng` opens Maps app directly. Exact behavior varies by OS/browser. Both work. Not tested for your specific target platforms.
