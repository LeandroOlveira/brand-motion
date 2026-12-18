import React, {useEffect, useState} from 'react';
import {Fill, ImageShader, Shader, Skia, type SkImage} from '@shopify/react-native-skia';
import {continueRender, delayRender, staticFile, useVideoConfig} from 'remotion';

// O useImage do Skia não segura o render do Remotion; este hook segura.
const useStill = (name: string) => {
	const [image, setImage] = useState<SkImage | null>(null);
	const [handle] = useState(() => delayRender(`imagem ${name}`));
	useEffect(() => {
		Skia.Data.fromURI(staticFile(name)).then((data) => {
			const decoded = Skia.Image.MakeImageFromEncoded(data);
			if (!decoded) throw new Error(`Não consegui ler a imagem ${name}`);
			setImage(decoded);
			continueRender(handle);
		});
	}, [name, handle]);
	return image;
};

const source = Skia.RuntimeEffect.Make(`
uniform shader a;
uniform shader b;
uniform float cell;
uniform float useB;
uniform float2 origin;
half4 main(float2 p) {
	float2 corner = floor((p - origin) / cell) * cell + origin;
	half4 sum = half4(0);
	for (int i = 0; i < 4; i++) {
		for (int j = 0; j < 4; j++) {
			float2 q = cell > 1.0 ? corner + (float2(float(i), float(j)) + 0.5) * cell / 4.0 : p;
			sum += useB > 0.5 ? b.eval(q) : a.eval(q);
		}
	}
	return sum / 16.0;
}`)!;

/**
 * Corte de resolução: a tela perde detalhe, troca no quadrado mais grosso e se resolve.
 * `from` e `to` são imagens em public/ no tamanho da composição (capturas reais).
 * Use dentro de <SkiaCanvas>. `peak` é o ponto da troca (7 de 17 quadros a 60 fps).
 */
export const CoarseCut: React.FC<{
	from: string;
	to: string;
	progress: number;
	cell?: number;
	origin?: [number, number];
	peak?: number;
}> = ({from, to, progress, cell = 48, origin, peak = 7 / 17}) => {
	const {width, height} = useVideoConfig();
	const a = useStill(from);
	const b = useStill(to);
	if (!a || !b) return null;
	const p = Math.min(1, Math.max(0, progress));
	const u = p < peak ? p / peak : (1 - p) / (1 - peak);
	const rect = {x: 0, y: 0, width, height};
	return (
		<Fill>
			<Shader
				source={source}
				uniforms={{cell: Math.pow(cell, u), useB: p < peak ? 0 : 1, origin: origin ?? [width / 2, height / 2]}}
			>
				<ImageShader image={a} fit="cover" rect={rect} />
				<ImageShader image={b} fit="cover" rect={rect} />
			</Shader>
		</Fill>
	);
};
