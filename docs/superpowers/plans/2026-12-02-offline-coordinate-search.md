# Offline Coordinate Search Implementation Plan

**Goal:** Let a volunteer enter coordinates in the Map tab and create a pin there, including when the phone has no internet or downloaded map tiles.

**Architecture:** Parse the input locally and keep the search result in React state. Mapbox renders a preview when it can. Reuse `PinModal` and the existing SQLite transaction to save the new pin and queue its future upload. This is a frontend change with no API or database migration.

## Field workflow

1. The Map tab has a top input labeled **Search coordinates**, with a visible search button and an example when empty. The field accepts paste, disables autocorrection, and opens a keyboard that provides coordinate punctuation. The phone's search key submits the same action.
2. On success, dismiss the keyboard, show the latitude and longitude in a compact result panel under the field, and center the map on a temporary marker when available. Keep **Add pin here** in the result panel so a volunteer can continue if the map is blank. A search creates no record.
3. **Add pin here** opens the existing create pin form with the searched coordinates. The volunteer enters a name and selects a village, then saves. Cancel returns to the preview. A successful save removes the temporary marker and leaves the map centered on the location, with the existing **Saved on this device** confirmation. Upload remains the existing manual workflow.
4. Invalid input shows a specific inline error and keeps the entered text available to edit. Editing or clearing the input invalidates the previous preview so it cannot be saved by mistake. Show map errors below the search and preview controls. When saving is temporarily unavailable during a local transfer, explain the reason and keep the preview.

## 1. Define and test the coordinate parser

Files: `features/map/utils/parseCoordinateSearch.ts`, `features/map/utils/parseCoordinateSearch.test.ts`, `shared/utils/coordinates.ts`.

- [x] Define `Coordinates = { lat: number; lng: number }` and `isValidCoordinates(value: Coordinates): boolean`. Require finite numbers, latitude from −90 to 90, and longitude from −180 to 180. Zero is valid on either axis.
- [x] Define `parseCoordinateSearch(input: string): { ok: true; coordinates: Coordinates } | { ok: false; message: string }`. Accept signed decimal latitude then longitude, separated by a comma or whitespace. Accept degrees, minutes and seconds with `N` or `S` on latitude and `E` or `W` on longitude. Allow decimal seconds, spaces or a comma between the pair, and straight or typographic marks copied from a map. Keep address search, map URLs and Plus Codes out of this parser.
- [x] Parse both complete coordinate tokens. Reject missing values, trailing text, unsupported formats, minutes or seconds outside `[0, 60)`, mixed signs and hemispheres, wrong hemisphere axes, and out-of-range results. If a decimal pair fits both common orders, use the advertised latitude-first order and show the preview for confirmation. Preserve numeric precision when saving. Use up to six decimal places in the result panel.
- [x] Test the screenshot's DMS input `13°09'32.1"N 103°21'31.9"E`, which converts to approximately `13.158917, 103.358861`, and test the decimal input `13.158921, 103.358872` separately. Cover south/west input, typographic marks, zero, both range limits, swapped axes where detectable, and partial or malformed input.

## 2. Integrate search, preview, and local save

Files: `features/map/components/CoordinateSearchBar.tsx`, `features/map/components/Map.tsx`, `features/map/components/Map.test.tsx`, `features/pins/components/PinModal.tsx`, `features/pins/components/PinEditor.tsx`, and `features/pins/services/PinService.ts`.

- [x] Add the search header and result panel outside the native `MapView`, within the tab's existing safe area. Use an accessible label, an inline announced error, and touch targets that work with the keyboard open and larger text. Keep **Add pin here** available independently of map rendering or location permission. Check that the header, result, and map error do not overlap controls on a small phone.
- [x] Keep pending search state independent of `mapKey`, map style, and reconnect state. Render the preview in a separate, unclustered Mapbox source so saved pin taps and clustering keep working. Convert to `[lng, lat]` only when passing coordinates to Mapbox. Reapply the search target after the map remounts or the style changes, using camera defaults and a map-ready callback as appropriate. When navigating from **Open Map** on an existing pin, give that new navigation target precedence over an old search preview. For coordinates Mapbox cannot display accurately, keep the literal coordinates and allow local save without preview.
- [x] Route both search creation and long-press creation into the existing `PinModal` with `{ lat, lng }`. Pass an optional success callback through `PinModal` and `PinEditor` so search cancellation and successful save update the preview differently. Prevent duplicate submissions while the save is in flight and retain the preview if the save fails.
- [x] Replace zero-rejecting truthiness checks on the camera, map long-press, and pin editor paths with finite/range validation. Validate again from the existing local create service before the transaction. Update the pin list's **Open Map** guard if necessary for a newly created zero-coordinate pin. The SQLite write and queue insert stay in the current transaction. There is no geocoding, reverse geocoding, GPS lookup, map-style wait, or upload in the new search/save path.
- [x] Extend the Map tests to verify invalid input creates no preview, a submitted result drives the camera in longitude-first order, the create modal gets the exact searched values, editing the input removes a stale preview, cancellation does not create a record, and the **Add pin here** action works when the map emits a load error. Extend local-write coverage to confirm the new pin and queue row store the same coordinates.

## 3. Verify offline behavior on iOS and Android

- [x] Run the focused parser, Map, and local-write tests, then `npm test -- --runInBand`, `npx tsc --noEmit`, and `npm run lint` in `AssetMapping-Frontend`. Expect existing tests for map recovery and pin uploads to keep passing.
- [ ] Use an already set-up device in airplane mode with a completed Streets pack. Search a point inside the pack at a covered zoom, preview it, and save using the existing form. The current preset packs use Streets and cover Srae Ou and Krang Svat. Preserve the map style controls and expose the existing **Use downloaded street map** recovery when relevant.
- [ ] In airplane mode, search the screenshot's coordinate, which is outside both current preset packs, and repeat with no pack installed. Even if the basemap fails, the numeric result and **Add pin here** must work. Deny location permission for one run. Test after relaunch and after a map refresh. Include a fresh install with no connection to confirm the search works when the app's existing local setup has finished.
- [ ] Reopen the app offline and check that the new pin and its single pending upload remain. On a test backend, reconnect and run manual Upload once, verifying the pin's latitude and longitude match within the server's existing single-precision coordinate storage. Also retest long-press pin creation, **Open Map** navigation, and the layer picker.

Mapbox tiles depend on the pack's downloaded area, style, and zoom range. Confirm beforehand which areas need visible offline basemaps. Coordinate lookup and pin saving work independently of that coverage. [Mapbox offline maps](https://docs.mapbox.com/help/dive-deeper/mobile-offline/)

## Development results

- The pack definitions were reused. The test location `12.83, 103.39` is within the current Srae Ou Streets pack.
- All 153 Jest tests passed across 20 suites. TypeScript and lint passed. The Map tests cover starting the pin editor with a map loading error, retaining the preview after cancel, clearing it after save, re-centering after switching to Streets, and the existing navigation and long-press paths.
- A standalone probe on an iPhone 16 simulator used the actual Expo SQLite database and the production parser and pin service. The probe replaced the JavaScript network function with one that rejects requests. It saved `12.83, 103.39` with zero network calls. After terminating and relaunching the probe, the same pin and one pending create operation remained. SQLite reported a healthy database and matching coordinates in the pin and queued payload.
- The iOS and Android Hermes bundles compiled. The app launched on the iPhone simulator. Xcode's UI test service failed to connect on iOS 18.6 and 26.5, so the end-to-end interaction with actual downloaded tiles in airplane mode remains unverified. No Android runtime was available for a device test.
