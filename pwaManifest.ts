import zlib from 'zlib';

const CRC_TABLE = new Uint32Array(256);
for (let n = 0; n < 256; n += 1) {
  let c = n;
  for (let k = 0; k < 8; k += 1) {
    c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  }
  CRC_TABLE[n] = c >>> 0;
}

function crc32(buf: Buffer): number {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i += 1) {
    c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  }
  return (c ^ 0xffffffff) >>> 0;
}

function pngChunk(type: string, data: Buffer): Buffer {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const typeBuf = Buffer.from(type, 'ascii');
  const crcBuf = Buffer.alloc(4);
  crcBuf.writeUInt32BE(crc32(Buffer.concat([typeBuf, data])), 0);
  return Buffer.concat([len, typeBuf, data, crcBuf]);
}

function distToSegment(
  px: number,
  py: number,
  ax: number,
  ay: number,
  bx: number,
  by: number
): number {
  const vx = bx - ax;
  const vy = by - ay;
  const wx = px - ax;
  const wy = py - ay;
  const len2 = vx * vx + vy * vy || 1;
  const t = Math.max(0, Math.min(1, (wx * vx + wy * vy) / len2));
  return Math.hypot(px - (ax + t * vx), py - (ay + t * vy));
}

export function renderTrustedShopIconPng(size: number): Buffer {
  const pixels = Buffer.alloc(size * size * 4);
  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      const idx = (y * size + x) * 4;
      const nx = (x + 0.5) / size;
      const ny = (y + 0.5) / size;

      // Deep slate background (#0f172a)
      let r = 15;
      let g = 23;
      let b = 42;
      const a = 255;

      // Warm amber inner frame ring (#f59e0b)
      const pad = 0.08;
      const rad = 0.18;
      const rx = Math.max(0, Math.abs(nx - 0.5) - (0.5 - pad - rad));
      const ry = Math.max(0, Math.abs(ny - 0.5) - (0.5 - pad - rad));
      const sdRound = Math.hypot(rx, ry) - rad;
      if (sdRound > 0 && sdRound < 0.025) {
        r = 245;
        g = 158;
        b = 11;
      }

      // Shopping bag handle arch (#fbbf24)
      const hx = nx - 0.5;
      const hy = ny - 0.38;
      const hd = Math.hypot(hx, hy);
      if (ny <= 0.38 && hd >= 0.11 && hd <= 0.165) {
        r = 251;
        g = 191;
        b = 36;
      }

      // Shopping bag body (#f59e0b with #fbbf24 top highlight)
      if (ny >= 0.36 && ny <= 0.77) {
        const t = (ny - 0.36) / (0.77 - 0.36);
        const halfW = 0.21 + t * 0.045;
        if (Math.abs(nx - 0.5) <= halfW) {
          r = 245;
          g = 158;
          b = 11;
          if (ny < 0.42) {
            r = 251;
            g = 191;
            b = 36;
          }
        }
      }

      // Crisp white verified checkmark inside the bag
      const dCheck = Math.min(
        distToSegment(nx, ny, 0.4, 0.57, 0.47, 0.64),
        distToSegment(nx, ny, 0.47, 0.64, 0.61, 0.49)
      );
      if (dCheck <= 0.032) {
        r = 255;
        g = 255;
        b = 255;
      }

      pixels[idx] = r;
      pixels[idx + 1] = g;
      pixels[idx + 2] = b;
      pixels[idx + 3] = a;
    }
  }

  const stride = size * 4;
  const raw = Buffer.alloc((stride + 1) * size);
  for (let y = 0; y < size; y += 1) {
    raw[y * (stride + 1)] = 1; // Sub filter
    const rowOff = y * stride;
    const outOff = y * (stride + 1) + 1;
    for (let i = 0; i < stride; i += 1) {
      const left = i >= 4 ? pixels[rowOff + i - 4] : 0;
      raw[outOff + i] = (pixels[rowOff + i] - left) & 0xff;
    }
  }

  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0);
  ihdr.writeUInt32BE(size, 4);
  ihdr[8] = 8; // 8-bit per channel
  ihdr[9] = 6; // RGBA

  const idat = zlib.deflateSync(raw, { level: 9 });
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    pngChunk('IHDR', ihdr),
    pngChunk('IDAT', idat),
    pngChunk('IEND', Buffer.alloc(0)),
  ]);
}

export const ICON_192_PNG = renderTrustedShopIconPng(192);
export const ICON_512_PNG = renderTrustedShopIconPng(512);

export const ICON_192_DATA_URL = `data:image/png;base64,${ICON_192_PNG.toString('base64')}`;
export const ICON_512_DATA_URL = `data:image/png;base64,${ICON_512_PNG.toString('base64')}`;

export const OFFICIAL_LOGO_URL =
  'https://res.cloudinary.com/joxfgrk7/image/upload/v1797538377/image_8c89cd29.jpg';

export const PWA_MANIFEST = {
  id: '/',
  name: 'Trusted Shop',
  short_name: 'TrustedShop',
  description: 'Trusted Shop — আপনার বিশ্বস্ত অনলাইন শপ। সেরা মানের পণ্য ও দ্রুত হোম ডেলিভারি।',
  theme_color: '#0B1E38',
  background_color: '#0B1E38',
  display: 'standalone' as const,
  start_url: '/',
  scope: '/',
  icons: [
    {
      src: OFFICIAL_LOGO_URL,
      sizes: '192x192',
      type: 'image/jpeg',
      purpose: 'any',
    },
    {
      src: OFFICIAL_LOGO_URL,
      sizes: '512x512',
      type: 'image/jpeg',
      purpose: 'any',
    },
    {
      src: OFFICIAL_LOGO_URL,
      sizes: '512x512',
      type: 'image/jpeg',
      purpose: 'maskable',
    },
  ],
};
