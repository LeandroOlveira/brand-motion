// PNG RGB mínimo e folhas de contato com o tempo estampado em cada quadro.
import {writeFileSync} from 'node:fs';
import {deflateSync} from 'node:zlib';

const CRC_TABLE = Array.from({length: 256}, (_, n) => {
	let c = n;
	for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
	return c >>> 0;
});

const crc32 = (buf) => {
	let c = 0xffffffff;
	for (let i = 0; i < buf.length; i++) c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
	return (c ^ 0xffffffff) >>> 0;
};

const chunk = (type, data) => {
	const out = Buffer.alloc(12 + data.length);
	out.writeUInt32BE(data.length, 0);
	out.write(type, 4, 'ascii');
	data.copy(out, 8);
	out.writeUInt32BE(crc32(out.subarray(4, 8 + data.length)), 8 + data.length);
	return out;
};

export const writePng = (file, rgb, width, height) => {
	const header = Buffer.alloc(13);
	header.writeUInt32BE(width, 0);
	header.writeUInt32BE(height, 4);
	header[8] = 8; // bits por canal
	header[9] = 2; // RGB
	const raw = Buffer.alloc((width * 3 + 1) * height);
	for (let y = 0; y < height; y++) rgb.copy(raw, y * (width * 3 + 1) + 1, y * width * 3, (y + 1) * width * 3);
	writeFileSync(file, Buffer.concat([
		Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
		chunk('IHDR', header),
		chunk('IDAT', deflateSync(raw)),
		chunk('IEND', Buffer.alloc(0)),
	]));
};

// dígitos 3x5
const GLYPHS = {
	0: '111101101101111', 1: '010110010010111', 2: '111001111100111', 3: '111001111001111',
	4: '101101111001001', 5: '111100111001111', 6: '111100111101111', 7: '111001001001001',
	8: '111101111101111', 9: '111101111001111', '.': '000000000000010',
};

const fill = (canvas, cw, x, y, w, h, value) => {
	for (let j = y; j < y + h; j++) canvas.fill(value, (j * cw + x) * 3, (j * cw + x + w) * 3);
};

const label = (canvas, cw, x, y, text, scale = 2) => {
	fill(canvas, cw, x, y, text.length * 4 * scale + scale, 7 * scale, 0);
	[...text].forEach((ch, i) => {
		const glyph = GLYPHS[ch];
		if (!glyph) return;
		for (let p = 0; p < 15; p++) {
			if (glyph[p] !== '1') continue;
			fill(canvas, cw, x + scale + i * 4 * scale + (p % 3) * scale, y + scale + Math.floor(p / 3) * scale, scale, scale, 255);
		}
	});
};

/** tiles: [{rgb, time}] todos do mesmo tamanho. */
export const writeSheet = (file, tiles, tileW, tileH, columns) => {
	const gap = 6;
	const rows = Math.ceil(tiles.length / columns);
	const width = columns * tileW + (columns + 1) * gap;
	const height = rows * tileH + (rows + 1) * gap;
	const canvas = Buffer.alloc(width * height * 3, 128);
	tiles.forEach((tile, n) => {
		const x = gap + (n % columns) * (tileW + gap);
		const y = gap + Math.floor(n / columns) * (tileH + gap);
		for (let row = 0; row < tileH; row++) {
			tile.rgb.copy(canvas, ((y + row) * width + x) * 3, row * tileW * 3, (row + 1) * tileW * 3);
		}
		label(canvas, width, x, y, tile.time.toFixed(2));
	});
	writePng(file, canvas, width, height);
};
