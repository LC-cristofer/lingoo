@AGENTS.md

# Regras do dono do projeto (Lucas)

## Pontos críticos: nunca mudar sem permissão explícita

Antes de alterar qualquer item abaixo, explique ao Lucas o que quer mudar e por quê, e espere ele responder "pode" (ou equivalente). Uma aprovação vale só para a mudança descrita; não vale para outras.

- **Voz do Nino e áudio:** gravações (`public/audio/`), falas (`content/lines.json`), a voz/modelo/configuração do gerador (`tools/audio/`), músicas, efeitos e o jeito de tocar o som (`src/audio/`). Nunca regravar uma fala já aprovada.
- **Visual aprovado:** cores, tipografia, Nino, ilha, interiores e telas já aprovadas (ver `docs/superpowers/specs/` e `docs/arte/`).
- **Progresso e dados salvos das crianças:** formato do progresso (`lingoo:progress:v3`), preferências (`lingoo:settings:v1`), cadastro (`lingoo:profile:v1`) e qualquer migração.
- **Cadastro e regras de acesso:** perguntas do cadastro, onde cada criança começa, quando cada área/galho/parada abre.
- **Publicação:** juntar ao `main` ou publicar em produção só quando o Lucas pedir.

Correções de bugs que tocam nesses pontos também precisam de permissão: descreva a causa e a correção proposta primeiro.

## Produto

- O NESTOY ensina **inglês** a crianças brasileiras de 5 a 8 anos. O Nino fala em português; o conteúdo aprendido é em inglês.
- Responder ao Lucas sempre em português.
