# Marvel: Skrull Invasion

Jogo de luta 3D em terceira pessoa, feito para navegador com Three.js. Projeto de fã, sem vínculo oficial com Marvel, Disney ou Ubisoft.

## Jogar online

Quando o GitHub Pages concluir o primeiro deploy, o jogo ficará disponível em:

**https://paulombc.github.io/Marvel-Skrull-invasion/**

O deploy é automático a cada atualização enviada para a branch `main`. Também é possível acompanhar o processo em **Actions → Deploy to GitHub Pages**.

## Rodar localmente

É necessário servir os arquivos por HTTP (módulos ES e import maps não funcionam corretamente abrindo o HTML diretamente):

```bash
python -m http.server 8000
```

Abra http://localhost:8000 no navegador.

## Controles

| Ação | Teclado | Gamepad padrão |
|---|---|---|
| Movimento | WASD | Analógico esquerdo |
| Ataque leve | J | X / Quadrado |
| Ataque pesado | K | Y / Triângulo |
| Projétil | L | B / Círculo |
| Especial 1 | U | RB |
| Especial 2 | I | RT |
| Ultimate | O | LB + RB |
| Defender | Segurar Espaço | LB |
| Esquiva | Shift + direção | B + direção |
| Trocar reserva | Q | D-pad esquerdo |
| Fixar alvo | Tab | R3 |
| Pausar | Esc | Start |

Conecte o controle antes ou durante o jogo. O navegador pode exigir que um botão seja pressionado para liberar o gamepad.

## Conteúdo atual

- Arena 3D renderizada em Three.js, cenário urbano low-poly e câmera dinâmica.
- 24 personagens selecionáveis com cores, atributos e modelos procedurais; o Noturno agora tem modelo próprio com pele azul, olhos amarelos, cabelo preto volumoso, gola vermelha, luvas claras e cauda com ponta de seta.
- Combate com ataques leves/pesados, projéteis, especiais, ultimate, defesa, esquiva e energia. O Especial 1 do Noturno executa um teleporte ofensivo para perto do alvo.
- Inimigos com perseguição, ataque, atordoamento e variação de chefe.
- Menu com campanha (30 etapas estruturadas em 6 capítulos), arcade, treino e entrada de versus.
- HUD de vida/energia, feedback visual e efeitos sonoros sintetizados via Web Audio.
- Layout adaptável para telas menores.

## Estrutura

- `src/main.js`: cena Three.js, loop, interface e fluxo de jogo.
- `src/input.js`: teclado e Gamepad API.
- `src/player.js`, `src/enemy.js`, `src/combat.js`: lutadores, IA e combate.
- `src/characters.js`, `src/levels.js`: elenco e capítulos.
- `src/ui.js`, `src/audio.js`, `src/utils.js`: interface, áudio e utilitários.
- `assets/`: reservado para assets adicionais licenciados.

## Próximas expansões

O projeto usa modelos procedurais como base para garantir que rode sem baixar arquivos de personagens. Cenas narrativas completas, animações avançadas, segundo jogador local, sistema de progressão persistente, skins e assets externos licenciados são expansões futuras. O modo Versus aparece no menu como opção inicial, mas ainda não possui controle independente completo para o segundo jogador.

## Créditos e licenças

O código original deste repositório é distribuído sob MIT. Three.js é carregado pelo CDN jsDelivr e mantém sua própria licença MIT. Nenhum modelo Meshy ou arquivo de terceiros é incluído nesta versão; não se presume licença CC0 para conteúdo externo. Nomes e personagens Marvel são propriedade de seus respectivos titulares. Este é um projeto de fã, não comercial e não oficial.