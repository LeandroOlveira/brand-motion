# Créditos e licenças

O texto das referências foi escrito para esta skill, a partir de ideias estudadas nos repositórios abaixo; nenhum arquivo deles vem no pacote (há código portado de um deles, sob licença MIT, indicado no fim). Eles são baixados sob demanda por `scripts/refs.mjs`, cada um com a própria licença, que vale para quem os baixa. Alguns são de uso não comercial (CC BY-NC, PolyForm Noncommercial) ou não têm arquivo de licença: leia a licença de cada um antes de aproveitar código, texto ou asset deles num vídeo comercial.

| Nome | Repositório | Licença |
|---|---|---|
| lemo | https://github.com/lemomo-ai/lemo-opuscar | docs CC BY-NC 4.0, com permissão extra para fazer os próprios filmes; código MIT |
| huashu-motion | https://github.com/alchaincyf/huashu-motion | MIT; música liberada em `music/LICENSE.md` |
| mg-styles | https://github.com/Vincentwei1021/mg-styles-15 | MIT |
| hyperframes | https://github.com/heygen-com/hyperframes | Apache-2.0 |
| onetake | https://github.com/feitangyuan/onetake | PolyForm Noncommercial |
| anything2explainer | https://github.com/Vincentwei1021/anything2explainer | PolyForm Noncommercial |
| anidoodle | https://github.com/alexgreensh/anidoodle | Apache-2.0 |
| line-art | https://github.com/JDhruv14/line-art-animation | MIT |
| claude-animation | https://github.com/JohnHeibel/ClaudeAnimationBase | MIT |
| pdoom-cartoon | https://github.com/JohnHeibel/PDoomVideo | sem arquivo de licença |
| pdoom-video | https://github.com/mexicat/pdoom-video | código MIT; música e letra excluídas |
| awesome-opus | https://github.com/yihui-dev/awesome-opus5-5-videos | MIT na lista; prompts dos autores |
| opus-prompts | https://github.com/joeseesun/opus-video-prompts | sem arquivo de licença |
| awesome-claude | https://github.com/athemeroy/awesome-claude-5-5-videos | CC BY 4.0 |
| remotion-skills | https://github.com/remotion-dev/skills | sem arquivo de licença |
| remotion | https://github.com/remotion-dev/remotion | Remotion License |
| three | https://github.com/mrdoob/three.js | MIT |
| blender-mcp | https://github.com/ahujasid/mcp-for-blender | ver `LICENSE` do repositório |
| ffmpeg | https://github.com/FFmpeg/FFmpeg | LGPL / GPL |
| impeccable | https://github.com/pbakaus/impeccable | Apache-2.0 |
| hallmark | https://github.com/Nutlope/hallmark | MIT |
| taste | https://github.com/Leonxlnx/taste-skill | MIT |
| cinetic | https://github.com/Leonxlnx/cinetic | MIT |
| lowkey | https://lowkey.so | sem termos de reúso: galeria consultada na hora; ideias de direção escritas aqui com outras palavras; nenhum vídeo ou texto copiado |

As versões fixadas (commits) estão em `scripts/refs.json`. Os scripts e o kit `assets/lib` foram escritos para esta skill, com a exceção abaixo.

## Modo personagem

`references/personagem.md`, `references/blender.md`, `scripts/rig.py`, `scripts/blender_caderno.py` e `assets/lib/Puppet.tsx` foram escritos para esta skill. O Blender (`bpy`, GPL) e a fonte Caveat (OFL) são instalados à parte e não vêm no pacote. Algumas ideias de método (rig de recorte com hierarquia, repouso vivo, ritmo de câmera, still antes do render) foram estudadas no kit `finn-x-blender-mcp`, de @finnardley, que não traz licença: nenhum texto, código ou prompt dele vem no pacote.

## Código portado do Cinetic Studio

`assets/lib/particles.ts` porta o algoritmo de partículas (`fx.Transfer`), e `assets/lib/Transitions.tsx`, `assets/skia/` e `references/transicoes.md` partem das operações e dos tempos do mesmo projeto, reescritos para Remotion. Aviso de licença que acompanha o código:

```
MIT License

Copyright (c) 2026 Leonxlnx

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```
