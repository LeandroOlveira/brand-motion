#!/usr/bin/env node
// Estima BPM, primeira batida, compassos e pontos de virada de uma faixa.
//   node beats.mjs <audio ou video> [--out beats.json] [--min 60 --max 190]
import {existsSync, writeFileSync} from 'node:fs';
import path from 'node:path';
import {decodeAudio, fail, parseArgs} from './media.mjs';

const {positional, options} = parseArgs(process.argv.slice(2));
if (!positional[0]) fail('uso: node beats.mjs <audio> [--out beats.json] [--min 60 --max 190]', 2);
const file = path.resolve(positional[0]);
if (!existsSync(file)) fail(`arquivo não encontrado: ${file}`, 2);

const SIZE = 1024;
const HOP = 256;
const {samples, rate} = decodeAudio(file);
const frames = Math.floor((samples.length - SIZE) / HOP);
if (frames < (rate * 4) / HOP) fail('faixa curta demais: preciso de pelo menos 4 s');
const hopSec = HOP / rate;
// atraso entre o ataque real e o pico do fluxo, calibrado com faixas de clique
const latency = (SIZE * 0.5) / rate;

const fft = (re, im) => {
	const n = re.length;
	for (let i = 1, j = 0; i < n; i++) {
		let bit = n >> 1;
		for (; j & bit; bit >>= 1) j ^= bit;
		j ^= bit;
		if (i < j) {
			[re[i], re[j]] = [re[j], re[i]];
			[im[i], im[j]] = [im[j], im[i]];
		}
	}
	for (let len = 2; len <= n; len <<= 1) {
		const angle = (-2 * Math.PI) / len;
		const wr = Math.cos(angle);
		const wi = Math.sin(angle);
		for (let i = 0; i < n; i += len) {
			let cr = 1;
			let ci = 0;
			for (let k = 0; k < len / 2; k++) {
				const a = i + k;
				const b = a + len / 2;
				const tr = re[b] * cr - im[b] * ci;
				const ti = re[b] * ci + im[b] * cr;
				re[b] = re[a] - tr;
				im[b] = im[a] - ti;
				re[a] += tr;
				im[a] += ti;
				[cr, ci] = [cr * wr - ci * wi, cr * wi + ci * wr];
			}
		}
	}
};

// fluxo espectral (ataques)
const window = Float64Array.from({length: SIZE}, (_, i) => 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / SIZE));
const flux = new Float64Array(frames);
const low = new Float64Array(frames);
let previous = new Float64Array(SIZE / 2);
const lowBin = Math.ceil((160 * SIZE) / rate);
for (let f = 0; f < frames; f++) {
	const re = new Float64Array(SIZE);
	const im = new Float64Array(SIZE);
	for (let i = 0; i < SIZE; i++) re[i] = samples[f * HOP + i] * window[i];
	fft(re, im);
	const current = new Float64Array(SIZE / 2);
	for (let k = 0; k < SIZE / 2; k++) {
		current[k] = Math.log1p(10 * Math.hypot(re[k], im[k]));
		const rise = Math.max(0, current[k] - previous[k]);
		if (f) {
			flux[f] += rise;
			if (k <= lowBin) low[f] += rise;
		}
	}
	previous = current;
}

const radius = Math.round(0.2 / hopSec);
const envelope = flux.map((v, i) => {
	let sum = 0;
	let count = 0;
	for (let j = Math.max(0, i - radius); j <= Math.min(frames - 1, i + radius); j++, count++) sum += flux[j];
	return Math.max(0, v - sum / count);
});
const meanEnvelope = envelope.reduce((s, v) => s + v, 0) / frames;
if (!meanEnvelope) fail('não encontrei ataques: a faixa está muda ou é um som contínuo');

// tempo por autocorrelação, com preferência suave por andamentos comuns
const min = Number(options.min ?? 60);
const max = Number(options.max ?? 190);
const centred = envelope.map((v) => v - meanEnvelope);
const autocorrelation = (lag) => {
	let sum = 0;
	for (let i = lag; i < frames; i++) sum += centred[i] * centred[i - lag];
	return sum / (frames - lag);
};
const priorOf = (bpm) => Math.exp(-0.5 * (Math.log2(bpm / 115) / 0.9) ** 2);
const candidates = [];
for (let lag = Math.floor(60 / max / hopSec); lag <= Math.ceil(60 / min / hopSec); lag++) {
	const bpm = 60 / (lag * hopSec);
	candidates.push({bpm, score: autocorrelation(lag) * priorOf(bpm)});
}
candidates.sort((a, b) => b.score - a.score);

