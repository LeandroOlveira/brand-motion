import React, {useMemo} from 'react';
import {Group, Path, Points, Skia, vec} from '@shopify/react-native-skia';
import {interpolateColors} from 'remotion';
import {dotMix, plan, pointsAt, type PlanOptions, type Point} from '../lib/particles';

/** Retângulo arredondado como path SVG, para montar silhuetas. */
export const rrect = (x: number, y: number, w: number, h: number, r: number) =>
	`M${x + r} ${y}H${x + w - r}A${r} ${r} 0 0 1 ${x + w} ${y + r}V${y + h - r}A${r} ${r} 0 0 1 ${x + w - r} ${y + h}` +
	`H${x + r}A${r} ${r} 0 0 1 ${x} ${y + h - r}V${y + r}A${r} ${r} 0 0 1 ${x + r} ${y}Z`;

const makePath = (d: string) => {
	const path = Skia.Path.MakeFromSVGString(d);
	if (!path) throw new Error(`Path SVG inválido: ${d.slice(0, 60)}`);
	return path;
};

const cloudOf = (paths: string[], step: number): Point[] => {
	const cloud: Point[] = [];
	for (const d of paths) {
		const path = makePath(d);
		const b = path.computeTightBounds();
		for (let y = b.y + step / 2; y < b.y + b.height; y += step) {
			for (let x = b.x + step / 2; x < b.x + b.width; x += step) {
				if (path.contains(x, y)) cloud.push([x, y]);
			}
		}
	}
	return cloud;
};

/**
 * A silhueta `from` se desfaz em partículas e pousa na silhueta `to`.
 * Use dentro de <SkiaCanvas>. `progress` 0..1 (cerca de 0,6 s).
 * `from` e `to` são paths SVG nas coordenadas da composição.
 */
export const Particles: React.FC<
	{
		from: string[];
		to: string[];
		progress: number;
		fromColor: string;
		toColor: string;
		dot?: number;
		sample?: number;
	} & PlanOptions
> = ({from, to, progress, fromColor, toColor, dot = 4.3, sample = 3, count, seed, stagger, bend, spread}) => {
	const flight = useMemo(
		() => plan(cloudOf(from, sample), cloudOf(to, sample), {count, seed, stagger, bend, spread}),
		// eslint-disable-next-line react-hooks/exhaustive-deps
		[from.join('|'), to.join('|'), sample, count, seed, stagger, bend?.join(), spread],
	);
	const p = Math.min(1, Math.max(0, progress));
	const dots = dotMix(p);
	const color = interpolateColors(p, [0, 1], [fromColor, toColor]);
	const solid = p < 0.5 ? from : to;
	return (
		<Group>
			{dots < 1
				? solid.map((d) => <Path key={d} path={makePath(d)} color={color} opacity={1 - dots} />)
				: null}
			{dots > 0 ? (
				<Points
					points={pointsAt(flight, p).map(([x, y]) => vec(x, y))}
					mode="points"
					style="stroke"
					strokeWidth={dot}
					strokeCap="round"
					color={color}
					opacity={dots}
				/>
			) : null}
		</Group>
	);
};
