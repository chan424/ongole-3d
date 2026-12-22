// Bridge between GeoLibre and the explorer page that frames it.
// Both are served from the same origin, so the page can use the map object
// directly. In a cross-origin frame the hand-off throws and nothing is shared.
let timer = 0;

export default {
  id: "ongole-explorer",
  name: "Ongole Explorer",
  version: "1.0.0",
  pluginApiVersion: "^1.0.0",
  engines: ["maplibre"],
  activate(app) {
    clearInterval(timer);
    timer = setInterval(() => {
      const map = app.getMap?.();
      if (!map) return;
      clearInterval(timer);
      if (window.parent === window) return;
      try {
        window.parent.ongoleExplorerReady?.({ map, app });
      } catch {
        // Framed by another origin: leave GeoLibre as a plain viewer.
      }
    }, 60);
  },
  deactivate() {
    clearInterval(timer);
  },
};
