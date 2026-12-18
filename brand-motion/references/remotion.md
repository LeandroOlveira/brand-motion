# Build com Remotion

Transições, partículas e Skia: [transicoes.md](transicoes.md).

Sumário: 1 setup · 2 regras · 3 kit · 4 mídia e fontes · 5 caixa de ferramentas · 6 Studio · 7 3D · 8 outros motores · 9 licença.

## 1. Setup

Pule o que já existir. Variáveis de shell podem não persistir entre comandos, então repita o `cd`.

```bash
node -v   # sem Node.js, explique como instalar e peça ok
mkdir -p "$HOME/brand-motion" && cd "$HOME/brand-motion"
if [ -f package-lock.json ]; then
  [ -d node_modules ] || npm ci
else
  npm init -y
  npm i remotion @remotion/cli @remotion/media react react-dom
  npm i -D typescript @types/react
fi
[ -d node_modules/@remotion/media ] || npm i @remotion/media@$(node -p "require('remotion/package.json').version")
[ -f tsconfig.json ] || cat > tsconfig.json <<'EOF'
{
  "compilerOptions": {
    "target": "ES2022", "module": "ESNext", "moduleResolution": "bundler",
    "jsx": "react-jsx", "strict": true, "noEmit": true,
    "skipLibCheck": true, "resolveJsonModule": true
  },
  "files": []
}
EOF
```

Para cada vídeo: `<slug>/` com `src/`, `public/`, `out/`, e `<slug>/tsconfig.json` com `{ "extends": "../tsconfig.json", "include": ["src"] }`. Copie o kit: `cp -r $SKILL/assets/lib <slug>/src/lib`.

Pacotes extras na mesma versão do `remotion`: `npm i @remotion/<pacote>@$(node -p "require('remotion/package.json').version")`. O `node_modules` é compartilhado: não atualize versões sem necessidade.

**Navegador:** o Remotion baixa um Chrome headless no primeiro render. Teste cedo com um still. Se falhar (rede bloqueada, comum na nuvem):
1. procure um já instalado: `ls $PLAYWRIGHT_BROWSERS_PATH ~/.cache/ms-playwright 2>/dev/null; which chrome-headless-shell chromium google-chrome`;
2. se não houver, `npx playwright install chromium` (ou `--with-deps`);
3. passe `--browser-executable=<caminho do chrome-headless-shell>` em todo `still` e `render`.

Se nada funcionar, avise antes de investir no build.

**Docs atualizadas:** o Remotion muda rápido. Para API que você não domina, consulte a documentação oficial ou as skills oficiais (`node $SKILL/scripts/refs.mjs get remotion-skills`). Em caso de conflito entre elas e esta skill sobre fluxo (quando renderizar, onde criar o projeto), vale esta.

## 2. Regras obrigatórias

- **Determinismo:** todo estado visual é função de `useCurrentFrame()`. Proibido: transições e animações CSS (inclusive classes `animate-*` do Tailwind), `@keyframes`, `setTimeout`, `setInterval`, `requestAnimationFrame`, `useFrame` do R3F, `Math.random()` sem seed, libs que animam sozinhas. Aleatoriedade com `random('seed')`.
- **Simulações** (partículas, física): forma fechada ou pré-calculadas; nada que dependa do frame anterior em memória.
- **Tempo em batidas e frames:** `fps` vem de `useVideoConfig()`; tempos do filme saem de `beat(n)` com `BPM` e `OFFSET` definidos num só lugar (`theme.ts`).
- **Interpolação** com `extrapolateLeft/Right: 'clamp'`, salvo intenção explícita.
- **Estrutura:** `<Sequence>`, `<Series>` ou `<TransitionSeries>`; dentro de uma Sequence o frame é local. Um elemento que atravessa cenas vive **fora** delas, numa camada própria. Transições encurtam a timeline: some a sobreposição ao calcular a duração.
- **GSAP ou similar:** timeline pausada com `seek(frame / fps)`.
- **Performance:** anime `transform` e `opacity`; evite `blur` e `backdrop-filter` em camadas grandes; `useMemo` no que pesar.
- **`preserve-3d`:** não ponha `opacity` nem `filter` no elemento 3D (achata); faça o fade num invólucro.
- **Marca:** cores, fontes, radius e sombras saem do `theme.ts`.

## 3. Kit (`assets/lib`)

