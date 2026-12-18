// Grade musical: escreva os tempos do filme em batidas, não em segundos soltos.
// Trocar a trilha vira trocar bpm e offset num só lugar.

export const sec = (seconds: number, fps: number) => Math.round(seconds * fps);

export type GridInput = {
	bpm: number;
	/** Segundos até a primeira batida da faixa (beats.mjs informa). */
	offset?: number;
	fps: number;
	beatsPerBar?: number;
};

export const grid = ({bpm, offset = 0, fps, beatsPerBar = 4}: GridInput) => {
	const beatFrames = (60 / bpm) * fps;
	/** Frame absoluto da batida n (0 = primeira). Aceita frações: beat(3.5). */
	const beat = (n: number) => Math.round(offset * fps + n * beatFrames);

	return {
		beatFrames,
		beat,
		/** Frame absoluto do compasso n (0 = primeiro). */
		bar: (n: number) => beat(n * beatsPerBar),
		/** Duração de n batidas, em frames. */
		beats: (n: number) => Math.round(n * beatFrames),
		/** 1 no instante de cada batida, caindo até 0. Use com moderação. */
		pulse: (frame: number, decay = 6) => {
			const since = frame - offset * fps;
			if (since < 0) return 0;
			return Math.exp(-(since % beatFrames) / decay);
		},
	};
};
