#!/usr/bin/env node
/**
 * Sepanj Browser — App Icon Ensure & Multi-Size ICO Generator (scripts/ensure-icons.mjs)
 *
 * Ensures `build/icon.png` (512x512 RGBA), `build/icon.ico` (multi-size: 256, 128, 64, 48, 32, 16),
 * and `public/icon.png` exist before Electron packaging or CI builds—even if `build/` or `.ico`
 * binaries were omitted by external sync tools.
 */

import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const ROOT_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const BUILD_DIR = path.join(ROOT_DIR, 'build');
const BUILD_PNG = path.join(BUILD_DIR, 'icon.png');
const BUILD_ICO = path.join(BUILD_DIR, 'icon.ico');
const PUBLIC_PNG = path.join(ROOT_DIR, 'public', 'icon.png');
const ELECTRON_ASSETS_PNG = path.join(ROOT_DIR, 'electron', 'assets', 'icon.png');
const ELECTRON_ASSETS_ICO = path.join(ROOT_DIR, 'electron', 'assets', 'icon.ico');
const RAW_LOGO_PNG = path.join(
  ROOT_DIR,
  'public',
  'assets',
  'aistudio',
  'Gemini_Generated_Image_6873f69fc9d25f9e_42f4f7dd.png'
);

const ICO_SIZES = [256, 128, 64, 48, 32, 16];

function fileExistsNonEmpty(filePath) {
  try {
    return fs.existsSync(filePath) && fs.statSync(filePath).size > 0;
  } catch {
    return false;
  }
}

function tryImageMagickConvert(args) {
  const binaries = process.platform === 'win32' ? ['magick', 'magick.exe'] : ['convert', 'magick'];
  for (const bin of binaries) {
    try {
      execFileSync(bin, args, { stdio: 'pipe' });
      return true;
    } catch {
      // try next binary
    }
  }
  return false;
}

// --- Pure Node.js PNG decoder / resampler / encoder + ICO packer (zero external deps) ---
const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n += 1) {
    let c = n;
    for (let k = 0; k < 8; k += 1) {
      c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    table[n] = c >>> 0;
  }
  return table;
})();

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i += 1) {
    c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  }
  return (c ^ 0xffffffff) >>> 0;
}

function makePngChunk(type, data) {
  const typeBuf = Buffer.from(type, 'ascii');
  const lenBuf = Buffer.alloc(4);
  lenBuf.writeUInt32BE(data.length, 0);
  const crcInput = Buffer.concat([typeBuf, data]);
  const crcBuf = Buffer.alloc(4);
  crcBuf.writeUInt32BE(crc32(crcInput), 0);
  return Buffer.concat([lenBuf, typeBuf, data, crcBuf]);
}

function paethPredictor(a, b, c) {
  const p = a + b - c;
  const pa = Math.abs(p - a);
  const pb = Math.abs(p - b);
  const pc = Math.abs(p - c);
  if (pa <= pb && pa <= pc) return a;
  if (pb <= pc) return b;
  return c;
}

