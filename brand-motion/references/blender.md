# Desenho 2D no Blender (caderno e pop-up)

O desenho continua 2D e pronto: o Blender entra para dar a ele um mundo com volume. A página vira de verdade, o personagem sobe do papel como pop-up, faz sombra e a câmera gira em volta. As peças saem do mesmo `rig.py` do [personagem.md](personagem.md).

Sumário: 1 quando usar · 2 instalar · 3 rodar · 4 cena.json · 5 o que o script faz · 6 mudar a cena · 7 problemas já encontrados.

## 1. Quando usar

| Pedido | Motor |
|---|---|
| Personagem ganha vida na própria folha, câmera de frente | Remotion ([personagem.md](personagem.md)): mais rápido e nítido |
| Caderno sobre a mesa, página virando, pop-up, sombra real, câmera em volta | Blender (este arquivo) |
| Desenhar traço quadro a quadro (Grease Pencil) | fora deste modo: o desenho chega pronto |

Pergunte qual dos dois só se o pedido não deixar claro.

## 2. Instalar

Não precisa do aplicativo nem de conector: o Blender roda como módulo do Python.

```
python -m venv bl-venv
bl-venv/bin/pip install bpy pillow opencv-python-headless numpy     # Windows: bl-venv\Scripts\pip
```

Cada versão do `bpy` aceita uma versão específica do Python (a 5.3 usa Python 3.13). Se o `pip` não achar o pacote, é isso. Também precisa de `ffmpeg` no PATH.

Testado com `bpy` 5.3.1 em Linux sem placa de vídeo. Windows e macOS não foram testados.

Fonte de letra à mão: `npm pack @fontsource/caveat` (licença OFL), extraia e copie `files/caveat-latin-700-normal.woff` para a pasta da cena.

## 3. Rodar

```
<slug>/cena/
  cena.json  desenho.png  mao.woff
  rig/        # saída do rig.py
  sfx/        # node $SKILL/scripts/sfx.mjs <slug>/cena/sfx
```

```
bl-venv/bin/python $SKILL/scripts/blender_caderno.py <slug>/cena/cena.json <slug>/out --stills 0.0,0.9,3.8,5.9 --res 540x960
bl-venv/bin/python $SKILL/scripts/blender_caderno.py <slug>/cena/cena.json <slug>/out
node $SKILL/scripts/master.mjs <slug>/out/video.mp4 <slug>/out/final.mp4
```

1. **Stills primeiro**, em meia resolução (segundos cada): capa, meio da virada, uma pose, o fim. Olhe.
2. Um still em 1080x1920 do momento principal, com o rosto ampliado.
3. Só então o vídeo inteiro. Sem placa de vídeo, 6,5 s (78 desenhos em 1080x1920) levam cerca de 20 minutos: rode em segundo plano. Se parar no meio, rode de novo; os quadros prontos são reaproveitados.

## 4. cena.json

Coordenadas de peças e balão em pixels do desenho original; tempos em segundos.

```json
{
 "image": "desenho.png", "rig": "rig", "font": "mao.woff",
 "capa": "Nome da marca", "legenda": "horário marcado!",
 "duration": 6.5, "fps": 12, "samples": 10,
 "turn": [0.35, 1.35], "popup": [1.2, 1.95],
 "poses": {"cabeca": [{"at": 0, "rot": 3.2, "y": 7}, {"at": 3.3, "rot": 3.2, "y": 7},
                      {"at": 3.45, "rot": 4.2, "y": 12}, {"at": 3.85, "rot": -3.4, "y": -6}]},
 "jitter": [{"part": "braco_frente", "de": 1.9, "ate": 3.3, "rot": 1.8, "y": 3}],
 "face": [{"at": 0, "lx": 9, "ly": 6}, {"at": 3.45, "lx": 9, "ly": 7},
          {"at": 3.85, "lx": -2, "smile": 0.3}, {"at": 4.38, "lx": -2, "smile": 1, "happy": 1}],
 "bubble": {"at": 4.3, "pos": [715, 440]},
 "write": [4.75, 5.75],
 "sons": [{"arquivo": "sfx/swish.wav", "em": 0.4, "volume": 0.55},
          {"arquivo": "sfx/tick.wav", "de": 1.95, "ate": 3.3, "cada": 0.147, "volume": 0.3},
          {"arquivo": "sfx/pop.wav", "em": 4.33, "volume": 0.85}]
}
```

A atuação segue o [personagem.md](personagem.md) §5: segurar a pose, antecipar, chegar, assentar. Repita uma chave para segurar.

## 5. O que o script faz

- **Mundo:** mesa, caderno com espiral, lápis, papel pautado e a capa com o nome, que vira dobrando.
- **Personagem:** recorte inteiro com borda branca de adesivo, apoiado numa dobradiça na base; cada peça é um plano um pouco à frente, no seu pivô.
- **Rosto:** olhos e boca redesenhados por estado.
- **Luz:** sol mais céu somando 1,0 no papel, com transformação de cor `Standard`, para o desenho manter as cores originais. Se mudar um, ajuste o outro.
- **Ritmo:** tudo a 12 desenhos por segundo, inclusive a câmera (pegada de stop motion); o MP4 sai a 24.

Peça com `parent` (antena, rabo, laço) sai do cartão branco, para balançar sem deixar sombra branca no lugar.

## 6. Mudar a cena

O script é um modelo de **uma** cena. Para outra (quadro branco, mural, várias páginas, dois personagens), copie-o para a pasta do vídeo e altere `build()` e `pose()`; não edite o da skill para um vídeo só. Tamanho da página, do personagem e a inclinação do pop-up são as constantes no topo.

## 7. Problemas já encontrados

| Sintoma | Causa e saída |
|---|---|
| EEVEE não termina o primeiro quadro | sem placa de vídeo; o script usa Cycles |
| Quadro demora o triplo | redução de ruído ligada; deixe desligada, o grão combina com papel |
| Desenho lavado ou escurecido | luz somando mais ou menos que 1,0, ou transformação de cor diferente de `Standard` |
| Espiral ou balão cortado | confira os stills no **fim**, quando a câmera está mais perto |
| Sombra desenhada vira parte do recorte | o recorte tira cinza claro ligado à borda; sombra escura ou colorida precisa ser apagada no desenho |
| Parte branca do personagem some | contorno aberto deixou o papel entrar; feche o traço no desenho |
