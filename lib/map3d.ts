import type { StyleSpecification } from "maplibre-gl";
// Musi's own look for the 3D map. The streets and buildings are OpenStreetMap data, served free by OpenFreeMap with no key.
const T = "https://tiles.openfreemap.org", bold = ["Noto Sans Bold"], name = ["coalesce", ["get", "name:en"], ["get", "name"]];
const road = (id: string, kinds: string[], colour: string, wide: [number, number, number, number], minzoom: number, blur = 0, opacity = 1) => ({ id, type: "line", source: "map", "source-layer": "transportation", minzoom, filter: ["all", ["match", ["geometry-type"], ["LineString", "MultiLineString"], true, false], ["match", ["get", "class"], kinds, true, false]], layout: { "line-cap": "round", "line-join": "round" }, paint: { "line-color": colour, "line-blur": blur, "line-opacity": opacity, "line-width": ["interpolate", ["exponential", 1.5], ["zoom"], wide[0], wide[1], wide[2], wide[3]] } });
const label = (id: string, kinds: string[], size: number[], minzoom: number, maxzoom: number, colour: string) => ({ id, type: "symbol", source: "map", "source-layer": "place", minzoom, maxzoom, filter: ["match", ["get", "class"], kinds, true, false], layout: { "text-field": name, "text-font": bold, "text-size": ["interpolate", ["linear"], ["zoom"], minzoom, size[0], maxzoom, size[1]], "text-max-width": 8, "symbol-sort-key": ["coalesce", ["get", "rank"], 99] }, paint: { "text-color": colour, "text-halo-color": "#0a0618", "text-halo-width": 1.6 } });
export const mapStyle = {
  version: 8, projection: { type: "globe" }, glyphs: `${T}/fonts/{fontstack}/{range}.pbf`,
  sources: { map: { type: "vector", url: `${T}/planet`, attribution: '<a href="https://openfreemap.org" target="_blank" rel="noopener">OpenFreeMap</a> © <a href="https://openmaptiles.org" target="_blank" rel="noopener">OpenMapTiles</a> © <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a>' } },
  sky: { "sky-color": "#1b0b45", "horizon-color": "#a855f7", "fog-color": "#2a1160", "sky-horizon-blend": 0.6, "horizon-fog-blend": 0.5, "fog-ground-blend": 0.75, "atmosphere-blend": ["interpolate", ["linear"], ["zoom"], 0, 1, 6, 0.6, 10, 0] },
  light: { anchor: "viewport", color: "#f0d9ff", intensity: 0.45, position: [1.4, 200, 40] },
  layers: [
    { id: "land", type: "background", paint: { "background-color": ["interpolate", ["linear"], ["zoom"], 1, "#4c1d95", 5, "#33156b", 10, "#1a0f33"] } },
    { id: "green", type: "fill", source: "map", "source-layer": "landcover", minzoom: 8, filter: ["match", ["get", "class"], ["wood", "grass"], true, false], paint: { "fill-color": "#1f2f4a", "fill-opacity": 0.55 } },
    { id: "park", type: "fill", source: "map", "source-layer": "park", minzoom: 9, paint: { "fill-color": "#164e4a", "fill-opacity": 0.45 } },
    { id: "water", type: "fill", source: "map", "source-layer": "water", paint: { "fill-color": ["interpolate", ["linear"], ["zoom"], 1, "#120a2e", 6, "#0d1038", 12, "#0b1a4a"] } },
    { id: "border", type: "line", source: "map", "source-layer": "boundary", filter: ["all", ["==", ["get", "admin_level"], 2], ["!=", ["get", "maritime"], 1]], paint: { "line-color": "#d8b4fe", "line-opacity": 0.55, "line-width": ["interpolate", ["linear"], ["zoom"], 1, 0.6, 8, 1.8] } },
    road("minor", ["minor", "service"], "#4b3585", [13, 0.6, 18, 12], 13),
    road("street", ["secondary", "tertiary"], "#7e4fd0", [9, 0.4, 18, 18], 9),
    road("main-glow", ["primary", "trunk", "motorway"], "#ec4899", [6, 2, 18, 50], 7, 8, 0.3),
    road("main", ["primary", "trunk"], "#d66bf0", [7, 0.5, 18, 22], 7),
    road("motorway", ["motorway"], "#ff8bc6", [5, 0.5, 18, 26], 5),
    { id: "buildings", type: "fill-extrusion", source: "map", "source-layer": "building", minzoom: 14, filter: ["!=", ["get", "hide_3d"], true], paint: { "fill-extrusion-color": ["interpolate", ["linear"], ["coalesce", ["get", "render_height"], 6], 0, "#3a2470", 20, "#5b34b0", 60, "#9333ea", 150, "#ec4899"], "fill-extrusion-height": ["interpolate", ["linear"], ["zoom"], 14, 0, 14.8, ["coalesce", ["get", "render_height"], 6]], "fill-extrusion-base": ["interpolate", ["linear"], ["zoom"], 14, 0, 14.8, ["coalesce", ["get", "render_min_height"], 0]], "fill-extrusion-opacity": 0.92, "fill-extrusion-vertical-gradient": true } },
    label("villages", ["village", "suburb"], [10, 14], 11, 16, "#c4b5fd"), label("towns", ["town"], [10, 17], 7, 15, "#ddd6fe"), label("cities", ["city"], [11, 24], 3.5, 14, "#ffffff"), label("countries", ["country"], [10, 20], 1.5, 6, "#f5d0fe"),
  ],
} as unknown as StyleSpecification;
