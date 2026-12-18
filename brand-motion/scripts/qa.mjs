#!/usr/bin/env node
// Controle de qualidade de um render.
//   node qa.mjs <video> [--bpm 120 --offset 0.2] [--out pasta] [--loop]
//   node qa.mjs <video> --strip 4.2:5.0 [--out pasta]      (todos os quadros do trecho)
// Gera folhas de contato (PNG), report.json e um resumo no terminal.
// ✗ = corrigir. ! = corrigir ou justificar. Os limiares são heurísticas: olhe as folhas.
import {existsSync, mkdirSync, writeFileSync} from 'node:fs';
import path from 'node:path';
import {decodeAudio, fail, forEachFrame, measureLoudness, parseArgs, probe} from './media.mjs';
import {writeSheet} from './png.mjs';

const {positional, options} = parseArgs(process.argv.slice(2), ['loop']);
if (!positional[0]) fail('uso: node qa.mjs <video> [--bpm N --offset s] [--strip a:b] [--out pasta] [--loop]', 2);
const video = path.resolve(positional[0]);
if (!existsSync(video)) fail(`arquivo não encontrado: ${video}`, 2);
const stem = path.basename(video).replace(/\.[^.]+$/, '');
// por padrão, na pasta atual: o vídeo analisado pode estar num lugar que não se pode tocar
const out = path.resolve(options.out ?? path.join('qa', stem));
mkdirSync(out, {recursive: true});

const info = probe(video);
const even = (n) => Math.max(2, Math.round(n / 2) * 2);
const landscape = info.width >= info.height;
const tileW = info.width ? (landscape ? 320 : 200) : 0;
const tileH = info.width ? even((tileW * info.height) / info.width) : 0;

const collectTiles = async ({start, duration, every}) => {
	const tiles = [];
	let last = null;
	await forEachFrame(video, {width: tileW, height: tileH, pix: 'rgb24', start, duration}, (frame, i) => {
		const time = (start ?? 0) + i / info.fps;
		if (i % every === 0) tiles.push({rgb: Buffer.from(frame), time});
		last = {rgb: Buffer.from(frame), time, index: i};
	});
	return {tiles, last};
};

const saveSheets = (tiles, name) => {
	const columns = landscape ? 5 : 8;
	const perSheet = columns * (landscape ? 8 : 5);
	const files = [];
	for (let i = 0; i < tiles.length; i += perSheet) {
		const file = path.join(out, `${name}-${files.length + 1}.png`);
		writeSheet(file, tiles.slice(i, i + perSheet), tileW, tileH, columns);
		files.push(file);
	}
	return files;
};

if (options.strip) {
	const [a, b] = options.strip.split(':').map(Number);
	if (!(b > a) || !info.width) fail('--strip pede inicio:fim em segundos, por exemplo 4.2:5.0', 2);
	const every = Math.max(1, Math.ceil(((b - a) * info.fps) / 60));
	const {tiles} = await collectTiles({start: a, duration: b - a, every});
	if (!tiles.length) fail('o trecho pedido não tem quadros', 2);
	console.log(saveSheets(tiles, `${stem}-strip-${a}-${b}`).join('\n'));
	process.exit(0);
}

const issues = [];
const add = (level, text) => issues.push({level, text});
const t = (s) => `${s.toFixed(2)}s`;
const report = {file: video, ...info, issues};
const bars = (values, max) =>
	values.map((v, i) => `  ${String(i).padStart(3)}s ${'█'.repeat(Math.round((v / (max || 1)) * 30))}`).join('\n');
const average = (list) => list.reduce((s, v) => s + v, 0) / (list.length || 1);
const median = (list) => {
	const s = [...list].sort((x, y) => x - y);
	return s.length ? s[Math.floor(s.length / 2)] : 0;
};

