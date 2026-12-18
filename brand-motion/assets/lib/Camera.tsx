import React from 'react';
import {AbsoluteFill, useVideoConfig} from 'remotion';
import {ease, mix, prog} from './motion';

export type CameraKey = {
	/** Frame em que a câmera chega a esta pose. Em ordem crescente. */
	at: number;
	/** Ponto do mundo que fica no centro da tela. */
	x: number;
	y: number;
	zoom: number;
	rotate?: number;
	/** Curva da viagem que termina nesta pose. */
	ease?: (t: number) => number;
};

export const cameraAt = (frame: number, keys: CameraKey[]) => {
	let from = keys[0];
	let to = keys[0];
	for (const key of keys) {
		from = to;
		to = key;
		if (frame <= key.at) break;
	}
	const t = from === to ? 1 : prog(frame, from.at, to.at - from.at, to.ease ?? ease.inOut);
	return {
		x: mix(from.x, to.x, t),
		y: mix(from.y, to.y, t),
		// zoom em escala geométrica: a velocidade percebida fica constante
		zoom: from.zoom * Math.pow(to.zoom / from.zoom, t),
		rotate: mix(from.rotate ?? 0, to.rotate ?? 0, t),
	};
};

/** Um mundo em coordenadas próprias, visto por uma câmera com keyframes. */
export const Camera: React.FC<{frame: number; keys: CameraKey[]; children: React.ReactNode}> = ({
	frame,
	keys,
	children,
}) => {
	const {width, height} = useVideoConfig();
	const c = cameraAt(frame, keys);
	return (
		<AbsoluteFill style={{overflow: 'hidden'}}>
			<div
				style={{
					position: 'absolute',
					left: 0,
					top: 0,
					transformOrigin: '0 0',
					transform: `translate(${width / 2}px, ${height / 2}px) scale(${c.zoom}) rotate(${c.rotate}deg) translate(${-c.x}px, ${-c.y}px)`,
				}}
			>
				{children}
			</div>
		</AbsoluteFill>
	);
};
