// Map colours under the 3D town, by view. "show" is visibility; the rest are
// MapLibre paint properties.
const major = (hi, main) => ["match", ["get", "k"], ["trunk", "motorway"], hi, main];

export function theme({ night, photo, eye, fly }) {
  const names = !eye && !fly;
  const land = night
    ? { ground: "#20272c", town: "#262d33", industrial: "#272c35", campus: "#26312f", park: "#223a2b", water: "#1c3b52" }
    : { ground: "#f3f1ea", town: "#ecebe6", industrial: "#e6e7ea", campus: "#e9eee2", park: "#c5e6b8", water: "#9fd3ef" };
  const drawn = !photo;
  const road = eye || fly // the town layer draws its own tarmac here
    ? null
    : drawn
      ? night
        ? { edge: "#161b1f", minor: "#4a5058", big: major("#a87f35", "#7c6a45"), dim: 1 }
        : { edge: "#cfd4da", minor: "#ffffff", big: major("#ffd05a", "#ffe9a6"), dim: 1 }
      : { edge: null, minor: "#ffffff", big: major("#ffcf4d", "#ffe7a0"), dim: night ? 0.16 : 0.34 };
  // Over the photo the drawn lines give way to tarmac as you come closer.
  const fade = (o) => (drawn ? o : ["interpolate", ["linear"], ["zoom"], 15.3, o, 16.1, 0]);
  const words = photo || night
    ? { "text-color": "#ffffff", "text-halo-color": "rgba(18,24,28,0.82)", "text-halo-width": 1.5 }
    : { "text-color": "#4b5560", "text-halo-color": "#ffffff", "text-halo-width": 1.7 };
  return {
    ground: { "background-color": land.ground },
    ...Object.fromEntries(["town", "industrial", "campus", "park", "water"].map((k) => [k, { "fill-color": land[k] }])),
    stream: { "line-color": land.water },
    satellite: {
      show: photo,
      "raster-brightness-max": night ? 0.36 : 1,
      "raster-brightness-min": night ? 0 : 0.09,
      "raster-saturation": night ? -0.25 : -0.02,
      "raster-hue-rotate": 0,
      "raster-contrast": 0,
    },
    "road-edge": { show: Boolean(road?.edge), "line-color": road?.edge ?? "#cfd4da" },
    "road-minor": road ? { show: true, "line-color": road.minor, "line-opacity": fade(road.dim) } : { show: false },
    "road-major": road ? { show: true, "line-color": road.big, "line-opacity": fade(Math.min(1, road.dim * 1.6)) } : { show: false },
    "road-dash": { show: false },
    "layer-route-line": { show: names, "line-opacity": ["interpolate", ["linear"], ["zoom"], 17, 0.85, 18.4, 0] }, // close up it would cut through houses; at street level the town layer paints it
    "rail-bed": { show: drawn || eye },
    rail: { show: drawn || eye },
    "road-name": { show: names, ...words },
    "road-ref": { show: names, ...words },
    "area-name": { show: names, ...words },
  };
}
