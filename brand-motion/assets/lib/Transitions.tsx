// Transições com tempo definido, em DOM (servem para a interface real em React).
// Todas são função pura do progresso `p` (0..1). Partículas e corte de resolução
// pedem Skia e ficam em ../skia. Tempos e operações estudados no Cinetic Studio (MIT).
import React, {useId} from 'react';
import {AbsoluteFill, random, useVideoConfig} from 'remotion';
import {smooth} from './particles';

/** Duração de cada operação, em segundos. Converta com sec(TIMING.x, fps). */
export const TIMING = {
	coarseCut: 0.28,
	particles: 0.6,
	matte: 0.4,
	seam: 0.17,
	bands: 0.5,
	focus: 0.18,
	passEvery: 0.12,
	lightCharge: 0.07,
	lightFall: 0.23,
};

type Swap = {p: number; from: React.ReactNode; to: React.ReactNode};
const clamp = (x: number) => Math.min(1, Math.max(0, x));
const useSvgId = () => useId().replace(/[^a-zA-Z0-9]/g, '');

/** Borda quebrada em quadrados que avança a partir de `origin` e revela `to`. */
export const Matte: React.FC<Swap & {origin: [number, number]; cell?: number; jitter?: number; accent?: string}> = ({
	p,
	from,
	to,
	origin,
	cell = 48,
	jitter = 0.07,
	accent,
}) => {
	const {width, height} = useVideoConfig();
	const id = useSvgId();
	const far = Math.hypot(Math.max(origin[0], width - origin[0]), Math.max(origin[1], height - origin[1]));
	const inside: React.ReactNode[] = [];
	const rim: React.ReactNode[] = [];
	const front = clamp(p) * (1 + jitter * 2) - jitter;
	for (let y = 0; y < height; y += cell) {
		for (let x = 0; x < width; x += cell) {
			const order = Math.hypot(x + cell / 2 - origin[0], y + cell / 2 - origin[1]) / far + (random(`m${x}-${y}`) - 0.5) * jitter * 2;
			const key = `${x}-${y}`;
			if (p >= 1 || (p > 0 && order <= front)) inside.push(<rect key={key} x={x} y={y} width={cell + 1} height={cell + 1} />);
			else if (accent && p > 0 && order <= front + 0.04) rim.push(<div key={key} style={{position: 'absolute', left: x, top: y, width: cell, height: cell, background: accent}} />);
		}
	}
	return (
		<AbsoluteFill>
			<AbsoluteFill>{from}</AbsoluteFill>
			<svg width={0} height={0}>
				<clipPath id={id} clipPathUnits="userSpaceOnUse">{inside}</clipPath>
			</svg>
			<AbsoluteFill style={{clipPath: `url(#${id})`}}>{to}</AbsoluteFill>
			{rim}
		</AbsoluteFill>
	);
};

/** `from` se parte na linha x = pivot (0..1) e as metades saem; `to` já está atrás. */
export const Seam: React.FC<Swap & {pivot?: number}> = ({p, from, to, pivot = 0.5}) => {
	const {width} = useVideoConfig();
	const open = smooth(p);
	const at = pivot * 100;
	return (
		<AbsoluteFill style={{overflow: 'hidden'}}>
			<AbsoluteFill>{to}</AbsoluteFill>
			{open < 1 ? (
				<>
					<AbsoluteFill style={{clipPath: `inset(0 ${100 - at}% 0 0)`, transform: `translateX(${-open * width * pivot}px)`}}>{from}</AbsoluteFill>
					<AbsoluteFill style={{clipPath: `inset(0 0 0 ${at}%)`, transform: `translateX(${open * width * (1 - pivot)}px)`}}>{from}</AbsoluteFill>
				</>
			) : null}
		</AbsoluteFill>
	);
};

