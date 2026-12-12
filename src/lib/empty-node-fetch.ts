/**
 * Browser shim for `node-fetch`, aliased in astro.config.ts (vite.resolve.alias).
 *
 * @tensorflow/tfjs-core's package.json `browser` field maps `node-fetch`
 * to `false` (i.e. "stub it out in browsers" — tfjs uses the global fetch
 * instead). Vite dev wasn't honoring that, so the real node-fetch ESM got
 * loaded in the browser and failed on Node builtins (`stream` externalized).
 * This empty module mirrors the browser-field stub: default export is
 * undefined, exactly as if node-fetch were absent.
 */
export default undefined;