// ---------------- imagem ----------------
if (info.width) {
	const w = 96;
	const h = even((w * info.height) / info.width);
	const frames = [];
	await forEachFrame(video, {width: w, height: h}, (f) => frames.push(Buffer.from(f)));
	const n = frames.length;
	const fps = info.fps;

	const compare = (a, b) => {
		let sum = 0;
		let changed = 0;
		for (let i = 0; i < a.length; i++) {
			const d = Math.abs(a[i] - b[i]);
			sum += d;
			if (d > 12) changed++;
		}
		return {mean: sum / a.length, changed: changed / a.length};
	};
	const flatness = frames.map((f) => {
		const mean = f.reduce((s, v) => s + v, 0) / f.length;
		let sq = 0;
		for (let i = 0; i < f.length; i++) sq += (f[i] - mean) ** 2;
		return {mean, std: Math.sqrt(sq / f.length)};
	});
	const diff = frames.map((f, i) => (i ? compare(frames[i - 1], f) : {mean: 0, changed: 0}));
	const isFlat = (i) => flatness[i].std < 2.5;

	if (isFlat(0)) add('✗', 'frame 0 está liso: o pôster do vídeo é uma tela vazia');

	// piscada: um quadro diferente dos dois vizinhos, que são parecidos entre si
	const pops = [];
	for (let i = 1; i < n - 1; i++) {
		const a = diff[i].mean;
		const b = diff[i + 1].mean;
		if (a > 6 && b > 6 && compare(frames[i - 1], frames[i + 1]).mean < 0.35 * Math.min(a, b)) pops.push(i);
	}
	pops.slice(0, 10).forEach((i) => add('✗', `piscada de 1 quadro em ${t(i / fps)} (frame ${i})`));

	// cadência: quadro repetido no meio do movimento (ex.: 30 fps esticado para 60)
	const repeated = [];
	for (let i = 2; i < n - 1; i++) {
		const around = Math.min(diff[i - 1].mean, diff[i + 1].mean);
		if (around > 0.3 && diff[i].mean < 0.25 * around) repeated.push(i);
	}
	const span = Math.round(fps);
	const worst = repeated.reduce(
		(best, from) => {
			const count = repeated.filter((i) => i >= from && i < from + span).length;
			return count > best.count ? {from, count} : best;
		},
		{from: 0, count: 0},
	);
	if (worst.count >= 0.2 * fps) {
		add('!', `quadros repetidos durante o movimento a partir de ${t(worst.from / fps)} (${worst.count} em 1s): fps menor esticado ou animação em passos (proposital?)`);
	}

	if (info.color.some((c) => c !== 'bt709')) {
		add('!', `cor sem marcação Rec.709 (${info.color.map((c) => c ?? '?').join('/')}): renderize com --color-space=bt709`);
	}

	// cortes secos
	const cuts = [];
	for (let i = 1; i < n; i++) {
		if (pops.includes(i) || pops.includes(i - 1)) continue;
		if (diff[i].mean < 10 || diff[i].changed < 0.3) continue;
		const around = [];
		for (let j = Math.max(1, i - 5); j <= Math.min(n - 1, i + 5); j++) if (j !== i) around.push(diff[j].mean);
		if (diff[i].mean > 3.5 * (median(around) + 0.5)) cuts.push(i);
	}

	// trechos mortos
	const still = (i) => diff[i].mean < 0.25 && diff[i].changed < 0.004;
	const dead = [];
	for (let i = 1, from = null; i <= n; i++) {
		if (i < n && still(i)) from ??= i - 1;
		else if (from !== null) {
			if ((i - from) / fps > 2) dead.push([from / fps, i / fps]);
			from = null;
		}
	}
	for (const [a, b] of dead) {
		const atEnd = b >= info.duration - 0.1;
		add(b - a > 3.5 && !atEnd ? '✗' : '!', `trecho parado de ${t(a)} a ${t(b)} (${(b - a).toFixed(1)}s)${atEnd ? ' no final' : ''}`);
	}

	// quadros lisos no meio
	for (let i = 1, from = null; i <= n; i++) {
		if (i < n && isFlat(i)) from ??= i;
		else if (from !== null) {
			const length = i - from;
			if (length <= 2 && from > 1 && i < n - 1) add('✗', `flash de quadro liso em ${t(from / fps)}`);
			else if (length / fps > 0.2) add('!', `tela lisa de ${t(from / fps)} a ${t(i / fps)} (pausa planejada?)`);
			from = null;
		}
	}

	// energia de movimento por segundo
	const perSecond = [];
	for (let s = 0; s * fps < n - 1; s++) {
		const slice = diff.slice(Math.round(s * fps) + (s ? 0 : 1), Math.round((s + 1) * fps));
		if (slice.length) perSecond.push(average(slice.map((d) => Math.min(d.mean, 25))));
	}
	const mean = average(perSecond);
	const cv = Math.sqrt(average(perSecond.map((v) => (v - mean) ** 2))) / (mean || 1);
	if (info.duration > 10 && cv < 0.35) add('!', `energia visual quase plana (variação ${cv.toFixed(2)}): falta contraste entre trechos`);
	const hook = average(diff.slice(1, Math.round(1.5 * fps)).map((d) => Math.min(d.mean, 25)));
	if (info.duration > 6 && hook < 0.5 * median(perSecond)) add('!', 'abertura mais parada que o resto: gancho fraco');

	// planos e cortes
	const edges = [0, ...cuts, n];
	const shots = edges.slice(1).map((e, i) => (e - edges[i]) / fps);
	if (cuts.length >= 4) {
		const m = average(shots);
		const shotCv = Math.sqrt(average(shots.map((v) => (v - m) ** 2))) / m;
		if (shotCv < 0.25) add('!', `planos com duração quase igual (variação ${shotCv.toFixed(2)}): metrônomo`);
	}
	if (options.bpm && cuts.length) {
		const period = 60 / Number(options.bpm);
		const offset = Number(options.offset ?? 0);
		const late = cuts
			.map((i) => {
				const time = i / fps;
				const nearest = offset + Math.round((time - offset) / (period / 2)) * (period / 2);
				return {time, delta: time - nearest};
			})
			.filter((c) => Math.abs(c.delta) > 0.08);
		report.cutsOffBeat = late;
		if (late.length) add('!', `${late.length} de ${cuts.length} cortes fora da batida: ${late.slice(0, 8).map((c) => `${t(c.time)} (${c.delta > 0 ? '+' : ''}${Math.round(c.delta * 1000)}ms)`).join(', ')}`);
	}

	if (options.loop && compare(frames[0], frames[n - 1]).mean > 6) add('!', 'o último quadro não emenda no primeiro (loop)');

	Object.assign(report, {
		frames: n,
		repeatedFrames: repeated.length,
		cuts: cuts.map((i) => +(i / fps).toFixed(3)),
		shots: shots.map((s) => +s.toFixed(2)),
		motionPerSecond: perSecond.map((v) => +v.toFixed(2)),
	});

	const step = Math.max(0.5, info.duration / 144);
	const {tiles, last} = await collectTiles({every: Math.max(1, Math.round(step * fps))});
	if (last && tiles.at(-1)?.time !== last.time) tiles.push(last);
	report.sheets = saveSheets(tiles, `${stem}-sheet`);
}