// refino: pente de batidas sobre o envelope
const at = (time) => {
	const x = (time - latency) / hopSec;
	const i = Math.floor(x);
	if (i < 0 || i + 1 >= frames) return 0;
	return envelope[i] * (1 - (x - i)) + envelope[i + 1] * (x - i);
};
const duration = samples.length / rate;
const comb = (bpm, phase) => {
	const period = 60 / bpm;
	let sum = 0;
	let count = 0;
	for (let time = phase; time < duration; time += period, count++) {
		sum += Math.max(at(time - hopSec), at(time), at(time + hopSec));
	}
	return count ? sum / count : 0;
};
const refine = (coarse) => {
	let top = {score: -1};
	for (let bpm = coarse * 0.97; bpm <= coarse * 1.03; bpm += 0.05) {
		for (let phase = 0; phase < 60 / bpm; phase += hopSec) {
			const score = comb(bpm, phase);
			if (score > top.score) top = {score, bpm, phase};
		}
	}
	return top;
};
let best = {weighted: -1};
for (const {bpm: coarse} of candidates.slice(0, 3)) {
	const found = refine(coarse);
	const weighted = found.score * priorOf(found.bpm);
	if (weighted > best.weighted) best = {...found, weighted};
}
// erro de oitava: se o dobro do andamento também bate forte, é ele o pulso
while (best.bpm * 2 <= max && priorOf(best.bpm * 2) > priorOf(best.bpm)) {
	const double = refine(best.bpm * 2);
	if (double.score < 0.6 * best.score) break;
	best = double;
}
let bpm = +best.bpm.toFixed(2);
if (Math.abs(bpm - Math.round(bpm)) < 0.2) bpm = Math.round(bpm);
const period = 60 / bpm;
let phase = best.phase;
for (let p = best.phase - 0.03, top = -1; p <= best.phase + 0.03; p += 0.002) {
	const wrapped = ((p % period) + period) % period;
	const score = comb(bpm, wrapped);
	if (score > top) [top, phase] = [score, wrapped];
}

// contraste entre o envelope nas batidas e a média: perto de 1 = sem pulso
const ratio = comb(bpm, phase) / (meanEnvelope * 1.8);
const confidence = +Math.max(0, Math.min(1, (ratio - 1) / 3)).toFixed(2);

// primeira batida que de fato soa
const beats = [];
for (let time = phase; time < duration; time += period) beats.push(time);
const strength = beats.map((b) => Math.max(at(b - hopSec), at(b), at(b + hopSec)));
const first = Math.max(0, strength.findIndex((s) => s > best.score * 0.25));
const used = beats.slice(first).map((b) => +b.toFixed(3));

// compasso: a fase (de 4) com mais ataque grave
const lowAt = (time) => {
	const i = Math.round((time - latency) / hopSec);
	return Math.max(low[i - 1] ?? 0, low[i] ?? 0, low[i + 1] ?? 0);
};
const phaseEnergy = [0, 1, 2, 3].map((k) => used.filter((_, i) => i % 4 === k).reduce((s, b) => s + lowAt(b), 0));
const downbeat = phaseEnergy.indexOf(Math.max(...phaseEnergy));
const bars = used.filter((_, i) => i % 4 === downbeat);

// viradas: compassos onde a energia sobe mais
const rms = (a, b) => {
	const from = Math.max(0, Math.floor(a * rate));
	const to = Math.min(samples.length, Math.floor(b * rate));
	let sum = 0;
	for (let i = from; i < to; i++) sum += samples[i] ** 2;
	return Math.sqrt(sum / Math.max(1, to - from));
};
const lifts = bars
	.map((time) => ({time, gain: rms(time, time + 8 * period) / (rms(time - 8 * period, time) + 0.01)}))
	.filter((l) => l.time >= 4 * period && l.gain > 1.25)
	.sort((a, b) => b.gain - a.gain)
	.reduce((kept, l) => (kept.some((k) => Math.abs(k.time - l.time) < 8 * period) ? kept : [...kept, l]), [])
	.slice(0, 4)
	.map((l) => ({time: l.time, gain: +l.gain.toFixed(2)}));

const result = {file, duration: +duration.toFixed(2), bpm, offset: used[0], confidence, bars, lifts, beats: used};
const target = path.resolve(options.out ?? `${path.basename(file)}.beats.json`);
writeFileSync(target, JSON.stringify(result, null, 2));

console.log(`BPM ${bpm} · primeira batida em ${used[0]}s · confiança ${confidence}`);
console.log(`compassos (estimativa): ${bars.slice(0, 8).join(', ')}${bars.length > 8 ? '…' : ''}`);
console.log(`viradas candidatas: ${lifts.map((l) => `${l.time}s (×${l.gain})`).join(', ') || 'nenhuma clara'}`);
if (confidence < 0.5) console.log('! pulso incerto: confira de ouvido e não prometa cortes na batida');
console.log(`theme.ts → BPM = ${bpm}, OFFSET = ${used[0]}\ndetalhes: ${target}`);