export function decodeRgbaPng(pngBuffer) {
  const sig = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  if (pngBuffer.length < 24 || !pngBuffer.subarray(0, 8).equals(sig)) {
    throw new Error('Invalid PNG signature');
  }
  let offset = 8;
  let width = 0;
  let height = 0;
  let bitDepth = 0;
  let colorType = 0;
  let interlace = 0;
  const idatChunks = [];

  while (offset + 8 <= pngBuffer.length) {
    const length = pngBuffer.readUInt32BE(offset);
    const type = pngBuffer.toString('ascii', offset + 4, offset + 8);
    const dataStart = offset + 8;
    const dataEnd = dataStart + length;
    if (dataEnd + 4 > pngBuffer.length) break;
    const data = pngBuffer.subarray(dataStart, dataEnd);
    if (type === 'IHDR') {
      width = data.readUInt32BE(0);
      height = data.readUInt32BE(4);
      bitDepth = data[8];
      colorType = data[9];
      interlace = data[12];
    } else if (type === 'IDAT') {
      idatChunks.push(data);
    } else if (type === 'IEND') {
      break;
    }
    offset = dataEnd + 4;
  }

  if (bitDepth !== 8 || (colorType !== 6 && colorType !== 2) || interlace !== 0) {
    throw new Error(`Unsupported PNG format (depth=${bitDepth}, color=${colorType}, interlace=${interlace})`);
  }

  if (width < 1 || height < 1 || width > 4096 || height > 4096) {
    throw new Error(`Invalid PNG dimensions (${width}x${height})`);
  }

  const bpp = colorType === 6 ? 4 : 3;
  const stride = width * bpp;
  const raw = zlib.inflateSync(Buffer.concat(idatChunks));
  const expectedBytes = (stride + 1) * height;
  if (raw.length < expectedBytes) {
    throw new Error(`Truncated PNG image data (got ${raw.length}, expected ${expectedBytes})`);
  }
  const pixels = Buffer.alloc(width * height * 4);
  const prevRow = Buffer.alloc(stride);
  const curRow = Buffer.alloc(stride);

  for (let y = 0; y < height; y += 1) {
    const rowStart = y * (stride + 1);
    const filter = raw[rowStart];
    for (let i = 0; i < stride; i += 1) {
      const x = raw[rowStart + 1 + i];
      const a = i >= bpp ? curRow[i - bpp] : 0;
      const b = prevRow[i];
      const c = i >= bpp ? prevRow[i - bpp] : 0;
      let val = x;
      if (filter === 1) val = (x + a) & 0xff;
      else if (filter === 2) val = (x + b) & 0xff;
      else if (filter === 3) val = (x + ((a + b) >> 1)) & 0xff;
      else if (filter === 4) val = (x + paethPredictor(a, b, c)) & 0xff;
      curRow[i] = val;
    }
    curRow.copy(prevRow);

    for (let x = 0; x < width; x += 1) {
      const srcIdx = x * bpp;
      const dstIdx = (y * width + x) * 4;
      pixels[dstIdx] = curRow[srcIdx];
      pixels[dstIdx + 1] = curRow[srcIdx + 1];
      pixels[dstIdx + 2] = curRow[srcIdx + 2];
      pixels[dstIdx + 3] = bpp === 4 ? curRow[srcIdx + 3] : 255;
    }
  }

  return { width, height, pixels };
}

export function resizeRgbaArea(srcPixels, srcW, srcH, dstW, dstH) {
  const dst = Buffer.alloc(dstW * dstH * 4);
  const scaleX = srcW / dstW;
  const scaleY = srcH / dstH;

  for (let dy = 0; dy < dstH; dy += 1) {
    const sy0 = Math.floor(dy * scaleY);
    const sy1 = Math.max(sy0 + 1, Math.min(srcH, Math.ceil((dy + 1) * scaleY)));
    for (let dx = 0; dx < dstW; dx += 1) {
      const sx0 = Math.floor(dx * scaleX);
      const sx1 = Math.max(sx0 + 1, Math.min(srcW, Math.ceil((dx + 1) * scaleX)));

      let r = 0;
      let g = 0;
      let b = 0;
      let a = 0;
      let count = 0;

      for (let sy = sy0; sy < sy1; sy += 1) {
        for (let sx = sx0; sx < sx1; sx += 1) {
          const idx = (sy * srcW + sx) * 4;
          const alpha = srcPixels[idx + 3];
          r += srcPixels[idx] * alpha;
          g += srcPixels[idx + 1] * alpha;
          b += srcPixels[idx + 2] * alpha;
          a += alpha;
          count += 1;
        }
      }

      const outIdx = (dy * dstW + dx) * 4;
      if (a > 0 && count > 0) {
        dst[outIdx] = Math.round(r / a);
        dst[outIdx + 1] = Math.round(g / a);
        dst[outIdx + 2] = Math.round(b / a);
        dst[outIdx + 3] = Math.round(a / count);
      }
    }
  }
  return dst;
}

export function encodeRgbaPng(pixels, width, height) {
  const sig = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // RGBA
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;

  const stride = width * 4;
  const raw = Buffer.alloc((stride + 1) * height);
  for (let y = 0; y < height; y += 1) {
    const rowStart = y * (stride + 1);
    raw[rowStart] = 0;
    pixels.copy(raw, rowStart + 1, y * stride, (y + 1) * stride);
  }

  const idat = zlib.deflateSync(raw, { level: 9 });
  return Buffer.concat([
    sig,
    makePngChunk('IHDR', ihdr),
    makePngChunk('IDAT', idat),
    makePngChunk('IEND', Buffer.alloc(0)),
  ]);
}

