# SHIBATA GEO PULSE

**Launch the app: [https://kumi0708.github.io/shibata-geo-pulse/](https://kumi0708.github.io/shibata-geo-pulse/)**

**Language: [日本語](README.md) | English**

**Numbers become the shape of a city.**

SHIBATA GEO PULSE is a web app for exploring a real [OpenGeoWorld](https://urbangeoanalytics.com/opengeoworld/) export for Shibata, Niigata, Japan, in 3D. Switch between buildings, terrain, urban density, roads, green space, and water. See spatial patterns through shape and color while checking the underlying numbers and data sources. Its console inspired interface puts the 3D scene at the center.

OpenGeoWorld 1.0.1 GeoJSON and GLB exports for Shibata Station front and Shibata City Hall, each with a 500 m radius, are bundled. The station front is shown at launch; switch areas at the top. You can also load your own GLB, GeoJSON, and 3D Tiles data. Rendering and calculations run in the browser; using the app does not require a backend or an API key.

> **Coverage:** The bundled data covers only the 500 m areas around Shibata Station front and City Hall. OpenGeoWorld estimated every building height in these exports; these are not measured heights. Building counts and density figures are **not** citywide totals.

## Getting started

Install Node.js and npm, then run these commands from the repository root:

```bash
npm install
npm run dev
```

Open the local URL printed by Vite in a WebGL capable browser. Run `npm run build` to create static production files in `dist/`. They can be hosted as a static site.

## Interface and controls

| Area | Purpose |
| --- | --- |
| Left side / top on mobile | Select one of six visualization modes |
| Center | Interactive 3D scene |
| Right side | `OVERVIEW` statistics, `INSPECTOR` feature attributes, and `SOURCES` provenance |
| Bottom | Mode specific color, scale, filter, and rendering quality controls |
| Top | Import local files and 3D Tiles |

Drag with the left mouse button to rotate, drag with the right button to pan, and use the scroll wheel to zoom. Click a feature to inspect its attributes, or double click it to move the view closer. “視点をリセット” resets the camera. On mobile, “情報を見る” opens the information panel.

The “レイヤー” control overlays roads, green space, and water from the OpenGeoWorld export. In terrain mode, it can also overlay the exported buildings; overlaid features follow a separately bundled DEM5A elevation surface. The app does not verify that imported local data shares coordinates with the bundled layers, so these overlays are restricted while local data is active.

“PNG保存” saves the current 3D view. With “情報を含める” enabled, the image includes the app name, mode, source, and key figures. Rendering quality can be set to power saving, standard, or high quality.

## Visualization modes

### 01 Building Spectrum

Extrudes building polygons and maps numeric attributes to color. The OpenGeoWorld estimated building height is selected by default. Switch to “OpenGeoWorld 3Dモデル” to view the exported GLB with terrain and aerial imagery. Switch back to “地物・属性” to inspect individual features. Filter buildings by minimum and maximum height or usage code, and use `COLOR BY` to choose another numeric attribute. Coloring by footprint area does not change the 3D height when a building height in meters is available.

The panel shows the building count, mean, minimum, maximum, median, and missing count for the selected attribute, total building footprint area, data quality categories, and a distribution chart. Selecting a bar changes the color range, but does not alter the original statistics. Turning off “生成データを含む” excludes features marked `quality: generated`.

### 02 Terrain Pulse

Colors terrain derived from Geospatial Information Authority of Japan DEM5A data by elevation or slope. Adjust vertical exaggeration, elevation color range, and contour visibility. The panel shows minimum, maximum, and mean elevation, elevation difference, mean and maximum slope, valid samples, and missing samples. Vertical exaggeration changes appearance; reported elevation values remain in meters.

### 03 Urban Density

Aggregates building footprints into a grid and renders density with color and point effects. Adjust grid width from 100 to 500 meters, point size, and glow strength. The panel shows the building count, maximum and mean count density per cell, total footprint area, and footprint area ratio. The ratio uses the total area of cells containing buildings as its denominator.

### 04 Road Network

Colors OpenStreetMap roads by road type. Switch between network and road density views, filter by type, and toggle railways and derived junctions. The panel shows road length, length by road type, and road length per unit area. Road density divides the length within each 100 to 500 meter grid cell by that cell’s area.

A derived junction is a shared coordinate where at least three road branches connect. Because of grade separated crossings and lines that have not been split, this is not necessarily the number of physical intersections.

### 05 Green Structure

Displays tree points and green space polygons from the OpenGeoWorld export. Of 373 tree points, 372 are generated placements in woods and parks and one is at a mapped OSM position. Turn off “生成樹木を含む” to exclude generated tree placements from the view and density calculation. The point density view counts points within 100 to 500 meter grid cells. The panel shows tree point records, green space polygons, and registered green space area. Tree point records are **not** a count of actual trees.

### 06 Water Structure

Displays rivers, waterways, and water polygons from the OpenGeoWorld export. The panel shows registered river and waterway records and length, plus water polygons and area. Overlay water in terrain mode to inspect its position relative to elevation.

## Bundled data and attribution

The app opens with Shibata Station front; switch to City Hall at the top. On December 5, 2026, the official OpenGeoWorld 1.0.1 app generated a 500 m radius around the station underpass (37.9439691° N, 139.3349158° E). Original exports are `public/data/shibata-station-opengeoworld-original.geojson` and `public/data/shibata-station-opengeoworld.glb`. Clipped layers contain 110 buildings, 282 road segments, 14 railway segments, 339 tree points, and 36 green space polygons. There are no water features in this export, so Water mode is unavailable at Station front. Station terrain mode uses 12,288 valid GSI DEM5A samples obtained separately.

The table below describes City Hall.

On December 5, 2026, the official OpenGeoWorld 1.0.1 web app was used to build a 500 m radius around Shibata City Hall (37.9479889° N, 139.3270724° E). The original exports are bundled as `public/data/shibata-opengeoworld-original.geojson` and `public/data/shibata-opengeoworld.glb`. Some roads in the original GeoJSON extend beyond the selected area, so app layers are clipped to the export's area polygon. The original feature `source`, `*_from`, and OpenGeoWorld attribution are retained.

| Dataset | Initial content | Quality and source |
| --- | --- | --- |
| Buildings | 216 polygons | All heights are estimated; outlines come from OSM vector tiles |
| Roads | 312 lines clipped to the selected area | Mapped from OSM; widths are estimated by OpenGeoWorld |
| Trees and green space | 373 tree points and 29 green space polygons | One tree is mapped, 372 are generated placements; green space outlines are mapped |
| Water | 2 polygons | Outlines are mapped; water level is estimated |
| Railways | No feature within the selected area | No railway layer is shown initially |
| Terrain mode | A separately sourced GSI DEM5A dataset with 12,276 valid elevations and 12 missing samples excluded | [GSI tile catalog](https://maps.gsi.go.jp/development/ichiran.html), [elevation tile specification](https://maps.gsi.go.jp/development/demtile.html) |

The OpenGeoWorld GLB contains GSI DEM terrain and GSI aerial imagery. The GeoJSON building field `total_height_m` combines minimum height, eaves height, and roof height, and retains `height_from: estimated`. See the [official project page](https://urbangeoanalytics.com/algorithms-softwares/opengeoworld/) and [source repository](https://github.com/perezjoan/opengeoworld) for OpenGeoWorld and source terms. OSM data is © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), ODbL 1.0. The app's `SOURCES` panel also shows provenance and attributes.

The former PLATEAU buildings remain in the repository but are not used for initial display. If the OpenGeoWorld building preload fails, the app falls back to 397 OSM building outlines.

## Importing your own data

Use “＋ データを読み込む” at the top or drag files onto the app to import multiple `.geojson`, `.json`, and `.glb` files. An OpenGeoWorld mixed layer GeoJSON export is split into building, road, tree, and water layers and clipped to the bounding box of its declared area. The first local import replaces the bundled view. “初期データに戻す” restores the bundled buildings. For failed imports, the app displays the filename and reason.

### GeoJSON

The importer accepts a `FeatureCollection` with Point, MultiPoint, LineString, MultiLineString, Polygon, or MultiPolygon geometry. It detects numeric `properties` for coloring and statistics. Coordinates must be WGS84 longitude and latitude. A file explicitly declaring another coordinate system is rejected. When no coordinate system is declared, the app assumes WGS84 and says so in `SOURCES`.

Layer type is inferred from the filename or metadata. If it is classified incorrectly, change it in `SOURCES`. An imported height value is used for 3D building height only when its unit is confirmed to be meters; otherwise it can still be used for color.

### GLB

The GLTFLoader displays the model. The app does not infer building use or height from mesh names. When a GeoJSON file is also present, GLB display is initially held back because the origins may differ. Enable “GLBを手動で重ねる” in `OVERVIEW` to set east–west, vertical, and north–south offsets in meters, scale, and rotation relative to the GeoJSON center. Check alignment visually. Attributes are not linked automatically between GLB and GeoJSON.

### 3D Tiles

Use “3D Tiles” at the top to enter a `tileset.json` URL or select a local folder containing `tileset.json` and its related files. Remote URLs require CORS permission from the host. If tile attributes cannot be verified, the app does not generate building count or height statistics from the tiles.

## Interpreting numbers and quality

- Data quality is displayed as **measured, mapped, estimated, generated, or unknown**. This classification comes from the input data; the app does not independently certify accuracy.
- Building footprint area, road and river length, green and water area, and grid density are values derived from coordinates, not direct survey measurements.
- Missing attributes are shown as missing data or included in missing counts. Unknown values are not filled in as measured values.
- `INSPECTOR` shows a clicked feature’s actual `properties`. The app does not infer building attributes from GLB or 3D Tiles without usable attributes. Statistics displayed with the bundled GLB come from its companion OpenGeoWorld GeoJSON.
- Loading a local GeoJSON file does not automatically replace the bundled terrain or road data with data for the imported location.

## Regenerating the bundled data

Python, `pyproj`, `shapely`, and network access to the data sources are required.

```bash
python3 -m pip install pyproj shapely
python3 scripts/build-plateau-preload.py
python3 scripts/build-terrain.py
python3 scripts/build-osm-layers.py
python3 scripts/prepare-opengeoworld.py <export.geojson>
```

After downloading GeoJSON and GLB for Shibata from the official OpenGeoWorld web app, run `python3 scripts/prepare-opengeoworld.py <downloaded GeoJSON>` to regenerate clipped app layers while preserving provenance. The PLATEAU script regenerates the former building data. OSM fallback buildings are a bundled snapshot.

## Technology and project layout

React and TypeScript manage the interface; Three.js renders the 3D scenes. GLB uses GLTFLoader, while Turf.js and related utilities process GeoJSON bounds, areas, and lengths. `3d-tiles-renderer` handles 3D Tiles. Vite handles development and builds; Vitest runs tests.

| Path | Purpose |
| --- | --- |
| `src/App.tsx` | Interface, modes, filters, and statistics |
| `src/scene/` | GeoJSON, terrain, and 3D Tiles rendering |
| `src/loaders/` | GLB, GeoJSON, and 3D Tiles import |
| `src/processing/` | Statistics, coordinates, density, and road network calculations |
| `public/data/` | Bundled Shibata data loaded at startup |
| `scripts/` | Bundled data generation |
| `tests/` | Data processing and loader tests |

## Verification

```bash
npm run build
npm test
npm audit --audit-level=moderate
```

The build checks TypeScript and creates the production bundle. Tests cover statistics, bundled data, road and green density, terrain sampling, 3D Tiles, and other processing.
