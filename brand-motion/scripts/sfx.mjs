#!/usr/bin/env node
// Efeitos sonoros sintetizados localmente: sem créditos e sem licença de terceiros.
//   node sfx.mjs <pasta> [nomes...]
import {mkdirSync, writeFileSync} from 'node:fs';
import path from 'node:path';
import {fail} from './media.mjs';

const RATE = 48000;
const TAU = Math.PI * 2;

const prng = (seed) => () => {
	seed = (seed + 0x6d2b79f5) | 0;
	let x = Math.imul(seed ^ (seed >>> 15), 1 | seed);
	x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x;
	return (((x ^ (x >>> 14)) >>> 0) / 4294967296) * 2 - 1;
};

const make = (seconds, fn) => Float64Array.from({length: Math.round(seconds * RATE)}, (_, i) => fn(i / RATE, i));

/** Filtro de estado variável; cutoff pode mudar no tempo. */
const filtered = (seconds, cutoff, q, mode, seed) => {
	const noise = prng(seed);
	let low = 0;
	let band = 0;
	return make(seconds, (time) => {
		const f = 2 * Math.sin((Math.PI * Math.min(cutoff(time), RATE / 6)) / RATE);
		low += f * band;
		const high = noise() - low - band / q;
		band += f * high;
		return mode === 'band' ? band : mode === 'low' ? low : high;
	});
};

const sweep = (seconds, freq, amp) => {
	let phase = 0;
	return make(seconds, (time) => {
		phase += (TAU * freq(time)) / RATE;
		return Math.sin(phase) * amp(time);
	});
};

const sum = (...tracks) => {
	const out = new Float64Array(Math.max(...tracks.map((t) => t.length)));
	for (const track of tracks) for (let i = 0; i < track.length; i++) out[i] += track[i];
	return out;
};
const shape = (track, envelope) => track.map((v, i) => v * envelope(i / RATE));
const decay = (tau) => (time) => Math.exp(-time / tau);
const bell = (peak, width) => (time) => Math.exp(-(((time - peak) / width) ** 2));

const SOUNDS = {
	click: () => sum(shape(filtered(0.03, () => 3500, 0.8, 'high', 1), decay(0.003)), sweep(0.03, () => 2100, decay(0.005))),
	tick: () => sweep(0.04, () => 3200, decay(0.006)),
	pop: () => sweep(0.12, (x) => 380 + 560 * Math.min(1, x / 0.05), (x) => Math.min(1, x / 0.004) * Math.exp(-x / 0.028)),
	swish: () => shape(filtered(0.3, (x) => 1200 + 4800 * Math.sin((Math.PI * x) / 0.3), 1.6, 'band', 2), bell(0.14, 0.06)),
	whoosh: () => shape(filtered(0.8, (x) => 250 + 2600 * Math.sin((Math.PI * x) / 0.8) ** 2, 2, 'band', 3), bell(0.42, 0.15)),
	thud: () => sum(
		sweep(0.45, (x) => 45 + 85 * Math.exp(-x / 0.04), decay(0.11)),
		shape(filtered(0.05, () => 900, 0.7, 'low', 4), decay(0.008)),
	),
	hit: () => sum(
		sweep(1.1, (x) => 38 + 110 * Math.exp(-x / 0.05), decay(0.3)),
		shape(filtered(0.6, (x) => 4000 * Math.exp(-x / 0.12) + 200, 0.7, 'low', 5), decay(0.13)),
	).map((v) => Math.tanh(v * 1.6)),
	riser: () => {
		const length = 2;
		const grow = (x) => (x / length) ** 2.2 * Math.min(1, (length - x) / 0.012);
		return sum(
			shape(filtered(length, (x) => 300 + 5000 * (x / length) ** 2, 1.4, 'band', 6), grow),
			sweep(length, (x) => 180 + 900 * (x / length) ** 2, (x) => 0.25 * grow(x)),
		);
	},
	shimmer: () => sum(
		...[2093, 2637, 3136, 4186, 5274].map((freq, k) =>
			sweep(1.6, () => freq, (x) => {
				const local = x - k * 0.045;
				return local < 0 ? 0 : Math.min(1, local / 0.006) * Math.exp(-local / 0.35) / (1 + k * 0.4);
			}),
		),
	),
};

const wav = (samples) => {
	const peak = samples.reduce((m, v) => Math.max(m, Math.abs(v)), 0) || 1;
	const gain = 0.5 / peak; // −6 dBFS
	const fade = Math.round(RATE * 0.005);
	const data = Buffer.alloc(samples.length * 2);
	for (let i = 0; i < samples.length; i++) {
		const out = Math.min(1, (samples.length - 1 - i) / fade);
		data.writeInt16LE(Math.round(samples[i] * gain * out * 32767), i * 2);
	}
	const header = Buffer.alloc(44);
	header.write('RIFF', 0);
	header.writeUInt32LE(36 + data.length, 4);
	header.write('WAVEfmt ', 8);
	header.writeUInt32LE(16, 16);
	header.writeUInt16LE(1, 20);
	header.writeUInt16LE(1, 22);
	header.writeUInt32LE(RATE, 24);
	header.writeUInt32LE(RATE * 2, 28);
	header.writeUInt16LE(2, 32);
	header.writeUInt16LE(16, 34);
	header.write('data', 36);
	header.writeUInt32LE(data.length, 40);
	return Buffer.concat([header, data]);
};

const [dir, ...names] = process.argv.slice(2);
if (!dir) fail(`uso: node sfx.mjs <pasta> [nomes...]\nnomes: ${Object.keys(SOUNDS).join(', ')}`, 2);
const unknown = names.filter((n) => !Object.hasOwn(SOUNDS, n));
if (unknown.length) fail(`efeito desconhecido: ${unknown.join(', ')}. Disponíveis: ${Object.keys(SOUNDS).join(', ')}`, 2);
mkdirSync(dir, {recursive: true});
for (const name of names.length ? names : Object.keys(SOUNDS)) {
	const samples = SOUNDS[name]();
	const peakAt = samples.reduce((best, v, i) => (Math.abs(v) > Math.abs(samples[best]) ? i : best), 0) / RATE;
	writeFileSync(path.join(dir, `${name}.wav`), wav(samples));
	console.log(`${name}.wav · ${(samples.length / RATE).toFixed(2)}s · pico em ${peakAt.toFixed(2)}s`);
}
console.log('Para o pico cair numa batida, comece o <Audio> em (batida − pico).');