export function buildIcoFromPngBuffer(sourcePngBuffer, sizes = ICO_SIZES) {
  const decoded = decodeRgbaPng(sourcePngBuffer);
  const frames = sizes.map((size) => {
    const resized =
      decoded.width === size && decoded.height === size
        ? decoded.pixels
        : resizeRgbaArea(decoded.pixels, decoded.width, decoded.height, size, size);
    const pngData = encodeRgbaPng(resized, size, size);
    return { size, data: pngData };
  });

  const headerSize = 6;
  const dirEntrySize = 16;
  const header = Buffer.alloc(headerSize);
  header.writeUInt16LE(0, 0); // Reserved
  header.writeUInt16LE(1, 2); // Icon type
  header.writeUInt16LE(frames.length, 4);

  let dataOffset = headerSize + dirEntrySize * frames.length;
  const entries = [];
  for (const frame of frames) {
    const entry = Buffer.alloc(dirEntrySize);
    entry[0] = frame.size >= 256 ? 0 : frame.size;
    entry[1] = frame.size >= 256 ? 0 : frame.size;
    entry[2] = 0; // palette count
    entry[3] = 0; // reserved
    entry.writeUInt16LE(1, 4); // color planes
    entry.writeUInt16LE(32, 6); // bpp
    entry.writeUInt32LE(frame.data.length, 8);
    entry.writeUInt32LE(dataOffset, 12);
    dataOffset += frame.data.length;
    entries.push(entry);
  }

  return Buffer.concat([header, ...entries, ...frames.map((f) => f.data)]);
}

export function ensureProjectIcons() {
  fs.mkdirSync(BUILD_DIR, { recursive: true });
  fs.mkdirSync(path.dirname(PUBLIC_PNG), { recursive: true });

  if (!fileExistsNonEmpty(BUILD_PNG)) {
    if (fileExistsNonEmpty(ELECTRON_ASSETS_PNG)) {
      fs.copyFileSync(ELECTRON_ASSETS_PNG, BUILD_PNG);
    } else if (fileExistsNonEmpty(PUBLIC_PNG)) {
      fs.copyFileSync(PUBLIC_PNG, BUILD_PNG);
    } else if (fileExistsNonEmpty(RAW_LOGO_PNG)) {
      const converted = tryImageMagickConvert([
        RAW_LOGO_PNG,
        '-trim',
        '+repage',
        '-resize',
        '464x464',
        '-background',
        'none',
        '-gravity',
        'center',
        '-extent',
        '512x512',
        `PNG32:${BUILD_PNG}`,
      ]);
      if (!converted) {
        const rawBuf = fs.readFileSync(RAW_LOGO_PNG);
        const decoded = decodeRgbaPng(rawBuf);
        const resized = resizeRgbaArea(decoded.pixels, decoded.width, decoded.height, 512, 512);
        fs.writeFileSync(BUILD_PNG, encodeRgbaPng(resized, 512, 512));
      }
    } else {
      throw new Error('No source logo image found to generate build/icon.png.');
    }
  }

  if (!fileExistsNonEmpty(PUBLIC_PNG)) {
    fs.copyFileSync(BUILD_PNG, PUBLIC_PNG);
  }

  if (!fileExistsNonEmpty(BUILD_ICO)) {
    if (fileExistsNonEmpty(ELECTRON_ASSETS_ICO)) {
      fs.copyFileSync(ELECTRON_ASSETS_ICO, BUILD_ICO);
    } else {
      const converted = tryImageMagickConvert([
        BUILD_PNG,
        '-define',
        'icon:auto-resize=256,128,64,48,32,16',
        BUILD_ICO,
      ]);
      if (!converted || !fileExistsNonEmpty(BUILD_ICO)) {
        const icoBuf = buildIcoFromPngBuffer(fs.readFileSync(BUILD_PNG));
        fs.writeFileSync(BUILD_ICO, icoBuf);
      }
    }
  }

  return {
    png: BUILD_PNG,
    ico: BUILD_ICO,
    publicPng: PUBLIC_PNG,
  };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const result = ensureProjectIcons();
  console.log(`Icons verified: ${path.relative(ROOT_DIR, result.png)}, ${path.relative(ROOT_DIR, result.ico)}`);
}
