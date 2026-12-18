# Áudio

Som é metade do filme: o mesmo corte que parece brusco mudo parece intencional quando uma nota começa nele. Entregue com música e efeitos, salvo loop de landing, overlay ou pedido contrário. Se o filme também vai rodar mudo, ele precisa se entender sem som.

## 1. Fontes, em ordem de preferência

**Música:** arquivo do usuário com licença para o uso → ElevenLabs (com ok de créditos) → biblioteca livre.
Há uma biblioteca de 11 faixas instrumentais geradas por IA e liberadas pelo autor para qualquer uso (não registrar em Content ID):
`https://github.com/alchaincyf/huashu-motion/releases/download/music-v1/<id>.mp3`, com `<id>` entre `warm-luminance` (121 bpm), `forward-motion` (120), `forward-drive` (120), `calm-tech` (100), `bright-step` (118), `grand-reveal` (128), `gentle-story` (84), `city-groove` (110), `focus-minimal` (96), `playful-spark` (125), `wide-horizon` (92). Licença em `music/LICENSE.md` e, em `music/catalog.json`, BPM, abertura e final de cada faixa (`refs.mjs get huashu-motion`). Anote a faixa em `audio.json`.
Outras fontes: acervos CC0 / CC BY (crédito anotado).

**Efeitos:** `node $SKILL/scripts/sfx.mjs <slug>/public/audio/sfx` gera `click`, `tick`, `pop`, `whoosh`, `swish`, `thud`, `hit`, `riser`, `shimmer` localmente, sem créditos nem licença de terceiros. Use também arquivos do usuário. Os sons em `remotion.media` citados pelas skills oficiais não têm licença que eu possa afirmar: confira antes de uso comercial.

**Voz:** gravação do usuário ou ElevenLabs. Se ele não quiser gastar créditos, voz local (Piper ou Kokoro, ambos com português do Brasil), conferindo a licença da voz.

## 2. ElevenLabs e créditos

Sem as ferramentas conectadas, siga com as outras fontes. **Cada geração gasta créditos do usuário.**

Antes da primeira geração:
1. **Consulte o plano e o saldo.**
2. **Licença:** o plano grátis não inclui uso comercial, e assinar depois não libera o que foi gerado no grátis. Vídeo comercial (anúncio, venda, cliente, canal monetizado) em plano grátis: avise e ofereça assinar **antes** de gerar, usar áudio próprio ou outra fonte. Uso não comercial no grátis exige creditar `elevenlabs.io` ou `11.ai` no título (música: `Eleven Music`).
3. **Estime** com o modo de estimativa da ferramenta (ex.: `estimate_only`). Sem ele, referência de dez/2026, que pode mudar: fala ≈ 1 crédito por caractere, efeito ≈ 200 por geração, música ≈ 900 por minuto. Multiplique pelas variações.
4. Mostre item, custo, total e saldo, e **espere o ok**.

Regras:
- **Uma variação por vez:** passe a quantidade explicitamente (`generations_count: 1`). O padrão do conector pode ser 2 para fala e 4 para o resto, e cada uma é cobrada.
- **Nunca repita a geração** por demora ou erro de download: consulte status ou histórico.
- Feche texto, voz, idioma e pronúncia de nomes **antes** de gerar.
- Salve em `public/audio/` e registre em `audio.json` (tipo, texto ou prompt, voz, modelo, arquivo, créditos). Antes de gerar, procure ali e reaproveite.
- Não conseguiu baixar: passe o link ao usuário e peça o arquivo.
- Ajuste visual nunca regenera áudio.

## 3. Ordem de trabalho

1. **BPM no brief.** O filme é montado na grade (`grid` do kit) mesmo antes de existir música. Faça o preview com os efeitos locais e, se ajudar, uma faixa livre no mesmo andamento como guia.
2. **Narração** logo após o brief: gere ou receba, meça (`npx remotion ffprobe`) e ajuste os beats à voz. Revelação acontece quando a palavra é dita: a animação começa antes e pousa nela.
3. **Música** com o preview visual aprovado, pedindo no prompt o BPM, a estrutura (entrada, subida, pausa, drop, final) e a duração. Se o usuário já tem a faixa, ela vem **antes** de tudo.
4. **Meça a faixa:** `node $SKILL/scripts/beats.mjs <faixa>` dá BPM, primeira batida e candidatos a drop. Atualize `BPM` e `OFFSET` no `theme.ts`; o filme se reposiciona. Alinhe o momento herói ao drop com `trimBefore`. Confiança baixa significa pulso incerto: não prometa corte na batida.
5. Confira: `qa.mjs <video> --bpm <n> --offset <s>` lista os cortes fora da batida.

## 4. Desenho de som e mix

- Três camadas: ambiente, ações (foley) e música. Ação importante tem som que combina com o material (papel, vidro, metal).
- Mas **no máximo um efeito por corte**, sobre uma trilha que já tem percussão. Efeito em tudo vira ruído.
- Pelo menos um quase silêncio antes da virada em filmes acima de 20 s; o som seguinte é um dos mais importantes.
- Trilha termina de verdade (acorde final ou batida seca), não num fade qualquer no meio da frase. Prefira cortar a música em fronteira de compasso.
- Níveis relativos (`volume` no `<Audio>`): narração 1; música 0,15–0,25 sob voz (abaixe com função do frame durante as falas) e 0,6–0,8 sozinha; efeitos 0,3–0,6.
- Master: `node $SKILL/scripts/master.mjs <render.mp4> <final.mp4>` leva a −14 LUFS com pico até −1 dBTP.

## 5. Comparar trilhas

Para escolher entre duas ou mais trilhas ou mixagens, o usuário compara **a mesma imagem no mesmo volume**; a mais alta sempre parece melhor.

```bash
for n in a b; do
  npx remotion ffmpeg -y -i <slug>/out/base.mp4 -i <slug>/public/audio/trilha-$n.mp3 -map 0:v -map 1:a -c:v copy -c:a aac -shortest <slug>/out/mix-$n.mp4
  node $SKILL/scripts/master.mjs <slug>/out/mix-$n.mp4 <slug>/out/comparar-$n.mp4
done
```

Envie como A e B, com os mesmos efeitos e o mesmo ponto de entrada no drop.

## 6. Economizar

Sugira música e efeitos próprios; use os efeitos locais; reaproveite poucos efeitos; corte ou repita uma trilha por compassos em vez de gerar outra.

Diga na entrega o que você não conseguiu julgar de ouvido: você mede o áudio, não o escuta.
