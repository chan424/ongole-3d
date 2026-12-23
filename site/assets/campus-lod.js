// Runs in a worker: coarser copies of the campus for seeing it from afar.
import { campus } from "./campus.js";
import { simplify } from "./geo.js";

const { geo } = campus();
for (const cell of [1.6, 0.9, 0.45]) {
  const s = simplify(geo, cell), b = s.b.slice(0, s.n * 20), i = new Uint32Array(s.i);
  postMessage({ cell, b, n: s.n, i }, [b, i.buffer]);
}
close();
