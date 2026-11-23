# COETMap

COET's map for web, iOS and Android, with the [ImmersiveMap](https://github.com/artembobkin/ImmersiveMap)
look: the whole planet from OpenStreetMap, a globe when zoomed out that flattens into a
tilted 3D city with extruded buildings, terrain, fog and sky.

| Platform | Package | Drawn by | Data |
| --- | --- | --- | --- |
| Web | `web/` — `@coet/map` (ES module) | MapLibre GL JS 6.15.0 | OpenFreeMap vector tiles (OpenMapTiles schema), Mapterhorn terrain |
| iOS / macOS | `ios/COETMap/` — Swift package `COETMap` | ImmersiveMap 0.9.0 (Swift + Metal) | ImmersiveMap's hosted Protomaps archive |
| Android | `android/coetmap` — Gradle module `com.coet.map` | MapLibre Native 13.7.1 | Same style and tiles as web |

No API keys or accounts are needed for any of them.

## One contract, three platforms

- **Palette roles** (`shared/palette.roles.json`): the library holds no colors. Each app maps
  its own design tokens onto these 17 roles (land, water, park, building, label, …).
- **Style** (`shared/style.template.json`): one MapLibre style used by web and Android, with a
  double-braced placeholder for every role and for the sources in `shared/sources.json`.
  iOS applies the same roles to ImmersiveMap's built-in theme instead.
- **Camera**: `{ lat, lon, zoom, bearing, pitch }`, bearing and pitch in radians, as in
  ImmersiveMap. Every platform has `jump`, `fly` (1.35 s default; web and iOS also take
  `overviewFirst`, which rises over the map and dives at the target), `cancelFlight`,
  `zoomBy`, `resetNorth`, `toggleTilt` and a camera-changed callback.
- **Markers**: native views (DOM element, SwiftUI view, composable) pinned to coordinates.
- **Overlays** (web and Android): GeoJSON drawn as `extrusion`, `fill`, `line` or `circle`.
  Each feature carries its own paint in properties: `color`, and `height` / `base` (meters)
  for extrusions. Plus `image`: a picture draped on the ground between four corners
  (a blurred data field, say), optionally `beneath` the roads or the buildings.
- **Ground images** (iOS): ImmersiveMap has no raster overlays, so `COETMapView(groundImages:)`
  lays each picture as a one-quad scene model just above the ground. Buildings rise through it
  and shadow it; it draws opaque and hides the streets under it, so bake soft edges onto the
  land color.

## Web

```js
import { COETMap, resolveCssPalette } from '@coet/map';

const map = new COETMap(element, {
  camera: { lat: 33.415, lon: -111.83, zoom: 13, bearing: 0, pitch: 1 },
  palette: resolveCssPalette(element, { land: 'var(--my-ground)', /* …every role… */ }),
  overlays: [{ id: 'scores', type: 'extrusion', data: featureCollection }],
  onCameraChange: (p) => {}
});
map.fly({ lat: 40.71, lon: -74.0, zoom: 15 }, { duration: 4, altitudeStyle: 'overviewFirst' });
map.addMarker({ lat, lon, element });
map.setPalette(nextPalette); // e.g. on a light/dark switch
```

### Info view (web only)

```js
// Buildings and streets inside a 9 km square take the color of a 0..1 grid (rows north→south,
// columns west→east, bilinear between cell centers); everything outside keeps the palette.
map.setInfoColoring({
  area: { center: { lat: 33.4152, lon: -111.8315 }, spanMeters: 9000 },
  values,                                  // number[][]
  stops: ['#1A9850', '#FEE08B', '#D73027'], // spread evenly over 0..1
  buildings: true, roads: true
});
map.setStations({ kind: 'police', color: '#8B5CF6' }); // glowing dots for an OSM POI class
map.setInfoColoring(null); map.setStations(null);      // back to the plain map
```

OpenFreeMap merges buildings into a few multipolygons per tile and roads into long lines,
so one feature id covers many buildings; feature-state can't color them one by one. The map
instead reads the loaded tiles, splits them into single footprints and ~60 m road pieces,
and draws colored copies over the originals (footprints 0.6 m wider and taller, lines a
hair wider). The copies follow the tiles on screen, rebuilt ~0.3 s after new tiles land
(about 70 ms for a whole 9 km square). Buildings show from zoom 13, as on the base map;
the tiles carry police stations and most other POIs only from zoom 14, so station dots
appear from there.

`maplibre-gl` is a peer dependency (pin `6.15.0`). With Vite:

- add `optimizeDeps.exclude: ['maplibre-gl']`, because MapLibre loads its worker from a file
  next to its own module and pre-bundling breaks that;
- add `resolve.dedupe: ['maplibre-gl', '@coet/map']`;
- add this folder to `server.fs.allow` when the package is linked from outside the app.

Import it in the browser only (for example `import('@coet/map')` inside `onMount`).

## iOS

```swift
.package(path: "<path>/COETMap/ios/COETMap")   // iOS 18 / macOS 15

COETMapView(camera: COETMapCamera(latitude: 33.415, longitude: -111.83, zoom: 13, pitch: 1),
            palette: palette, controller: controller, markers: places) { place in
    PinView(place)
}
```

Building needs Xcode's Metal toolchain (`xcodebuild -downloadComponent MetalToolchain`), and
the first build asks you to trust ImmersiveMap's shader plugin
(`-skipPackagePluginValidation` on the command line).

## Android

```kotlin
// settings.gradle.kts
include(":coetmap")
project(":coetmap").projectDir = file("<path>/COETMap/android/coetmap")

COETMap(camera = COETMapCamera(33.415, -111.83, 13.0, pitch = 1.0), palette = palette,
        markers = places, overlays = overlays) { place -> Pin(place) }
```

The module packages `shared/` as assets.

## What each platform can't do yet

- **Android**: no globe and no 3D terrain mesh. MapLibre Native's stable 13.x draws Web
  Mercator only, with globe support only in its preview builds. Hillshade, tilt and 3D
  buildings work.
- **iOS**: no GeoJSON overlays. ImmersiveMap 0.9.0, the latest release, has no layers API
  yet; it lands upstream after 0.9.0. No terrain relief either (also post-0.9.0). Markers,
  globe, tilt, 3D buildings, shadows, fog and atmosphere work.
- **Data**: web and Android read OpenFreeMap's public planet; iOS reads ImmersiveMap's
  hosted archive, so streets and buildings can differ slightly. To use one dataset
  everywhere, self-host a Protomaps PMTiles archive, point iOS at it with `.tileArchive(_:)`,
  and give web/Android a Protomaps-schema style.
- **Map labels** use the tile host's Noto Sans glyphs, not the app's typeface: WebGL maps
  draw text from glyph files, not CSS fonts.

## Credits and licenses

- ImmersiveMap: MIT, © 2025-2026 ImmersiveMap contributors (`LICENSE.ImmersiveMap`).
- MapLibre GL JS and MapLibre Native: BSD-3-Clause.
- Map data © OpenStreetMap contributors (ODbL), © OpenMapTiles, served by OpenFreeMap.
- Terrain © Mapterhorn.

The maps show these credits in their attribution controls: on web as the collapsed ⓘ
button (one click opens them; pass `attribution: 'expanded'` to start open), on Android as
MapLibre's ⓘ button, on iOS as ImmersiveMap's small badge. The licenses require a credit on
or next to every map, so don't remove the control; if you hide it, show the same credits
yourself next to the map.
