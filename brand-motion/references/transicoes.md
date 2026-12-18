# Transições e partículas

Oito operações com tempo definido, para ligar dois estados reais do produto. Escolha uma transformação central para o filme e use as outras para prepará-la ou respondê-la; uma fila de efeitos sem relação se reconhece na hora. Antes de animar, desenhe o quadro do meio: o que ali só poderia ser deste produto?

| Trabalho | Operação | Duração (`TIMING`) | Componente |
|---|---|---|---|
| Ligar duas telas da mesma coisa | corte de resolução | 0,28 s (troca no 7º de 17 quadros a 60) | `skia/CoarseCut` |
| Mostrar que o mesmo material vira outra coisa | **partículas** | 0,3 a 0,6 s | `skia/Particles` |
| Uma ação tomar a cena inteira | borda que avança | 0,4 s | `Matte` |
| Um conteúdo abrir passagem | abrir a emenda | 0,17 s | `Seam` |
| Muitas mudanças de uma vez | faixas | 0,27 a 0,5 s | `Bands` |
| Dar ênfase sem mover a frase toda | foco | 0,1 a 0,2 s | `Focus` |
| Variedade sob uma ideia só | imagens passando | uma a cada 0,08 a 0,2 s | `Passing` |
| Um toque pequeno repercutir | luz no contato | 0,07 s de carga, 0,23 s de queda | `ContactLight` |

`Matte`, `Seam`, `Bands`, `Focus`, `Passing` e `ContactLight` estão em `lib/Transitions.tsx` e recebem a interface em React, sem Skia. Todos são função pura do progresso:

```tsx
import {Bands, TIMING} from './lib/Transitions';
import {sec} from './lib/time';
import {prog, ease} from './lib/motion';

const p = prog(frame, at, sec(TIMING.bands, fps), ease.linear);
<Bands p={p} from={<Lista />} to={<Resultado />} cuts={[300, 458, 616]} order={[0, 0.45, 0.25, 0.9]} />
```

## Skia (partículas e corte de resolução)

Setup, uma vez no workspace e depois por vídeo:

```bash
cd "$HOME/brand-motion"
V=$(node -p "require('remotion/package.json').version")
npm i --save-exact @remotion/skia@$V @shopify/react-native-skia@2.0.0
cp -r $SKILL/assets/lib <slug>/src/lib && cp -r $SKILL/assets/skia <slug>/src/skia
```

Fique no `@shopify/react-native-skia@2.0.0`, a versão do modelo oficial do Remotion: a 2.14.0 não empacotou no navegador (`Can't resolve 'react-native'`).

`<slug>/remotion.config.ts`, passado com `--config=<slug>/remotion.config.ts` em todo `still` e `render`:

```ts
import {Config} from '@remotion/cli/config';
import {enableSkia} from '@remotion/skia/enable';
Config.overrideWebpackConfig((c) => enableSkia(c));
```

`<slug>/src/index.ts` carrega o Skia antes de registrar:

```ts
import {LoadSkia} from '@shopify/react-native-skia/src/web';
import {registerRoot} from 'remotion';
(async () => {
  await LoadSkia();
  const {Root} = await import('./Root');
  registerRoot(Root);
})();
```

Render sem GPU funciona. Se o `tsc` reclamar de `react-native` dentro de `node_modules`, é do pacote; confira só os erros de `src/`.

## Partículas

A silhueta de partida se desfaz em pontos, voa e pousa exata na de chegada, mudando de cor no caminho. Vão bem de estados do produto (selos "Em aberto") para o símbolo da marca, no fecho.

```tsx
import {SkiaCanvas} from '@remotion/skia';
import {Particles, rrect} from './skia/Particles';

<SkiaCanvas width={width} height={height}>
  <Particles
    from={[rrect(1420, 351, 260, 68, 34)]}            // paths SVG, em px da composição
    to={['M810 390h66v66h-66z']}                      // o logo em SVG serve direto
    progress={prog(frame, at, sec(TIMING.particles, fps), ease.linear)}
    fromColor="#c9303a" toColor="#007677"
  />
</SkiaCanvas>
```

- Ajustes: `count` (5200), `bend` (curva do voo, px), `spread`, `stagger`, `dot` (tamanho), `seed`.
- Partida e chegada no mesmo tamanho e peso visual; perto uma da outra. Texto vira path antes (contornos da fonte ou SVG exportado).
- No meio do voo a forma não se lê: curto, e sem texto embaixo dos pontos.

## Corte de resolução

`<CoarseCut from="antes.png" to="depois.png" progress={p} origin={[x, y]} />` dentro de `<SkiaCanvas>`. Recebe capturas reais em `public/`, no tamanho da composição. `origin` é o detalhe que o olho segue.
