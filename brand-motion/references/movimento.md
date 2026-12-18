# Movimento, câmera e composição

Sumário: 1 por que algo se move · 2 curvas e princípios · 3 câmera · 4 tempo de leitura · 5 composição · 6 tipografia · 7 acabamento · 8 personagens e 3D · 9 cheiro de template.

## 1. Todo movimento tem um verbo

O movimento útil se descreve com um verbo: juntar, separar, alinhar, ligar, filtrar, revelar, causar. "O que mudou entre antes e depois?" deve se entender olhando o objeto, sem legenda explicando uma animação sem relação. Movimento decorativo (flutuar, respirar, partículas) para "não ficar parado" não resolve plano morto; dê ao plano um acontecimento.

Cada plano tem um acontecimento: algo difere entre o primeiro e o último quadro. Uma ação focal por vez, com silhueta clara. Causa, depois reação, em sequência.

## 2. Curvas e princípios

Código gera movimento mecânico: tudo se move junto, na mesma curva, na mesma quantidade. Corrija:

- **Chegadas** desaceleram forte (`outExpo`, `outQuart`); **saídas** são mais curtas e aceleram. Linear só para o que é constante por natureza (rolagem, rotação contínua).
- **Antecipação:** um pequeno movimento contrário antes do grande.
- **Sobreposição e arrasto:** não mova as partes ao mesmo tempo; o líder sai, o resto segue 2–4 frames depois e assenta por último. Escalone listas com teto de atraso total.
- **Peso:** pesado demora a sair e a parar; leve estala e quica. Mola e overshoot só onde há física; quicar por reflexo é vício.
- **Arcos** em vez de retas para o que é vivo ou arremessado.
- **Nada de gêmeos:** dois elementos com mesmo ângulo, fase e tempo denunciam código. Varie com `random('seed')`.
- **Exagere** um pouco além do que parece confortável; sutil demais some no vídeo.
- **Poses-chave primeiro:** acerte os stills de cada pose, depois o movimento entre elas.

Referência de duração a 30 fps (a 60, dobre os quadros): microfeedback 3–5 frames · troca de estado 6–10 · mudança de layout 10–15 · entrada autoral do herói 15–24. Movimento rápido (mais de ~60 px por frame em 1080p) pede motion blur ou fica picotado.

## 3. Câmera

2D também tem câmera: push, pull, parallax, pan, chicote, foco, quadro dentro do quadro. Use o `<Camera>` do kit (um mundo, keyframes de posição e zoom).

- Cada movimento tem um alvo e um motivo escritos no brief.
- A câmera enquadra o que o beat conta: chega, assenta, e só então a leitura acontece. Perseguir o sujeito com leve atraso e inclinação dá vida; câmera dura e sincronizada parece zoom de slide.
- Alvos vizinhos: faça pan entre eles em vez de abrir e fechar à toa.
- Um plano-assinatura que se lembre (plano-sequência, revelação de escala, transição feita do próprio material).
- Efeito com posição na tela (íris, zoom, seguidor) precisa ser calculado depois da câmera, ou desalinha.

## 4. Tempo de leitura

Você sabe o que acontece porque escreveu; o espectador vê uma vez, em velocidade normal. Para cada plano liste as **leituras** em ordem; cada uma precisa de tempo para o olho achar, entender e registrar. Duas ao mesmo tempo, ele vê uma.

- **Ação rápida, sentido lento:** o gesto pode ser veloz se anunciado, mas o que significa precisa de pausa.
- **Conduza o olho** antes: ele vai para o que se move, brilha, é grande ou está sendo olhado.
- Texto parado na tela, depois de terminar de entrar: pelo menos `caracteres ÷ 15 + 1` segundos. Título principal ≥ 2 s.
- Palavras rápidas em sequência (uma por batida) funcionam quando é **uma palavra** por quadro, grande, no mesmo lugar.
- Para ir mais rápido, coloque menos palavras, não menos tempo.

## 5. Composição

Você está fazendo vídeo, não página web.

- **Um protagonista por quadro**, grande: pelo menos um terço da altura útil nos momentos-chave. Três níveis de tamanho (protagonista, apoio, rótulo) e não mais.
- Contraste de escala é a ferramenta mais barata: detalhe gigante, depois o conjunto.
- Respiro generoso. Na dúvida, tire elemento.
- Luz e cor de destaque seguem o protagonista; o apoio fica quieto.
- Largura 1080: título ≥ 84 px, texto de apoio importante ≥ 44 px; nada abaixo de ~28 px. Escale proporcionalmente.
- Margem segura: ≥ 80 px nas laterais e 100 px em cima e embaixo; em 9:16, nada crítico nos ~220 px do topo nem nos ~380 px da base.
- Contraste mínimo AA. Verifique cor sobre cor parecida.
- Legenda nunca cobre a ação.

## 6. Tipografia

- No máximo duas famílias, de preferência as da marca. Hierarquia por peso e tamanho antes de cor.
- Títulos grandes pedem tracking levemente negativo e entrelinha 0,95–1,1; corpo, 1,3.
- Quebras de linha escolhidas à mão; nada de palavra órfã. Meça com `@remotion/layout-utils` (`fitText`, `measureText`) depois da fonte carregada.
- Números que mudam: `font-variant-numeric: tabular-nums`.
- Português correto, com acentos que a fonte realmente tenha (teste "ção, ã, é, ô").
- Ênfase em texto: um recurso só no filme (bloco de cor varrendo, ou peso, ou anotação desenhada com `@remotion/rough-notation`).

## 7. Acabamento

Grão, vinheta, glow, profundidade de campo e light leaks são tempero, só onde o estilo pede. Em fundo claro, menos grão; em pixel art e vetor, nenhum. Gradientes grandes em fundo escuro criam faixas: adicione leve ruído. Linhas de 1 px tremulam em movimento: use ≥ 2 px.

Escolha **um** material ou efeito forte e leve-o até o fim, em vez de empilhar cinco.

## 8. Personagens e 3D

Personagem em código: model sheet (frente, 3/4, lado, expressões) antes das cenas; mude emoção com transição atuada, nunca trocando de um frame para outro; o olho age primeiro, o corpo depois; algo vivo em repouso (piscar, respirar). Orgânicos feitos de formas geométricas costumam ficar com cara de ícone: prefira material real, ilustração própria ou um dos motores da biblioteca.

3D (`@remotion/three`): só quando a profundidade conta algo (objeto físico, camadas de interface, escala). Luz de área suave mais ambiente discreto lê melhor que luz ambiente forte. Detalhes em [remotion.md](remotion.md).

Desenho pronto que precisa ganhar vida (cartoon, aquarela, mascote): [personagem.md](personagem.md).

## 9. Cheiro de template

Se aparecer sem motivo no conceito, tire: explosão de partículas, aberração cromática, lens flare, neon glow genérico, curva elástica em tudo, gradiente roxo-azul, vidro fosco, emojis como ícone, blobs flutuando, grade em perspectiva "tecnológica", fade-e-sobe em todo elemento, cards todos iguais em fila, pontinhos de fundo, rótulo minúsculo em caixa alta espaçada acima de cada título, a mesma estrutura (palavras → prompt digitado → checklist → resultado → logo) que todo vídeo de IA usa.
