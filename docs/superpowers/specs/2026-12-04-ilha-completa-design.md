# NESTOY — Ilha completa: Torre dos Números, Jardim das Cores e Lago das Descobertas

**Data:** 2026-12-04 · **Branch:** `ilha-completa` · **Aprovado por:** Lucas ("Isso, monta e faz um preview pra mim").
**Base:** Ilha-Ninho (`2026-11-18-nestoy-ilha-ninho-design.md`) e Árvore das Letras (`2026-11-26-arvore-das-letras-design.md`), que continuam valendo. Regras do dono em `CLAUDE.md`.

## 1. Intenção

Antes de criar unidades extras no Farol e na Árvore, **todo lugar da ilha ganha pelo menos uma unidade funcionando**, para a ilha inteira estar viva na primeira publicação. Faltam três lugares, hoje "em breve": Torre dos Números, Jardim das Cores e Lago das Descobertas. Tudo ensina **inglês**; o Nino fala em português.

Lucas quer ver um preview enquanto é construído e ajustar no meio.

## 2. Objetivos, não-objetivos, anti-objetivos

**Objetivos**
- Os três lugares passam de "em breve" a **prontos** na ilha, cada um com interior navegável e **uma unidade de 6 paradas** (Música, Lição 1–3, História, Desafio com figurinha), montada pelo banco de atividades e pelo nível adaptativo da Árvore.
- Cada lugar cresce com as paradas, ganha o seu fio no ninho, figurinhas na sua seção do ninho e palavras no Treino de memória.
- Preview na Vercel ao fim de cada lugar.

**Não-objetivos:** unidades 2+ de qualquer lugar; segundo personagem com outra voz; novas ilhas.

**Anti-objetivos**
- Mudar a voz do Nino, regravar falas aprovadas ou mudar o visual aprovado (regra do `CLAUDE.md`). Falas novas usam a mesma voz e o mesmo gerador; Lucas ouve no preview antes de ir para produção.
- Voz robótica do aparelho em qualquer situação.
- Conteúdo em português como aprendizado; vermelho para erro; laranja fora do Nino.
- O Farol e a Árvore mudarem de comportamento.

## 3. Conteúdo

| Lugar (cor) | Interior | Unidade 1 | Palavras (en) | Jeito de jogar |
|---|---|---|---|---|
| **Torre dos Números** (`#F5B12E`) | Torre de blocos de madeira, um andar (patamar) por parada, subindo | **Numbers 1–10** | one … ten | Contar figuras ("How many apples?" → toque no 3), tocar no número dito, ligar número à quantidade; música de contagem |
| **Jardim das Cores** (`#A57BEA`) | Caminho de pedrinhas entre canteiros, um canteiro por parada | **Colors** | red, blue, yellow, green, orange, purple, pink, brown, black, white | Tocar na cor dita, achar "the blue ball" entre objetos coloridos, ligar cor à mancha; música das cores |
| **Lago das Descobertas** (`#2EB8A4`) | Pedras e um deque à beira do lago, uma pedra por parada | **Hello!** (diálogo do dia a dia) | hello, goodbye, good morning, good night, thank you, please, "What's your name?" → "My name is…", "How are you?" → "I'm fine!" | O Nino puxa a conversa e a criança toca no cartão com a resposta certa (desenhos de gesto: mão acenando, sol da manhã, lua, coração…); só o Nino fala |

Cores como conteúdo podem usar vermelho (é a palavra *red*), mas nunca como sinal de erro.

## 4. Abordagem

**Escolhida:** repetir o modelo da Árvore — banco (`content/areas/<area>/bank.json`) → gerador → arquivo de unidade comum (`content/units/<area>-1.json`), que passa no `unitSchema` existente; interior em SVG por funções puras; tela do lugar como `/arvore`; volta para a ilha com crescimento e fio; acesso por área. As peças da Árvore que hoje dizem "letras" são generalizadas por área sem mudar o comportamento da Árvore.

**Descartada:** cada lugar feito do zero com jeito próprio — mais lento e deixa a ilha incoerente.

## 5. Arte

- Reaproveitar figuras existentes (apple, ball, sun, moon, fish, cat… e os animais).
- Novas: **cartões de número** (1–10, no estilo dos cartões de letra), **manchas de cor** (10) e **gestos do Lago** (aceno, sol da manhã, lua de boa noite, coração de obrigado, mãos de por favor, criança dizendo o nome, carinha feliz "I'm fine").
- Interiores e estados na ilha ("pronto" já existe no desenho da ilha para os três; níveis de crescimento novos, como na árvore).

## 6. Voz e música

- Falas novas pelo pipeline existente (`content/lines.json`/unidades → `public/audio/`), mesma voz "Lingoo" e mesmo modelo, com verificação por transcrição. Nenhuma fala existente é regravada.
- Uma música curta por lugar, como as da Árvore (`chant.py`).
- Lucas ouve no preview; nada vai para produção sem o "pode" dele.

## 7. Ordem e preview

1. Generalizar as peças por área (sem mudar a Árvore).
2. Torre dos Números completa → **preview 1**.
3. Jardim das Cores completo → **preview 2**.
4. Lago das Descobertas completo → **preview 3**.
5. Validação e revisão geral.

## 8. Deixado para quem constrói

Lista final de frases e objetos, letras das músicas e das histórias (curtas, tom do Nino), níveis de crescimento visual de cada lugar, organização interna do código — dentro das regras acima.
