import {Easing, interpolate, random} from 'remotion';

export const ease = {
	linear: Easing.linear,
	/** Chegada firme. */
	outQuart: Easing.bezier(0.25, 1, 0.5, 1),
	/** Chegada muito rápida com pouso longo. */
	outExpo: Easing.bezier(0.16, 1, 0.3, 1),
	/** Viagem de câmera e mudanças de layout. */
	inOut: Easing.bezier(0.65, 0, 0.35, 1),
	/** Saídas. */
	in: Easing.bezier(0.7, 0, 0.84, 0),
	/** Passa do ponto e volta. Só onde há física. */
	back: Easing.bezier(0.34, 1.56, 0.64, 1),
};

/** Progresso 0→1 entre start e start + duration, travado nas pontas. */
export const prog = (
	frame: number,
	start: number,
	duration: number,
	easing: (t: number) => number = ease.outExpo,
) =>
	interpolate(frame, [start, start + Math.max(1, duration)], [0, 1], {
		easing,
		extrapolateLeft: 'clamp',
		extrapolateRight: 'clamp',
	});

export const mix = (from: number, to: number, t: number) => from + (to - from) * t;

/** Atraso em frames do item `index`, com teto para listas longas. */
export const stagger = (index: number, every = 3, max = 18) => Math.min(index * every, max);

/** Variação determinística entre -amount e +amount, para quebrar gêmeos. */
export const jitter = (seed: string | number, amount: number) => (random(seed) - 0.5) * 2 * amount;

/**
 * Movimento com antecipação: recua um pouco antes de ir.
 * Devolve 0 → -back → 1.
 */
export const anticipate = (frame: number, start: number, duration: number, back = 0.08) => {
	const wind = Math.max(2, Math.round(duration * 0.25));
	if (frame < start + wind) return -back * prog(frame, start, wind, ease.inOut);
	return mix(-back, 1, prog(frame, start + wind, duration - wind, ease.outExpo));
};
