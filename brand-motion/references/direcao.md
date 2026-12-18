# Direção

Sumário: 1 material real · 2 identidade · 3 conversa · 4 forma e personalidade · 5 três direções · 6 tratamento · 7 brief.

## 1. Material real antes de qualquer desenho

Um filme sobre um produto é feito do produto. Junte em `<slug>/materials/` e **olhe cada arquivo**. Anote em `materials.md` o que é, de onde veio e a licença. O que faltar é uma lacuna a declarar, não a preencher com invenção.

Procure nesta ordem:
1. A máquina do usuário (normalmente ele está dentro do projeto): README, docs de design (`DESIGN.md`, `BRAND.md`), tokens (`tailwind.config.*`, `@theme`, variáveis CSS, `theme.ts`, `components.json`), fontes (`next/font`, `@font-face`), logo, ícones, screenshots, gravações, copy da landing, componentes e telas principais.
2. Site, loja, página do repositório, posts de lançamento.
3. O produto rodando, com dados reais. Screenshots de repositório só de um dev server que já esteja no ar (subir um pode gravar arquivos lá).

Sobre o material:
- **Interface:** capturas são a referência, não necessariamente o plano. Quando ela precisa se mexer (digitar, acender um card, rolar, a câmera atravessar), reconstrua em React no mesmo tamanho, com texto, cores, tipografia e ícones reais, e compare lado a lado com a captura. Nada de caixas cinzas.
- **Fatos:** todo número, nome, promessa e texto de interface na tela precisa apontar para uma fonte (arquivo, página, fala do usuário). Registre em `materials.md`. Dado ilustrativo é marcado como tal. O que não tem fonte não aparece nem é narrado.
- **Conteúdo dentro da interface** (fotos, avatares, produtos): do próprio projeto primeiro; depois imagens com licença livre, registradas.
- **Privacidade:** screenshots podem mostrar nomes, mensagens e contas. Recorte, mascare ou pergunte.
- **Vídeo do usuário** (alguém demonstrando, gravação de tela) entra como está; processe só se pedirem.

## 2. Identidade

| Caso | Como reconhecer | Identidade vem de |
|---|---|---|
| **Projeto** | há código na pasta e o vídeo é sobre esse produto | leitura do repo |
| **Referências** | o usuário manda arquivos, pasta, prints, links ou vídeo | o material enviado |
| **Do zero** | não há nenhum dos dois | construída na conversa |

Os casos se combinam. Se estiver ambíguo, pergunte em uma linha. Salve em `brand.json`: cores com papel (fundo, texto, destaque), fontes, radius, sombras, logo, modo claro/escuro, tom de voz e a **origem** de cada valor (`repo`, `referencia`, `proposto`). Mostre um resumo curto. Sem logo, o nome em tipografia.

Use as cores do produto antes de inventar. Cuidado com o "visual padrão de IA": fundo quase preto, gradiente roxo-azul, glow em tudo, vidro fosco sem motivo. Só use se vier da marca ou for pedido.

### Desmontar uma referência em vídeo
Antes de imitar uma pegada, meça. De `~/brand-motion`, rode `node $SKILL/scripts/qa.mjs <caminho>/ref.mp4 --out <slug>/out/ref` e `node $SKILL/scripts/beats.mjs <caminho>/ref.mp4 --out <slug>/out/ref-beats.json`: você terá folha de contato, energia por segundo, cortes, duração dos planos e BPM. Depois olhe quadros seguidos onde algo muda (`--strip a:b`). Anote:
- quanto tempo fica parado, quantos cortes, onde está a rajada;
- tamanho dos elementos em relação ao quadro e quanto de respiro;
- como as coisas entram (curva seca ou suave, com ou sem motion blur) e o que liga um plano ao outro;
- câmera, tipografia, textura, relação com o som.

Se um link não abrir, peça prints ou o arquivo. Pergunte o que exatamente atraiu. Se a meta é superar a referência, os números dela são o piso.

