import React from 'react';
import {useCurrentFrame, useVideoConfig} from 'remotion';
import {ease, prog} from './motion';

/**
 * Revela um texto palavra por palavra, saindo de trás de uma máscara.
 * Use "\n" para escolher as quebras de linha.
 */
export const Words: React.FC<{
	text: string;
	from: number;
	every?: number;
	duration?: number;
	style?: React.CSSProperties;
}> = ({text, from, every: everyProp, duration: durationProp, style}) => {
	const frame = useCurrentFrame();
	const {fps} = useVideoConfig();
	// padrões em segundos, para o ritmo ser o mesmo a 30 e a 60 fps
	const every = everyProp ?? Math.round(fps * 0.1);
	const duration = durationProp ?? Math.round(fps * 0.47);
	let index = 0;
	return (
		<div style={{lineHeight: 1.1, ...style}}>
			{text.split('\n').map((line, l) => (
				<div key={l}>
					{line
						.split(' ')
						.filter(Boolean)
						.map((word, w) => {
							const p = prog(frame, from + index++ * every, duration, ease.outExpo);
							return (
								<React.Fragment key={w}>
									{w > 0 ? ' ' : null}
									{/* folga na máscara para acentos e descendentes (Ã, ç, g) */}
									<span
										style={{
											display: 'inline-block',
											overflow: 'hidden',
											verticalAlign: 'top',
											padding: '0.2em 0.06em',
											margin: '-0.2em -0.06em',
										}}
									>
										<span style={{display: 'inline-block', transform: `translateY(${(1 - p) * 150}%)`}}>
											{word}
										</span>
									</span>
								</React.Fragment>
							);
						})}
				</div>
			))}
		</div>
	);
};
