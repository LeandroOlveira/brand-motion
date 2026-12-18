// Personagem de recorte: anima um desenho pronto, dividido em peças por scripts/rig.py.
// Tudo é função do frame (determinístico).
import React from 'react';
import {Img, interpolate, random, staticFile} from 'remotion';
import {ease} from './motion';

export type Pose = {rot?: number; x?: number; y?: number; sx?: number; sy?: number};
export type Face = {lookX?: number; lookY?: number; blink?: number; happy?: number; smile?: number};
export type Rig = {
	width: number;
	height: number;
	ink: string;
	parts: {name: string; parent?: string | null; pivot: number[]; z: number}[];
	eyes?: {part: string; list: number[][]} | null;
	mouth?: {part: string; at: number[]; width: number} | null;
};

/** Segura o desenho por alguns frames ("animar em 2"): 12 desenhos por segundo. */
export const onTwos = (frame: number, fps: number, drawings = 12) =>
	Math.floor((Math.floor((frame * drawings) / fps) * fps) / drawings);

type Key = {at: number} & Record<string, number>;
/** Valor de um canal entre poses-chave. `at` em segundos. Repetir uma pose = segurar. */
export const keyed = (keys: Key[], channel: string, seconds: number) => {
	if (keys.length === 1) return keys[0][channel] ?? 0;
	return interpolate(seconds, keys.map((k) => k.at), keys.map((k) => k[channel] ?? 0), {
		easing: ease.inOut,
		extrapolateLeft: 'clamp',
		extrapolateRight: 'clamp',
	});
};

/** Piscadas irregulares e determinísticas: 0 aberto, 1 fechado. */
export const blinkAt = (seconds: number, seed = 'olhos') => {
	const slot = Math.floor(seconds / 2.2);
	const start = slot * 2.2 + 0.3 + random(`${seed}-${slot}`) * 1.4;
	const d = seconds - start;
	return d < 0 || d > 0.17 ? 0 : d < 0.085 ? 1 : 0.5;
};

/** Chegada com amassa e estica. Devolve {sx, sy}; use com pivô na base. */
export const squashIn = (seconds: number, start: number) => {
	const sy = interpolate(seconds - start, [0, 0.1, 0.2, 0.3], [0.72, 1.12, 0.95, 1], {
		extrapolateLeft: 'clamp',
		extrapolateRight: 'clamp',
	});
	return {sx: 1 / Math.sqrt(sy), sy};
};

const transformOf = (p: Pose = {}) =>
	`translate(${p.x ?? 0}px, ${p.y ?? 0}px) rotate(${p.rot ?? 0}deg) scale(${p.sx ?? 1}, ${p.sy ?? 1})`;

const FaceLayer: React.FC<{rig: Rig; part: string; face: Face}> = ({rig, part, face}) => {
	const {lookX = 0, lookY = 0, blink = 0, happy = 0, smile = 0} = face;
	const eyes = rig.eyes?.part === part ? rig.eyes.list : [];
	const mouth = rig.mouth?.part === part ? rig.mouth : null;
	const line = {stroke: rig.ink, fill: 'none', strokeWidth: 7, strokeLinecap: 'round' as const};
	return (
		<svg width={rig.width} height={rig.height} style={{position: 'absolute', left: 0, top: 0}}>
			{eyes.map(([cx, cy, rx, ry], i) => {
				const x = cx + lookX;
				const y = cy + lookY;
				if (happy > 0.5) {
					return <path key={i} d={`M ${x - rx} ${y + 4} Q ${x} ${y - ry} ${x + rx} ${y + 4}`} {...line} />;
				}
				if (blink > 0.75) {
					return <path key={i} d={`M ${x - rx} ${y + 2} Q ${x} ${y + 10} ${x + rx} ${y + 2}`} {...line} />;
				}
				return (
					<g key={i}>
						<ellipse cx={x} cy={y} rx={rx} ry={ry * (1 - blink * 0.7)} fill={rig.ink} />
						<circle cx={x + rx * 0.3} cy={y - ry * 0.35 * (1 - blink)} r={rx * 0.3} fill="#fff" />
					</g>
				);
			})}
			{mouth &&
				(() => {
					const [cx, cy] = mouth.at;
					const w = mouth.width * (1 + 0.25 * smile);
					const d = mouth.width * (0.2 + 0.2 * smile);
					const x = cx + lookX * 0.6;
					const y = cy + lookY * 0.6;
					const top = `M ${x - w / 2} ${y - 4} Q ${x} ${y + d} ${x + w / 2} ${y - 4}`;
					return happy > 0.5 ? (
						<path d={`${top} Q ${x} ${y + d * 2.6} ${x - w / 2} ${y - 4} Z`} {...line} fill={rig.ink} strokeLinejoin="round" />
					) : (
						<path d={top} {...line} />
					);
				})()}
		</svg>
	);
};

export const Puppet: React.FC<{
	rig: Rig;
	/** Pasta dentro de public/ com a saída do rig.py */
	dir: string;
	frame: number;
	poses?: Record<string, Pose>;
	face?: Face;
	/** Tremido do traço em pixels (0 desliga). */
	boil?: number;
}> = ({rig, dir, frame, poses = {}, face = {}, boil = 2}) => {
	const full: React.CSSProperties = {position: 'absolute', left: 0, top: 0, width: rig.width, height: rig.height};
	const byName = Object.fromEntries(rig.parts.map((p) => [p.name, p]));
	const chain = (name: string): string[] => {
		const parent = byName[name].parent;
		return parent ? [...chain(parent), name] : [name];
	};
	const filterId = `boil-${dir.replace(/\W/g, '-')}`;
	return (
		<div style={{position: 'relative', width: rig.width, height: rig.height, filter: boil ? `url(#${filterId})` : undefined}}>
			{boil > 0 && (
				<svg width={0} height={0} style={{position: 'absolute'}}>
					<filter id={filterId} x="0" y="0" width="100%" height="100%">
						<feTurbulence type="fractalNoise" baseFrequency="0.018" numOctaves={2} seed={Math.floor(frame / 4) % 3} />
						<feDisplacementMap in="SourceGraphic" scale={boil * 2} xChannelSelector="R" yChannelSelector="G" />
					</filter>
				</svg>
			)}
			<Img src={staticFile(`${dir}/base.png`)} style={full} />
			{[...rig.parts]
				.sort((a, b) => a.z - b.z)
				.map((part) =>
					chain(part.name).reduceRight<React.ReactElement>(
						(child, name) => (
							<div
								key={name}
								style={{
									...full,
									transformOrigin: `${byName[name].pivot[0]}px ${byName[name].pivot[1]}px`,
									transform: transformOf(poses[name]),
								}}
							>
								{child}
							</div>
						),
						<>
							<Img src={staticFile(`${dir}/${part.name}.png`)} style={full} />
							<FaceLayer rig={rig} part={part.name} face={face} />
						</>,
					),
				)
				.map((el, i) => React.cloneElement(el, {key: i}))}
		</div>
	);
};

/** Traço que se desenha. p vai de 0 a 1. Use dentro de um <svg>. */
export const DrawOn: React.FC<{d: string; p: number; color: string; width?: number; fill?: string}> = ({
	d, p, color, width = 8, fill = 'none',
}) =>
	p <= 0 ? null : (
		<path d={d} pathLength={1} strokeDasharray="1 1" strokeDashoffset={1 - Math.min(1, p)}
			stroke={color} strokeWidth={width} strokeLinecap="round" strokeLinejoin="round" fill={fill} />
	);
