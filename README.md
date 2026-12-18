# brand-motion

Skill para agentes de IA criarem vídeos motion em código: anúncios, filmes de lançamento, demos de produto, explainers, reels, clipes musicais e desenho animado simples. O vídeo é feito em [Remotion](https://www.remotion.dev/) (React), e o áudio pode vir dos seus arquivos, de efeitos gerados localmente ou da ElevenLabs.

Segue o formato aberto de Agent Skills (uma pasta com `SKILL.md`), então roda no Claude e em outros agentes que leem esse formato. Testada no Claude, no Muse e no Antigravity; no Codex deve funcionar pelo mesmo formato, mas ainda não foi testada.

A skill não é um gerador de vídeo. Ela dá ao agente um método de direção: material real do produto, três direções visuais para você escolher, brief aprovado antes do código, build, áudio, revisão automática dos renders e entrega.

## O que ela faz

- **Direção antes do código.** Levanta o material real (interface, cores, fontes, logo), propõe três direções com quadros-chave e só constrói depois do brief aprovado.
- **Vídeo de produto.** A interface real em tela cheia ou em close, uma demonstração por vez, legível no celular, 60 fps na entrega.
- **Ritmo e transições.** Gancho nos primeiros segundos, curva de energia, cortes na batida da música, transições com tempo definido (incluindo partículas em Skia).
- **Áudio.** Efeitos sonoros sintetizados localmente (sem créditos), detecção de BPM, masterização em −14 LUFS e regras para gastar o mínimo de créditos da ElevenLabs.
- **Revisão.** `qa.mjs` gera folhas de contato, mede energia por segundo, acha trechos mortos, piscadas e cortes fora da batida.
- **Personagem sem gerador de vídeo.** Recorta um desenho em peças (`rig.py`) e anima por código (`Puppet.tsx`). Opcional: cena de caderno pop-up no Blender.

## Estrutura

```
brand-motion/
  SKILL.md          # instruções principais da skill
  CREDITOS.md       # créditos e licenças das referências
  references/       # direção, ritmo, movimento, transições, áudio, revisão, Remotion, personagem, Blender, biblioteca
  scripts/          # qa, beats, sfx, master, rig, blender_caderno, refs
  assets/lib/       # kit Remotion: câmera, movimento, grade musical, palavras, transições, partículas, fantoche
  assets/skia/      # partículas e corte de resolução em Skia
```

## Instalação

Clone o repositório e copie a pasta `brand-motion/` (a que tem o `SKILL.md`) para a pasta de skills do seu agente:

```bash
git clone https://github.com/LeandroOlveira/brand-motion.git
```

| Agente | Status | Onde colocar |
|---|---|---|
| Claude Code | testado | `~/.claude/skills/brand-motion/` |
| Claude.ai / app do Claude | testado | compacte a pasta num `.zip` e envie na área de Skills das configurações |
| Antigravity | testado | `~/.gemini/config/skills/brand-motion/` (ou `~/.agents/skills/brand-motion/`) |
| Muse | testado | importe a pasta como skill pelo Muse |
| Codex | não testado | `~/.agents/skills/brand-motion/` ou `.agents/skills/` dentro do projeto |

Exemplo no Claude Code:

```bash
mkdir -p ~/.claude/skills
cp -r brand-motion/brand-motion ~/.claude/skills/
```

Depois é só pedir um vídeo ao agente. No Claude Code também dá para chamar `/brand-motion`.

## Requisitos

- Node.js 18 ou mais novo (Remotion e os scripts). O ffmpeg vem com o Remotion.
- Opcional: Python 3 com `opencv-python-headless` e `numpy` para o modo personagem (`rig.py`).
- Opcional: Blender (`bpy`) para a cena de caderno.
- Opcional: conector (MCP) da ElevenLabs para narração e música. Cada geração gasta créditos da sua conta, e a skill pede confirmação antes.

A skill monta o workspace em `~/brand-motion/`, fora do seu projeto, e não altera o repositório de onde foi chamada.

## Exemplo de uso

```
Faz um vídeo de lançamento de 30 s para o meu app, formato 9:16 para reels.
Usa as telas reais do projeto e a fonte da marca. Sem narração, só trilha e efeitos.
```

O agente vai ler o projeto, propor três direções, pedir sua escolha, escrever o brief e, depois do seu ok, construir e revisar o vídeo.

## Licenças

O código e os textos deste repositório estão sob licença MIT (ver `LICENSE`). Parte do código de partículas e transições deriva do [Cinetic Studio](https://github.com/Leonxlnx/cinetic), também MIT; o aviso está em `brand-motion/CREDITOS.md`.

Atenção a duas coisas que não são deste repositório:

- **Remotion** tem licença própria: uso gratuito para pessoas e equipes pequenas, mas empresas maiores precisam de licença paga. Confira em [remotion.dev/license](https://www.remotion.dev/license).
- **Repositórios de consulta** baixados por `scripts/refs.mjs` não vêm no pacote e mantêm suas licenças. Alguns são só para uso não comercial. A lista está em `brand-motion/CREDITOS.md`.

## Contribuindo

Issues e pull requests são bem-vindos.