Escolha também um ou dois **trabalhos de referência** para o nível (um filme, uma abertura, um anúncio) e escreva o que aprender (composição, ritmo, gramática de câmera, lógica de cor) e o que não levar (personagens, designs, melodias, planos, logos).

## 3. Conversa

Rodadas curtas. **O que o usuário já disse está respondido.** Se ele entregou roteiro, direção e referências, vá direto ao brief, marque o que você decidiu como proposta e peça um ok. Pergunte só o que muda o resultado, com o seu padrão escrito para ele corrigir ("vou assumir 30 s, 16:9, sem narração; ok?"). Quando o pedido é uma linha ("faz um vídeo de lançamento"), faça a leitura do material antes e mande **uma** mensagem: o que entendeu (o produto e a única coisa que o filme deve deixar na cabeça) e as 3 ou 4 decisões que mais mudam o filme, cada uma com padrão e alternativas citadas por exemplos que ele reconheça.

Cubra, quando não for óbvio:
- **Onde passa:** feed (autoplay mudo, 16:9 ou 1:1), Reels/TikTok/Shorts (9:16, legendas), hero de landing (loop sem som), palco (16:9 com som), GIF de README.
- **Duração** e prazo. Curto e firme ganha de longo e esticado; 15–45 s resolve a maioria dos casos.
- **Som:** precisa funcionar mudo ou é guiado por som? Narração, música e efeitos: cada um gerado, enviado por ele ou ausente.
- **Pessoas e material:** só código, 3D, filmagem, gravação de tela, mistura.

## 4. Forma da mensagem e personalidade

A forma da mensagem decide a linguagem de movimento mais que a categoria do produto.

| Forma | Soa como | Linguagens que servem | Erro comum |
|---|---|---|---|
| Afirmação | "Chegou X." | tipografia cinética, objeto 3D, campo generativo | tour de interface |
| Fluxo | "Digite isto, receba aquilo." | demo com cursor, morph contínuo | formas abstratas sem produto |
| Mecanismo | "Por isso funciona." | diagrama animado, mundo plano | rajada de cortes |
| Evidência | "O número dobrou." | história com dados, colagem editorial | números passando ilegíveis |
| Lista | "Cinco novidades." | capítulos tipográficos, grade modular, um objeto que vira cada item | cinco slides iguais |
| Transformação | antes / depois | morph contínuo, tela dividida | corte entre duas imagens paradas |
| História | "Um agente acorda…" | personagem, mundo plano, desenho à mão, fotos | tópicos |
| Vitrine | "Olha o que faz." | um artefato feito a fundo, showreel num único eixo | lista de funções |

Dê notas de −2 a +2, com evidência do material: preciso↔brincalhão (curvas e formas), calmo↔enérgico (andamento e cortes), premium↔acessível (respiro, escala tipográfica, densidade), técnico↔humano (código e diagramas ou rostos e traço). Escreva em uma frase ("preciso, calmo, premium, técnico"). Marca calma define o **visual**, não obriga o filme a ser lento: num lançamento, o padrão é ter energia, a menos que peçam o contrário.

## 5. Três direções

Salvo se o estilo já veio decidido, proponha três, sobre o mesmo conteúdo, que difiram em **linguagem ou material**, não só em cor, e também em energia (nunca três quietas):
- **A · Encaixe:** a que a forma e a personalidade indicam.
- **B · Amplificada:** a mesma mensagem com um recurso mais ousado (plano-sequência, tipografia como protagonista, mundo 3D).
- **C · Inesperada:** outra linguagem que ainda carrega a mensagem (colagem, desenho à mão, um objeto físico, um mundo do cotidiano que se abre na interface).

Em vídeo de produto, veja primeiro as referências da galeria em [biblioteca.md](biblioteca.md) (lowkey.so) e cite no cartão a que inspirou cada direção.

Em vídeo de produto, cada direção abre com um **tipo de gancho diferente**, e o cartão diz qual:

| Gancho | Os primeiros segundos mostram |
|---|---|
| Produto de cara | a interface, antes de qualquer afirmação |
| Afirmação forte | uma frase ou um número que se pode conferir adiante |
| Problema | a dor, antes de qualquer tela |
| Cena | uma situação com gente, depois o produto |
| Cartela | o nome ou o logo se anunciando |
| Suspense | o produto escondido até a virada |
| Montagem | cortes rápidos no ritmo |

