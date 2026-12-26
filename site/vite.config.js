import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';

const here = path.dirname(fileURLToPath(import.meta.url));
const SOURCE = 'data/v1';      // where the data build writes the bundle, under public/

// The name the built site serves the bundle under: the first 16 hex digits of the SHA-256 of its
// manifest, which lists the SHA-256 of every other file in it. Null when there is no bundle.
export function bundleName(folder = path.join(here, 'public', SOURCE)) {
  const manifest = path.join(folder, 'manifest.json');
  return fs.existsSync(manifest) ? createHash('sha256').update(fs.readFileSync(manifest)).digest('hex').slice(0, 16) : null;
}

// Serves the bundle from a folder named after its contents. The host can then tell browsers to keep
// every data file for good (public/_headers): a rebuilt bundle gets a new address by itself, and a
// deploy that changes only the code leaves every data address as it was.
function dataFolder() {
  let name = null;
  let out = null;
  return {
    name: 'data-folder',
    config(_, { command }) {
      name = command === 'build' ? bundleName() : null;
      return { define: { __DATA_DIR__: JSON.stringify(name ? `data/${name}/` : `${SOURCE}/`) } };
    },
    configResolved(config) {
      out = path.resolve(config.root, config.build.outDir);
    },
    closeBundle() {
      if (!name) return;
      const from = path.join(out, SOURCE);
      if (!fs.existsSync(from)) throw new Error(`the data bundle was not copied to ${from}`);
      fs.renameSync(from, path.join(out, 'data', name));
    },
  };
}

// Relative paths, so the built site works from any folder: a domain root, a preview link, a file server.
// Three documents: the globe, and the two reading pages.
export default defineConfig({
  base: './',
  plugins: [dataFolder()],
  build: {
    target: 'es2022',
    assetsInlineLimit: 0,
    chunkSizeWarningLimit: 700,
    rollupOptions: { input: { main: 'index.html', about: 'about.html', methods: 'methods.html' } },
  },
});
