// Matemática das partículas: uma silhueta se desfaz em pontos e pousa em outra.
// Sem estado e sem dependências: o quadro é função só do progresso.
// Algoritmo portado de fx.Transfer, do Cinetic Studio (MIT, ver CREDITOS.md).

export type Point = [number, number];

export type PlanOptions = {
	count?: number;
	seed?: number;
	/** Fração do tempo gasta escalonando as saídas, da esquerda para a direita (0 a <1). */
	stagger?: number;
	/** Curvatura do voo, em px. */
	bend?: Point;
	/** Espalhamento aleatório do voo, em px. */
	spread?: number;
};

export type Plan = {
	start: Point[];
	stop: Point[];
	arc: Point[];
	delay: number[];
	stagger: number;
};

const rng = (seed: number) => {
	let a = seed >>> 0;
	return () => {
		a = (a + 0x6d2b79f5) >>> 0;
		let t = a;
		t = Math.imul(t ^ (t >>> 15), t | 1);
		t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
		return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
	};
};

export const smooth = (x: number) => {
	const t = Math.min(1, Math.max(0, x));
	return t * t * (3 - 2 * t);
};

// Ordem de Morton: vizinhos na origem continuam vizinhos no destino.
const morton = (points: Point[]) => {
	const xs = points.map((p) => p[0]);
	const ys = points.map((p) => p[1]);
	const x0 = xs.reduce((a, b) => Math.min(a, b), Infinity);
	const y0 = ys.reduce((a, b) => Math.min(a, b), Infinity);
	const w = Math.max(1, xs.reduce((a, b) => Math.max(a, b), -Infinity) - x0);
	const h = Math.max(1, ys.reduce((a, b) => Math.max(a, b), -Infinity) - y0);
	const interleave = (v: number) => {
		let n = v >>> 0;
		n = (n | (n << 8)) & 0x00ff00ff;
		n = (n | (n << 4)) & 0x0f0f0f0f;
		n = (n | (n << 2)) & 0x33333333;
		return (n | (n << 1)) & 0x55555555;
	};
	const key = ([x, y]: Point) =>
		(interleave(Math.floor(((x - x0) / w) * 32767)) |
			(interleave(Math.floor(((y - y0) / h) * 32767)) << 1)) >>>
		0;
	return [...points].sort((a, b) => key(a) - key(b));
};

/** Amostra `count` pontos espalhados por igual sobre a nuvem. */
export const pickSeeds = (cloud: Point[], count: number, seed = 0): Point[] => {
	if (!cloud.length) throw new Error('Silhueta vazia: a nuvem de pontos está vazia.');
	const ordered = morton(cloud);
	const random = rng(seed);
	const step = ordered.length / count;
	return Array.from({length: count}, (_, i) => ordered[Math.min(ordered.length - 1, Math.floor((i + random()) * step))]);
};

export const plan = (
	from: Point[],
	to: Point[],
	{count = 5200, seed = 0, stagger = 0.24, bend = [40, -60], spread = 7}: PlanOptions = {},
): Plan => {
	const start = pickSeeds(from, count, seed + 1);
	const stop = pickSeeds(to, count, seed + 2);
	const random = rng(seed + 3);
	const gauss = () => Math.sqrt(-2 * Math.log(1 - random())) * Math.cos(2 * Math.PI * random());
	const arc = start.map((): Point => [bend[0] + gauss() * spread, bend[1] + gauss() * spread]);
	const x0 = start.reduce((m, p) => Math.min(m, p[0]), Infinity);
	const range = Math.max(1, start.reduce((m, p) => Math.max(m, p[0]), -Infinity) - x0);
	const delay = start.map((p) => stagger * ((0.7 * (p[0] - x0)) / range + 0.3 * random()));
	return {start, stop, arc, delay, stagger};
};

export const pointsAt = ({start, stop, arc, delay, stagger}: Plan, t: number): Point[] => {
	if (t <= 0) return start;
	if (t >= 1) return stop;
	return start.map((a, i) => {
		const u = smooth((t - delay[i]) / (1 - stagger));
		const lift = 4 * u * (1 - u);
		return [a[0] + (stop[i][0] - a[0]) * u + arc[i][0] * lift, a[1] + (stop[i][1] - a[1]) * u + arc[i][1] * lift];
	});
};

/** 0 = só a forma cheia; 1 = só pontos. */
export const dotMix = (t: number) => smooth(Math.min(t, 1 - t) / 0.19);
