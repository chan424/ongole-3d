// GeoLibre draws its map without edge smoothing. Ask for it before it starts.
const plain = HTMLCanvasElement.prototype.getContext;
HTMLCanvasElement.prototype.getContext = function (kind, options) {
  return plain.call(this, kind, kind === "webgl2" ? { ...options, antialias: true } : options);
};
