# Revisão e entrega

Sumário: 1 checagens · 2 o que olhar · 3 notas de diretor · 4 revisor independente · 5 punch-up · 6 entrega.

Você não vê movimento lendo código, e um still não prova movimento. Quem fez precisa olhar o filme em três níveis: o todo, os momentos rápidos e o detalhe.

## 1. Checagens, nesta ordem

Rode de `~/brand-motion`.

1. `npx tsc --noEmit -p <slug>/tsconfig.json` sem erros.
2. **Primeiro o plano mais difícil**, em resolução cheia, antes de construir o resto.
3. Um still por beat, abrindo cada imagem:
   `npx remotion still <slug>/src/index.ts <CompId> <slug>/out/beat-<n>.png --frame=<N> --public-dir=<slug>/public`
4. Preview:
   `npx remotion render <slug>/src/index.ts <CompId> <slug>/out/preview-v<n>.mp4 --scale=0.5 --color-space=bt709 --public-dir=<slug>/public`
5. Medição:
   `node $SKILL/scripts/qa.mjs <slug>/out/preview-v<n>.mp4 --bpm 120 --offset 0 --out <slug>/out/qa`
   Além de imagem e áudio, ele acusa quadro repetido no meio do movimento (fps esticado) e cor sem marcação Rec.709 (o navegador e o celular podem mostrar a marca em outro tom). Abra as folhas de contato e leia o relatório. Cada `✗` é corrigido antes de mostrar; cada `!` é corrigido ou justificado em uma linha.
6. Momentos rápidos (transições, golpes, viradas), quadro a quadro:
   `node $SKILL/scripts/qa.mjs <video> --strip 4.2:5.0 --out <slug>/out/qa`
7. Primeiro segundo depois de cada troca de cena: é onde elemento pisca antes da hora.
8. **Mostre o preview na própria conversa** com a ferramenta de envio de arquivos. Sem ela, informe o caminho.

## 2. O que olhar

- Frame 0 já é um pôster (feeds e READMEs mostram esse quadro): o assunto está nele, nunca tela vazia ou um objetinho surgindo no escuro.
- Folha de contato: fileiras de quadros iguais (morto); cenas que são o mesmo layout com outro conteúdo (slides); quadros pegos no meio de um movimento que ficaram feios.
- Cada plano se entende sozinho? O olho sabe para onde ir?
- Fonte carregada (sem fallback nem caixinhas), acentos certos, texto cortado ou fora da margem, sobreposição, contraste, bordas serrilhadas, faixas em gradiente.
- Cores do `theme.ts`, fidelidade ao brief, todo fato com fonte.
- A curva de energia do relatório tem a forma planejada?

Ler o movimento como espectador: folha a cada 0,1–0,15 s do trecho e, em cada quadro, "onde o olho está agora, e já deu para entender?".

## 3. Notas de diretor

Passar nas checagens não faz o filme ser bom. Antes de mostrar o primeiro render completo, escreva **as três notas que um diretor exigente daria** e corrija. As mais frequentes: mesma energia do começo ao fim; abertura sem uma ideia forte; visual magro (um fundo e uma cor de linha o filme todo); elementos pequenos demais; nada que só poderia ser deste produto; transições que são troca de slide.

Pontue de 1 a 10: conceito e impacto · movimento · design e tipografia · acabamento · som e sincronia · fidelidade à direção. 5 é trabalho de estudante, 6 é template, 7 é profissional, 8 é agência boa. A maioria dos primeiros renders é 5–7: não infle. Suba primeiro a menor nota.

## 4. Revisor independente

Se a sessão tiver subagentes e o filme importar (vai ser publicado, é para cliente), use **um** revisor que não viu a construção. Entregue só: o pedido original, o MP4, a direção aprovada, o brief com o mapa de batidas e a tabela de fatos. Não conte suas escolhas. Instrução:

> Você é jurado de motion design e não fez este filme. Rode `qa.mjs` e olhe folhas de contato, tiras dos movimentos rápidos e quadros inteiros. Dê nota 1–10 em conceito, movimento, design, acabamento, som e fidelidade, sem inflar. Responda obrigatoriamente: em que trecho a atenção se perde ou o filme fica plano? Liste de 5 a 10 correções em ordem de impacto, cada uma com timecode, o que se vê, por que importa e como corrigir com números. Pelo menos uma deve aumentar o impacto, não só polir.

Uma rodada de correções, depois confira só o que mudou e as emendas vizinhas. Pode substituir uma correção por outra melhor, dizendo por quê. Não piore o que o revisor elogiou. Sem subagentes, faça você a mesma revisão olhando apenas o arquivo renderizado.

## 5. Punch-up: "o vídeo está chato" ou "melhora isso"

Um filme correto e plano não se conserta polindo (curva mais longa, sombra melhor, mais um efeito). Três coisas dão o salto, nesta ordem:
1. **Cada trecho ganha seu próprio plano** (escala, enquadramento, câmera).
2. **O quadro fica em cima da mudança**, grande, no instante em que ela acontece.
3. **A trilha e os cortes são refeitos na mesma grade**, com algo novo entrando a cada seção.

Antes de mexer, diagnostique com números (`qa.mjs` no render atual) e diga em 3–4 linhas o que achou. **Mantém:** ideia, material, textos aprovados, paleta, tipografia, duração aproximada. **Sai:** layouts, curvas, câmera, pontos de corte. Guarde o código e o render antigos para comparação. Se a melhor correção muda o estilo, isso é uma direção nova: mostre e espere.

Ajuste pontual pedido pelo usuário: mude só aquilo, naquele tempo, e confira que o resto ficou igual.

## 6. Entrega

```bash
cd "$HOME/brand-motion"
npx remotion render <slug>/src/index.ts <CompId> <slug>/out/<slug>-render.mp4 --codec=h264 --crf=18 --color-space=bt709 --public-dir=<slug>/public
node $SKILL/scripts/master.mjs <slug>/out/<slug>-render.mp4 <slug>/out/<slug>.mp4
node $SKILL/scripts/qa.mjs <slug>/out/<slug>.mp4 --out <slug>/out/qa-final
```

- Sem áudio, o render já é o arquivo final (pule o `master`).
- Cada entrega é uma versão nova; não sobrescreva a anterior aprovada.
- GIF: `render` com saída `.gif`, `--codec=gif --every-nth-frame=2 --scale=0.5`. Para README, GIF curto de abertura mais final, até ~10 MB.
- Pôster: `still` no melhor quadro.
- Outro formato (9:16 a partir de 16:9) é recompor, não recortar.
- Envie o MP4 na conversa e informe: resolução, fps, duração e presença de áudio (confirmados pelo relatório), volume, caminho do projeto, créditos gastos, materiais de terceiros e licenças, e os pontos fracos que você ainda vê.
- Se veio de um repositório, compare `git status --porcelain` com o do início: nada seu pode ter mudado.
- **Sessão na nuvem:** o ambiente é temporário. Envie também o fonte compactado:
  `zip -r <slug>-fonte.zip package.json package-lock.json tsconfig.json <slug> -x "<slug>/out/*"`
- Depois da aprovação, ofereça apagar previews e stills de `out/`.
- Guarde em `~/brand-motion/aprendizados.md` as preferências e correções que o usuário deu; leia esse arquivo no começo do próximo vídeo.