// ---------------- áudio ----------------
if (!info.hasAudio) {
	add('!', 'sem faixa de áudio (proposital?)');
} else {
	const loud = measureLoudness(video);
	const integrated = Number(loud?.input_i);
	const peak = Number(loud?.input_tp);
	report.loudness = {integrated, truePeak: peak};
	if (!Number.isFinite(integrated) || integrated < -50) add('✗', 'o áudio está praticamente mudo');
	else {
		if (Math.abs(integrated + 14) > 1.5) add('!', `volume ${integrated} LUFS (alvo −14): rode master.mjs`);
		if (peak > -1) add('!', `pico ${peak} dBTP (máximo −1): rode master.mjs`);
	}
	const {samples, rate} = decodeAudio(video);
	const block = Math.round(rate / 10);
	const levels = [];
	for (let i = 0; i < samples.length; i += block) {
		let sum = 0;
		const end = Math.min(i + block, samples.length);
		for (let j = i; j < end; j++) sum += samples[j] ** 2;
		levels.push(Math.sqrt(sum / (end - i)));
	}
	for (let i = 0, from = null; i <= levels.length; i++) {
		if (i < levels.length && levels[i] < 0.003) from ??= i;
		else if (from !== null) {
			if (i - from > 15) add('!', `silêncio de ${t(from / 10)} a ${t(i / 10)}`);
			from = null;
		}
	}
	const perSecond = [];
	for (let i = 0; i < levels.length; i += 10) perSecond.push(average(levels.slice(i, i + 10)));
	report.audioPerSecond = perSecond.map((v) => +v.toFixed(4));
}

writeFileSync(path.join(out, `${stem}-report.json`), JSON.stringify(report, null, 2));

console.log(`\n${path.basename(video)}: ${info.width}x${info.height} · ${info.fps.toFixed(2)} fps · ${info.duration.toFixed(2)}s · áudio: ${info.hasAudio ? 'sim' : 'não'}`);
if (report.loudness) console.log(`volume: ${report.loudness.integrated} LUFS · pico ${report.loudness.truePeak} dBTP`);
if (report.motionPerSecond) {
	console.log(`cortes secos: ${report.cuts.length}${report.cuts.length ? ` (${report.cuts.slice(0, 20).join(', ')})` : ''}`);
	console.log(`\nmovimento por segundo:\n${bars(report.motionPerSecond, Math.max(...report.motionPerSecond))}`);
}
if (report.audioPerSecond) console.log(`\nintensidade do áudio por segundo:\n${bars(report.audioPerSecond, Math.max(...report.audioPerSecond))}`);
console.log(`\n${issues.length ? issues.map((i) => `${i.level} ${i.text}`).join('\n') : 'nenhum problema automático encontrado (isso não substitui olhar o filme)'}`);
console.log(`\nfolhas: ${(report.sheets ?? []).join(', ') || '-'}\nrelatório: ${path.join(out, `${stem}-report.json`)}`);