```tsx
import {grid} from './lib/time';
import {ease, prog, stagger} from './lib/motion';
import {Camera} from './lib/Camera';
import {Words} from './lib/Words';

const frame = useCurrentFrame();
const {fps} = useVideoConfig();
const t = grid({bpm: 120, offset: 0, fps});     // t.beat(8), t.bar(2), t.beats(1)

const enter = prog(frame, t.beat(4) - 12, 12, ease.outExpo);   // termina na batida 4
const delay = stagger(index, 3, 18);                           // escalonado, com teto

<Camera frame={frame} keys={[
  {at: 0,         x: 960,  y: 540, zoom: 1},
  {at: t.beat(8), x: 1400, y: 420, zoom: 2.4},
  {at: t.beat(12), x: 1400, y: 420, zoom: 2.4},               // repetir = segurar
]}>
  {/* mundo em coordenadas próprias */}
</Camera>

<Words text="Feito para quem fecha o mês" from={t.beat(2)} every={4} />
```

O kit é ponto de partida: altere, e escreva o que o conceito pedir.

A 60 fps, passe durações e atrasos em segundos (`sec(x, fps)`, `stagger(i, sec(0.1, fps), sec(0.6, fps))`); os padrões em quadros de `stagger` e `jitter` foram pensados para 30.

## 4. Mídia e fontes

- Assets com `staticFile()`. Imagens com `<Img>`; vídeo e áudio com `<Video>` e `<Audio>` de `@remotion/media` (`trimBefore`, `volume` como número ou função do frame).
- Google Fonts: `@remotion/google-fonts/<Familia>` com `loadFont('normal', {weights, subsets: ['latin', 'latin-ext']})`. Arquivo local: `@remotion/fonts`. Meça texto só depois da fonte carregada.
- `npx remotion ffmpeg` e `npx remotion ffprobe` vêm junto, mas com poucos filtros (sem `fps`, `tile`, `ebur128`); os scripts da skill contornam isso.

## 5. Caixa de ferramentas

| Necessidade | Ferramenta |
|---|---|
| Curvas | `Easing.bezier()`, `spring()`, `ease` do kit |
| Transições (com motion blur) | `@remotion/transitions` (`TransitionSeries`, apresentação própria quando as prontas parecerem slide) |
| Motion blur | `@remotion/motion-blur` (`Trail`, `CameraMotionBlur`, `HtmlInCanvasMotionBlur`) |
| Paths SVG (desenhar, morphar, seguir) | `@remotion/paths` |
| Formas | `@remotion/shapes` |
| Ruído orgânico | `@remotion/noise` |
| Efeitos de canvas/WebGL, light leak, cor | `@remotion/effects` (via `<HtmlInCanvas>` para HTML) |
| Anotações desenhadas | `@remotion/rough-notation` |
| Medir e encaixar texto | `@remotion/layout-utils` |
| Reveals | `clip-path`, `mask-image`, `<clipPath>` |
| 3D | `@remotion/three` |
| After Effects / Rive / GIF | `@remotion/lottie`, `@remotion/rive`, `@remotion/gif` |
| Mapas | Mapbox, MapLibre ou estático (skills oficiais têm receitas) |
| Reagir à música | `@remotion/media-utils` (`useWindowedAudioData`, `visualizeAudio`) |
| Legendas | `@remotion/captions` |
| Gráficos | SVG/D3 interpolado por frame |

Motion blur multiplica o tempo de render: ligue no final ou só nos trechos rápidos.

## 6. Preview e ajustes ao vivo

Em sessão local, ofereça o Studio para o usuário apontar o que quer mudar:

```bash
npx remotion studio <slug>/src/index.ts --public-dir=<slug>/public
```

É um processo longo: rode em segundo plano e passe o endereço. Peça ajustes citando o tempo ("aos 0:07 o título entra tarde"). Mude só aquilo naquele trecho; o que vier depois continua ancorado nas mesmas batidas.

Deixe texto, cores e durações que o usuário vai querer mexer como props da composição (com schema Zod, se quiser editar no Studio).

## 7. 3D

`npm i three @react-three/fiber` mais `@remotion/three`. Envolva em `<ThreeCanvas width height>`; anime só por `useCurrentFrame()`; `<Sequence layout="none">` dentro do canvas; sem `useFrame`. No render headless pode ser preciso `--gl=angle`. Exemplos e add-ons: `refs.mjs get three`. Modelos complexos: o usuário pode ligar o MCP do Blender (ver [biblioteca.md](biblioteca.md)).

## 8. Outros motores

Remotion é o padrão. Se o usuário pedir HyperFrames, canvas puro, p5.js, GSAP ou outro, ou o estilo for claramente mais bem servido (pintura à mão, shader de tela cheia, desenho de linha), siga [biblioteca.md](biblioteca.md) e diga em uma linha o motivo da troca. Muitas vezes dá para ficar no Remotion e desenhar num `<canvas>` por frame.

## 9. Licença do Remotion

Grátis para pessoas físicas, organizações sem fins lucrativos e empresas com até 3 funcionários; empresas maiores precisam de licença paga (remotion.dev/license). Avise quando o vídeo for para uma empresa maior.
