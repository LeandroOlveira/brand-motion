# Personagem desenhado (sem gerador de vídeo)

Para cartoon, ilustração a traço ou aquarela, caderno, mascote: o desenho é cortado em peças e o código anima. Não gasta créditos de vídeo, o personagem não deforma entre quadros e mudar o tempo é só renderizar de novo.

Sumário: 1 o que dá e o que não dá · 2 de onde vem o desenho · 3 recorte · 4 animar · 5 atuar · 6 traço e papel · 7 planos e câmera · 8 som sem créditos · 9 checagens · 10 Blender.

## 1. O que dá e o que não dá

| Cena | Aqui |
|---|---|
| Robô, objeto, mascote de peças rígidas | muito bom |
| Mão com celular, telas, textos, ícones, traço que se desenha | melhor que vídeo gerado: nítido |
| Pessoa sentada ou parada: piscar, olhar, virar um pouco a cabeça, anotar | bom, com movimento contido |
| Pessoa andando de frente, abraço, giro, dobra de tecido | fica fantoche; diga isso antes e proponha outra solução (corte, close, a pessoa já chegou) ou vídeo gerado, com ok de créditos |

Rotação de cabeça até uns 6°, de braço até uns 8° a partir da pose desenhada. Além disso aparece o buraco atrás da peça: peça outra pose desenhada.

## 2. De onde vem o desenho

Nesta ordem: (1) imagens que o usuário já tem, inclusive as geradas antes; (2) rabisco dele fotografado em papel claro, com luz uniforme; (3) formas simples desenhadas em SVG por você (balão, check, seta, calendário), nunca um personagem principal feito de círculos; (4) geração de imagem nova, só com ok de créditos.

Ao pedir um desenho novo: personagem inteiro, fundo liso da cor do papel, membros afastados do corpo, contorno fechado, pose neutra. Isso é o que torna o recorte limpo. Use a maior resolução que existir.

## 3. Recorte

`python3 -I $SKILL/scripts/rig.py <slug>/rig.json <slug>/public/rig` (pede `pip install opencv-python-headless numpy`; o formato do `rig.json` está no topo do script).

1. Olhe a imagem e marque um polígono **folgado** por peça que se mexe; o script tira o papel que sobrar. Para achar coordenadas, desenhe uma grade sobre a imagem e leia.
2. `pivot` é a articulação (cotovelo, base do pescoço, base da antena). `z` é a ordem de desenho. `parent` faz a peça herdar o movimento de outra.
3. Olhos e boca entram em `eyes` e `mouth`: são apagados do desenho e redesenhados, para piscar, olhar e sorrir. Se sobrar cílio, aumente `eyes.erase`.
4. Abra `check.png` (polígonos e pivôs) e `check_base.png`. Borrão escondido atrás de uma peça é normal; na borda de movimento, não.

Poucas peças bastam: cabeça, um ou dois braços, um acessório que balança. Cada peça a mais é uma emenda a mais.

## 4. Animar

`assets/lib/Puppet.tsx`:

```tsx
import rig from '../public/rig/rig.out.json';
import {Puppet, DrawOn, onTwos, keyed, blinkAt, squashIn} from './lib/Puppet';

const drawn = onTwos(frame, fps);          // personagem a 12 desenhos/s
const t = drawn / fps;
<Puppet rig={rig} dir="rig" frame={drawn} boil={1.4}
  poses={{cabeca: {rot: keyed(HEAD, 'rot', t)}, braco: {rot: 1.5}}}
  face={{lookX: 8, smile: 1, blink: blinkAt(t), happy: 0}} />
```

- **Personagem a 12 desenhos/s, câmera e grafismos a 30.** É o que separa "desenho animado" de "recorte deslizando".
- **Poses-chave** numa lista com tempo (`at`) e canais; repetir a pose é segurar. Escreva a lista antes de ajustar curvas.
- `DrawOn` para o que se desenha (check, sublinhado, seta); `squashIn` para o que chega.

## 5. Atuar

- **Uma ideia por vez**, em três tempos: ocupado → percebe → reage. Escreva o que ele sente em cada um.
- **Olho primeiro**, cabeça depois, corpo por último. Antes de levantar a cabeça, abaixe um pouco (antecipação).
- **Arrasto:** o que balança (antena, cabelo, chapéu) segue 2–5 frames atrás e assenta com oscilação que morre.
- **Nunca congelado:** em repouso, piscada irregular, respiração leve, um aceno ou olhar de lado. Não invente flutuação sem motivo.
- **Assimetria:** braços fora de fase, cabeça nunca exatamente reta.
- Mãos que digitam: alternância a cada desenho, 1–2°, com variação semeada; pare de repente quando ele olhar para a câmera.
- Emoção troca com uma ação junto (piscada, aceno, amassa e estica), não só com a boca.

## 6. Traço e papel

- O fundo é a cor do papel do desenho (`rig.out.json` → `paper`), com as bordas da imagem esfumadas para não aparecer retângulo.
- `boil` entre 1 e 2: tremido leve. Acima disso vira gelatina. Texto e interface do produto ficam fora do boil.
- Desenhos que você acrescentar imitam o original: contorno escuro quente, um pouco mais grosso embaixo, pontas arredondadas, cor chapada. Linha uniforme e fina de vetor destoa.
- Caderno: folha com sombra e leve espessura; troque de página deslizando a folha, não girando, quando houver algo apoiado nela.

## 7. Planos e câmera

- Gancho nos primeiros 2–3 s: o problema acontecendo, sem introdução.
- A câmera nunca fica totalmente parada: aproximação lenta é o padrão; abra o plano para revelar.
- Movimento de 0,6–1 s, que pega embalo rápido e assenta devagar, e chega **junto** com a palavra ou o acontecimento.
- Prefira levar a câmera de um assunto ao outro a cortar; corte quando muda lugar ou momento.
- Em 9:16, personagem grande: cabeça ocupando pelo menos um quarto da largura.

## 8. Som sem créditos

- Efeitos: `sfx.mjs` (`tick` para teclas, `pop` para balão, `swish` para virada de cabeça, `shimmer` para conquista).
- Música: biblioteca livre (ver [audio.md](audio.md) §1).
- Narração: gravação do usuário, ou voz local (Piper e Kokoro têm vozes em português do Brasil; confira a licença da voz antes de uso comercial e avise que soa menos natural).

## 9. Checagens antes de mostrar

Stills no meio de cada pose, com um recorte ampliado do rosto e das articulações. Procure: sobra do olho ou da boca originais, papel recortado junto da peça, fresta no pescoço ou cotovelo, mão atravessando objeto, algo cortado pela borda no fim da aproximação. Depois a folha de contato do `qa.mjs`.

## 10. Blender

**Desenho 2D num mundo com volume** (caderno, página virando, pop-up, sombra real, câmera em volta): leia [blender.md](blender.md). Há script pronto e testado, sem conector.

**3D de verdade** (raio-x de produto, objeto modelado): precisa do Blender conectado por MCP (ver [biblioteca.md](biblioteca.md)). Ordem: combinar um quadro de referência → montar → um still em alta → só então renderizar. Modelo de personagem, animal ou mão vem do usuário; não modele do zero.
