/** Minimal PNG reader/writer used by the logo tooling. */
import { deflateSync, inflateSync } from 'node:zlib';

export function readPng(buffer) {
  const sig = buffer.subarray(0, 8);
  if (sig[0] !== 0x89 || buffer.toString('latin1', 12, 16) !== 'IHDR') return null;
  let pos = 8;
  let width = 0;
  let height = 0;
  let depth = 0;
  let colorType = 0;
  let interlace = 0;
  let palette = null;
  let trns = null;
  const idat = [];

  while (pos < buffer.length) {
    const len = buffer.readUInt32BE(pos);
    const type = buffer.toString('latin1', pos + 4, pos + 8);
    const data = buffer.subarray(pos + 8, pos + 8 + len);
    if (type === 'IHDR') {
      width = data.readUInt32BE(0);
      height = data.readUInt32BE(4);
      depth = data[8];
      colorType = data[9];
      interlace = data[12];
    } else if (type === 'PLTE') palette = data;
    else if (type === 'tRNS') trns = data;
    else if (type === 'IDAT') idat.push(data);
    else if (type === 'IEND') break;
    pos += 12 + len;
  }

  if (!width || !height || interlace !== 0) return null;
  if (![1, 2, 4, 8].includes(depth)) return null;

  const channels = { 0: 1, 2: 3, 3: 1, 4: 2, 6: 4 }[colorType];
  if (!channels) return null;
  if (colorType === 3 && !palette) return null;
  if (depth !== 8 && colorType !== 3 && colorType !== 0) return null;

  const raw = inflateSync(Buffer.concat(idat));
  const bytesPerPixel = Math.max(1, (channels * depth) >> 3);
  const stride = Math.ceil((width * channels * depth) / 8);
  const out = Buffer.alloc(height * stride);

  const paeth = (a, b, c) => {
    const p = a + b - c;
    const pa = Math.abs(p - a);
    const pb = Math.abs(p - b);
    const pc = Math.abs(p - c);
    if (pa <= pb && pa <= pc) return a;
    if (pb <= pc) return b;
    return c;
  };

  for (let y = 0; y < height; y += 1) {
    const filter = raw[y * (stride + 1)];
    const line = raw.subarray(y * (stride + 1) + 1, (y + 1) * (stride + 1));
    const rowStart = y * stride;
    const prevStart = (y - 1) * stride;
    for (let x = 0; x < stride; x += 1) {
      const left = x >= bytesPerPixel ? out[rowStart + x - bytesPerPixel] : 0;
      const up = y > 0 ? out[prevStart + x] : 0;
      const upLeft = y > 0 && x >= bytesPerPixel ? out[prevStart + x - bytesPerPixel] : 0;
      let value = line[x];
      if (filter === 1) value += left;
      else if (filter === 2) value += up;
      else if (filter === 3) value += (left + up) >> 1;
      else if (filter === 4) value += paeth(left, up, upLeft);
      out[rowStart + x] = value & 0xff;
    }
  }

  const sample = (x, y) => {
    const rowStart = y * stride;
    if (depth === 8) return out[rowStart + x * channels];
    const bitPos = x * depth;
    const byte = out[rowStart + (bitPos >> 3)];
    const shift = 8 - depth - (bitPos & 7);
    const value = (byte >> shift) & ((1 << depth) - 1);
    return depth === 1 || colorType === 3 ? value : Math.round((value / ((1 << depth) - 1)) * 255);
  };

  const pixel = (x, y) => {
    if (colorType === 3) {
      const idx = sample(x, y);
      const a = trns && idx < trns.length ? trns[idx] : 255;
      if (!palette || idx * 3 + 2 >= palette.length) return [255, 255, 255, 0];
      return [palette[idx * 3], palette[idx * 3 + 1], palette[idx * 3 + 2], a];
    }
    const i = y * stride + x * (depth === 8 ? channels : 1);
    if (colorType === 6) return [out[i], out[i + 1], out[i + 2], out[i + 3]];
    if (colorType === 2) return [out[i], out[i + 1], out[i + 2], 255];
    if (colorType === 4) return [out[i], out[i], out[i], out[i + 1]];
    const g = sample(x, y);
    const a = trns && trns.length >= 2 ? (g === trns[1] ? 0 : 255) : 255;
    return [g, g, g, a];
  };

  return { width, height, pixel };
}

const CRC_TABLE = (() => {
  const table = new Int32Array(256);
  for (let n = 0; n < 256; n += 1) {
    let c = n;
    for (let k = 0; k < 8; k += 1) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    table[n] = c;
  }
  return table;
})();

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i += 1) c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function chunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length);
  const body = Buffer.concat([Buffer.from(type, 'latin1'), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(body));
  return Buffer.concat([len, body, crc]);
}

export function encodePng(width, height, rgba) {
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8;
  ihdr[9] = 6;
  const stride = width * 4;
  const raw = Buffer.alloc((stride + 1) * height);
  for (let y = 0; y < height; y += 1) {
    raw[y * (stride + 1)] = 0;
    rgba.copy(raw, y * (stride + 1) + 1, y * stride, (y + 1) * stride);
  }
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', ihdr),
    chunk('IDAT', deflateSync(raw, { level: 9 })),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}
