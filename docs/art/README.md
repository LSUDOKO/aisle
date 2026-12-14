# Banner art provenance

`aisleHero.ts` is the Anidoodle still source that drew `../../store/banner-1200x600.png`
(flat-vector style, 1200×600, brand palette #0B1F14 / #12B76A / receipt cream).

Reproduce: scaffold or open any Anidoodle engine project, drop this file into
`src/canvas-core/`, then run `node tools/still.mjs aisleHero --scale 2` and downscale to 1200×600.
The render is deterministic (`reproducible` printed by the tool; md5 in the run log).

Excluded from the app's `tsconfig` — it is art provenance, not app code.
