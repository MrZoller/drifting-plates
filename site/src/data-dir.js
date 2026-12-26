// Where the data bundle is served from, as a path under the site's own folder.
//
// The build serves the bundle from a folder named after its contents (vite.config.js), so the host
// can tell browsers to keep every data file for good: a rebuilt bundle gets a new address by itself,
// and no visitor ends up with old data under new code. The dev server, and anything else that runs
// the source unbuilt, reads the folder the data build writes.
export const DATA_DIR = typeof __DATA_DIR__ === 'string' ? __DATA_DIR__ : 'data/v1/';
