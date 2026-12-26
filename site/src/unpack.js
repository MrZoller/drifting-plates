// The bundle's binary files are packed with gzip by the pipeline and unpacked here, so their size on
// the wire does not depend on the host: most hosts compress text and leave a file of plain bytes alone.
// A file that is not packed (no gzip signature) is passed through as it is.

export async function unpack(buffer) {
  const bytes = new Uint8Array(buffer);
  if (bytes[0] !== 0x1f || bytes[1] !== 0x8b) return bytes;
  const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'));
  return new Uint8Array(await new Response(stream).arrayBuffer());
}

// The same, as an ArrayBuffer of exactly the unpacked bytes, which is what the loaders take.
export async function unpacked(buffer) {
  const bytes = await unpack(buffer);
  return bytes.byteLength === bytes.buffer.byteLength ? bytes.buffer : bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength);
}