Afirmação e número precisam ser verdadeiros e sustentados pelo que o filme mostra.

Um conceito é uma frase sobre a **imagem**, não sobre o produto. Ideias que costumam funcionar: um elemento que se transforma em tudo; uma câmera atravessando escalas; reação em cadeia em que cada batida causa a próxima; antes/depois que invade a si mesmo; mudança de estado no próprio material (tinta, papel, calor); um pixel que ganha resolução; o filme ser o próprio resultado do produto. A primeira ideia que vem para um estilo costuma ser o clichê dele: gere várias e descarte.

Para cada direção, renderize **um quadro-chave real** em resolução final (código de verdade, material de verdade) e escreva um cartão:

```
A · <nome por referência reconhecível>
Logline: o filme em uma frase, com gancho e final
Gancho: <tipo>. Último quadro: <o que se vê>
Referência: <link e o que se aproveita>
Linguagem e material:
Paleta (hex, de onde veio) e tipografia:
Ritmo: contínuo / montagem / híbrido, BPM, o que os 3 primeiros segundos mostram sem som
O que atravessa as cenas:
Custo (simples / médio / ambicioso) e risco:
```

Nomeie por referência ("changelog do Linear", "vinheta da Apple"), nunca por adjetivo ("moderno premium"). O usuário escolhe ou mistura por camada (composição de uma, paleta de outra). Se as três dependem de um objeto desenhado (mascote, emblema), faça esse objeto bom primeiro: um objeto fraco afunda as três. Depois de escolhida, não desvie sem avisar.

Estilos prontos para propor ou aprofundar: [biblioteca.md](biblioteca.md).

## 6. Tratamento

Antes do build completo (filmes acima de uns 10 s), escreva no brief:
1. **Curva de energia e mapa de batidas** ([ritmo.md](ritmo.md)).
2. **Cadeia de continuidade:** uma linha por transição dizendo o que leva o olho do plano N ao N+1 (`botão enviar → panela laranja → fundo limão → balão`). Elo que você não consegue nomear é um corte; só fica se o corte for a ideia.
3. **Quatro stills:** gancho, momento herói, quadro mais denso, final. Se um still não funciona como pôster, o filme também não.
4. **Leituras por plano:** o que o espectador precisa entender, em ordem, e quanto tempo cada coisa leva ([movimento.md](movimento.md) §4).
5. **Três candidatas de estrutura** em poucas linhas (jornada única, antes/depois, contagem, lista que vira) e por que escolheu uma.

Com roteiro: parta de uma situação, não de uma definição; um eixo só (se as seções podem ser embaralhadas, não há eixo); o problema antes do mecanismo; número convertido em escala que se sente; a narração diz motivo e consequência, a imagem mostra estrutura e sequência; o final volta à cena de abertura em vez de resumir.

## 7. Brief aprovado

Em `<slug>/brief.md`:

- Objetivo, público e uso (comercial ou não), a única coisa que fica na cabeça
- Formato: resolução, fps, duração em segundos e frames, BPM
- Direção escolhida (2–4 linhas) e o que atravessa o filme
- Beats:

| compasso.batida | t (s) | Beat | Texto na tela | Visual | Movimento e câmera | Som |
|---|---|---|---|---|---|---|

- Estilo: paleta, tipografia, textura, câmera, o que está **proibido** neste filme (os vícios do estilo)
- Áudio: fonte de cada faixa, roteiro final da narração, estimativa de créditos
- Fatos na tela e suas fontes
- Fora de escopo

Só avance com o ok. O brief é a fonte da verdade; mudanças atualizam o brief primeiro.

Formatos: 9:16 1080×1920 · 1:1 1080×1080 · 4:5 1080×1350 · 16:9 1920×1080. Vídeo de produto: 60 fps (rascunho em 30). Desenho, personagem e caderno: 30, ou 60 quando houver câmera rápida.
