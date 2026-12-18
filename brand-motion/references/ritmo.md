# Ritmo

Um filme pode estar certo em todo quadro e ainda ser chato. O chato tem forma reconhecível: um acontecimento a cada 4–5 s, o mesmo movimento em toda cena (card cresce, segura, encolhe), uma só escala de plano, toda curva suave de 0,7 s e música parada num pad até uma pancada no fim.

Ritmo é **contraste entre trechos**, não velocidade. Rápido o tempo todo é tão plano quanto lento o tempo todo. Os números abaixo são pontos de partida medidos em filmes de terceiros; sirva o conceito, não a tabela.

## 1. Escolha a rota

| Rota | O que leva o olho | Cortes | Serve para |
|---|---|---|---|
| **Contínua** | um mundo, a câmera atravessa, objetos passam de um momento ao outro | 0–2 | marca precisa e calma, um mecanismo, uma interface |
| **Montagem** | a batida: cada corte cai nela e cada quadro se lê na hora | muitos | hype, hardware, "olha quanto faz" |
| **Híbrida** | espinha contínua rompida por uma ou duas rajadas | só nas rajadas | a maioria dos lançamentos |

## 2. Desenhe a curva de energia

Antes do mapa de batidas, dê nota 0–10 para cada trecho de poucos segundos e olhe a forma.

- **Gancho até 3 s.** Movimento, impacto, forma não resolvida ou pergunta. Não precisa ser frenético.
- **Sobe em degraus.** Cada seção acrescenta algo nomeável (entra o bumbo, a câmera começa a viajar, os cortes dobram). Rampa que não se ouve nem se vê é platô.
- **Rajada** perto de 30–60 % da duração: 5–8 mudanças em poucos segundos, cercada por planos mais longos.
- **Momento herói** no ponto musical mais forte (o drop, o primeiro tempo depois da subida).
- **Uma pausa**, quando merece: quase silêncio por 0,5–1,5 s e depois imagem e som no mesmo frame.
- **Pouso:** uma ideia, segurada, com a música terminando de verdade.

Formas que leem como tédio: linha reta em 3–5 com pancada no fim; subida que chega ao topo nos últimos 2 s; mesma energia em toda cena.

## 3. Densidade por compasso

Acontecimento é tudo que o olho ou o ouvido registra como novo: corte, elemento pousando, câmera partindo ou parando, palavra, impacto, instrumento entrando.

| Trecho | Acontecimentos por compasso | Duração de plano ou movimento |
|---|---|---|
| gancho | 2–4 | movimentos de 0,25–0,5 s |
| subida | 2–4, crescendo | 1–2 batidas |
| pausa | 0–1 | segura 1–2 batidas |
| pico / montagem | 4–8 | ½–1 batida por plano |
| final | 1–2 | ≥ 1,5 s na marca |

Regra de fundo: **nenhum trecho passa de uns dois compassos sem algo novo**, salvo pausa planejada. As durações de plano devem variar muito (pelo menos 4× entre o menor e o maior); duração igual é metrônomo.

## 4. O que muda entre trechos

Mude pelo menos duas destas em cada fronteira de seção, e todas no drop: escala do plano (detalhe extremo ↔ geral) · velocidade (golpe de 0,25 s contra deslize de 2 s, rampas dentro do movimento) · família de curva · câmera (parada ↔ viajando ↔ chicote) · densidade (um objeto ↔ grade de nove) · cor e fundo · textura musical.

## 5. Rajadas

- Feitas de material real: resultados, telas, números. Enchimento inventado parece banco de imagem.
- Um eixo comum (mesma posição, cor ou forma) para ler como um movimento só.
- Acelere por dentro: 2 batidas por plano, depois 1, depois ½, depois pare.
- Cada corte na batida (±1 frame a 30 fps, ±2 a 60) e cada plano já entra em movimento.
- O olho fica parado no lugar e o que muda é o que ele vê (âncora fixa com o mundo trocando atrás; um enquadramento com rótulo novo por passo).

Fora das rajadas, corte em frase e informação; cortar em toda batida cansa.

## 6. Continuidade: o que separa filme de slides

Em toda fronteira de seção, nomeie o que **sobrevive e se move**: a mão, o sujeito, um contêiner que vira a próxima cena, um palco que se abre a partir do sujeito, a câmera entrando num card até ele ser a cena, o elenco que se dobra na assinatura. Se nada sobrevive, é troca de slide, por mais ritmo que tenha. Construa a ligação como **um elemento que muda**, não como dois que fazem crossfade.

Outras costuras: match cut (mesma forma ou movimento dos dois lados), corte na ação, chicote com borrão, cor que cresce até virar fundo, causa e efeito (o que cai numa cena bate na seguinte). Som também liga: antecipe o áudio da próxima cena ou deixe o da anterior vazar sobre o corte.

Nunca termine dois planos seguidos do mesmo jeito.

## 7. A grade musical comanda

Decida o BPM no brief e escreva todo tempo em **batidas**, não em segundos soltos (`beat(n)` do kit em [remotion.md](remotion.md)). Assim trocar a trilha ou o andamento reposiciona o filme inteiro mudando uma linha.

Andamentos de partida: calmo 80–100 · tecnológico e enérgico 100–125 · hype 125–150. A sensação de velocidade vem mais dos cortes e da percussão que do BPM.

Ações precisam **terminar** na batida: se o elemento leva 12 frames para chegar, ele sai 12 frames antes.

## 8. Final

Rime com a abertura (mesmo lugar, pose ou motivo, mudado). Marca ou CTA segurado ≥ 1,5 s com vida mínima. Para loop, o último quadro precisa emendar no primeiro: confira com `qa.mjs --loop`.

## Ensaio do texto, antes de animar

Palavra que não dá tempo de ler não se conserta com animação melhor.

1. No brief, uma linha por frase de tela, com o segundo em que fica **legível** e o segundo em que começa a sair.
2. Renderize um rascunho só com as frases, no tempo certo, em fundo neutro e com a fonte do filme (uma prop `somenteTexto` na composição; 30 fps e `--scale=0.5` bastam).
3. Assista uma vez, sem pausar, lendo em voz alta. A frase que você não terminou ganha tempo ou perde palavras. Duas frases disputando o olho viram uma, ou uma espera.
4. Leia a lista sozinha: ela conta a história sem a imagem? Frases que se repetem ou podem trocar de lugar pedem corte.

Só então anime. Mostre o rascunho ao usuário quando o texto ainda estiver em aberto.