/** Faixas horizontais trocam de conteúdo em tempos diferentes. `cuts` = bordas internas em px. */
export const Bands: React.FC<Swap & {cuts: number[]; order?: number[]; lag?: number; direction?: 1 | -1; blur?: number}> = ({
	p,
	from,
	to,
	cuts,
	order,
	lag = 0.42,
	direction = -1,
	blur = 26,
}) => {
	const {width, height} = useVideoConfig();
	const id = useSvgId();
	const edges = [0, ...cuts, height];
	const last = Math.max(1, edges.length - 2);
	return (
		<AbsoluteFill style={{overflow: 'hidden'}}>
			{edges.slice(0, -1).map((top, i) => {
				const u = clamp((p - lag * (order?.[i] ?? i / last)) / (1 - lag));
				const w = smooth(u);
				const radius = blur * 2 * u * (1 - u);
				const shift = direction * w * width;
				const style: React.CSSProperties = {
					clipPath: `inset(${top}px 0 ${height - edges[i + 1]}px 0)`,
					filter: radius > 0.5 ? `url(#${id}-${i})` : undefined,
				};
				return (
					<React.Fragment key={top}>
						<svg width={0} height={0}>
							<filter id={`${id}-${i}`} x="-10%" width="120%">
								<feGaussianBlur stdDeviation={`${radius / 1.7} 0`} />
							</filter>
						</svg>
						<AbsoluteFill style={style}>
							{u < 1 ? <AbsoluteFill style={{transform: `translateX(${shift}px)`}}>{from}</AbsoluteFill> : null}
							{u > 0 ? <AbsoluteFill style={{transform: `translateX(${shift - direction * width}px)`}}>{to}</AbsoluteFill> : null}
						</AbsoluteFill>
					</React.Fragment>
				);
			})}
		</AbsoluteFill>
	);
};

/** Chega em foco: pequeno deslocamento e desfoque que somem. Para um grupo de palavras. */
export const Focus: React.FC<{p: number; children: React.ReactNode; shift?: number; blur?: number}> = ({p, children, shift = 18, blur = 6}) => {
	const r = Math.pow(1 - clamp(p), 3);
	if (p < 0) return null;
	return <div style={{transform: `translateX(${r * shift}px)`, filter: r > 0.02 ? `blur(${r * blur}px)` : undefined}}>{children}</div>;
};

/**
 * Exemplos reais passam acelerando por cima e por baixo, deixando o meio livre para a leitura.
 * `t` = segundos desde o começo da passagem.
 */
export const Passing: React.FC<{t: number; items: React.ReactNode[]; every?: number; travel?: number; rows?: number[]}> = ({
	t,
	items,
	every = TIMING.passEvery,
	travel = 0.7,
	rows = [0.14, 0.82],
}) => {
	const {width, height} = useVideoConfig();
	return (
		<AbsoluteFill style={{overflow: 'hidden'}}>
			{items.map((item, i) => {
				const u = (t - i * every) / travel;
				if (u <= 0 || u >= 1) return null;
				const x = width * (1 - 1.35 * Math.pow(u, 1.25));
				// desfoque cresce com a velocidade
				const blur = 9 * Math.pow(u, 0.6);
				return (
					<div key={i} style={{position: 'absolute', left: x, top: height * rows[i % rows.length], transform: 'translateY(-50%)', filter: `blur(${blur}px)`}}>
						{item}
					</div>
				);
			})}
		</AbsoluteFill>
	);
};

/** Luz no ponto de contato. `t` = segundos desde o toque. Coloque acima da interface. */
export const ContactLight: React.FC<{t: number; x: number; y: number; color: string; radius?: number}> = ({t, x, y, color, radius = 260}) => {
	const {lightCharge, lightFall} = TIMING;
	const strength = t < 0 ? 0 : t < lightCharge ? t / lightCharge : clamp(1 - (t - lightCharge) / lightFall);
	if (strength <= 0) return null;
	return (
		<div
			style={{
				position: 'absolute',
				left: x - radius,
				top: y - radius,
				width: radius * 2,
				height: radius * 2,
				opacity: strength,
				mixBlendMode: 'multiply',
				background: `radial-gradient(closest-side, ${color}, transparent)`,
			}}
		/>
	);
};
