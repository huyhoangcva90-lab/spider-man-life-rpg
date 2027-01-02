import { deflateSync } from 'node:zlib';

function crc32(bytes) {
  let crc = 0xffffffff;
  for (const byte of bytes) {
    crc ^= byte;
    for (let i = 0; i < 8; i++) crc = (crc >>> 1) ^ ((crc & 1) ? 0xedb88320 : 0);
  }
  return (crc ^ 0xffffffff) >>> 0;
}
function chunk(name, bytes) {
  const kind = Buffer.from(name), out = Buffer.alloc(bytes.length + 12);
  out.writeUInt32BE(bytes.length); kind.copy(out, 4); bytes.copy(out, 8);
  out.writeUInt32BE(crc32(Buffer.concat([kind, bytes])), out.length - 4);
  return out;
}
// Format conversion only: no palette, alpha, scale, color or pixel changes.
export function encodeRgbaPng({ width, height, rgba }) {
  if (!Number.isSafeInteger(width) || !Number.isSafeInteger(height) || width < 1 || height < 1 ||
      width * height > 16000000 || !Buffer.isBuffer(rgba) || rgba.length !== width * height * 4) {
    throw new Error('Invalid RGBA texture');
  }
  const header = Buffer.alloc(13);
  header.writeUInt32BE(width); header.writeUInt32BE(height, 4); header[8] = 8; header[9] = 6;
  const stride = width * 4 + 1, rows = Buffer.alloc(stride * height);
  for (let y = 0; y < height; y++) rgba.copy(rows, y * stride + 1, y * width * 4, (y + 1) * width * 4);
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk('IHDR', header), chunk('IDAT', deflateSync(rows)), chunk('IEND', Buffer.alloc(0))]);
}
