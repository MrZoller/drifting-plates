// Reading the data bundle from disk, for the checks and the tests.

import fs from 'node:fs';
import zlib from 'node:zlib';

// A file of the bundle as an ArrayBuffer. The pipeline packs its binary files with gzip and the page
// unpacks them (src/unpack.js); this does the same, so a test sees what the page's loaders see.
export function bundleBytes(file) {
  let bytes = fs.readFileSync(file);
  if (bytes[0] === 0x1f && bytes[1] === 0x8b) bytes = zlib.gunzipSync(bytes);
  return bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength);
}
