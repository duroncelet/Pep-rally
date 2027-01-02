# Garden Planner — September 23 update

## Research reference

Strong match for the farmer example: [How I Farm with Claude](https://www.reddit.com/r/ClaudeAI/comments/1u789vm/how_i_farm_with_claude/), by Otherwise_Pear_2472. The author describes a season plan, diary, unresolved tasks, findings, protocols and sensor logs. The related [sweet-potato post](https://www.reddit.com/r/ClaudeAI/comments/1vx6fyn/what_i_built_with_claude_sweet_potatoes/) describes weather-informed recommendations. This does not establish a partnership or prove this was the exact originally referenced post.

## Implemented

- Garden map: individually named and sized raised beds, in-ground beds, containers and indoor trays; four editable crop zones per plot; custom crops; add/remove/undo. Zones are a schematic, not calculated spacing, yield or plant count.
- Journal: dates, activity categories, plot association, edit, filter, remove/undo. Garden Markdown and customization exports include entries.
- Weather: explicit location disambiguation, seven-day forecast, temperature unit selector, retrieval timestamp, timeout and incomplete-data handling, source attribution. Care suggestions remain conservative rules, not automatic irrigation or fertilizer prescriptions.
- Existing v1/v2 saves migrate to v3 plots without inventing crops. Sign-in persistence uses the existing garden-hub JSON storage; no database migration required.

## Verification and remaining boundaries

35 tests and production build pass. Live guest walkthrough verified two raised beds, crop-zone selection, plot-associated journal entry, and real Austin forecast. A forecast-high unit conversion mismatch found in that walkthrough was corrected. Signed-in save/reload and downloaded-file contents still need end-to-end browser checks. Forecast API access/licensing should be reviewed for commercial scaling. No sensor connector, automatic scheduling, frost-calendar calculation, image diagnosis or background AI agent is implemented.

## January 1, 2027 consumer QA and next gate
A synthetic Los Angeles container plan verified that two pots and three selected crops leave a clear unplaced-crop warning, but the old setup summary incorrectly described 8 × 4-foot containers and the map appeared below sharing controls. Corrected new container defaults to a single 1 × 1-foot growing position, moved the map before share/preview, and added direct planting-calendar access. Existing plot grids are not migrated or reset.

Added approximate outdoor seed/transplant windows for six vegetable crops in four California growing regions, from the [UC Master Gardener planting guide](https://www.ucanr.edu/program/uc-master-gardener-program/time-planting). Explicitly identified common California cities get a region suggestion that gardeners can change; no individual USDA zone or frost date is guessed. The regional guide is preserved in printable/shared outcomes. Qualified weather city searches now honor state/country instead of presenting unrelated matches.

Open-Meteo's [free API terms](https://open-meteo.com/en/terms) restrict commercial use. The existing free Garden preview currently uses it; before paid Garden access or broad commercial marketing, switch runtime U.S. forecast/geolocation to appropriately licensed sources (NWS, offline city catalog, verified postal-code lookup) or secure approved commercial terms, keeping missing forecasts honest. No paid weather provider or expense is enabled by this change.

### No-cost weather provider replacement (Jan 1 evening)
Replaced the legacy Open-Meteo live Garden forecast and the Bachelorette's remaining geocoding fallback. U.S. forecasts now use the [NWS API](https://www.weather.gov/documentation/services-web-api) (official open-data guidance says it is free to use for any purpose), attributed GeoNames offline city records, and [Census ZCTA](https://www.census.gov/programs-surveys/geography/guidance/geo-areas/zctas.html) geographic centroids for five-digit U.S. ZIP searches. Two bounded NWS calls per uncached city request; ZIP searches add one Census lookup. No weather subscription or API key. Forecasts are approximate hourly-derived estimates, not measurements. Missing rain/wind values stay unknown and cannot generate dry-week advice. International garden maps/calendars/journals still work; live local forecasts are not connected internationally. Actual provider test returned seven forecast days for Los Angeles and ZIP 10001, including honest missing longer-range precipitation values. NWS data and Census locations remain attributed and do not imply agency endorsement.
