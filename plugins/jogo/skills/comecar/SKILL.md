---
description: Prepara o jogo Bichomato para trabalhar: pega a última versão, mostra o que os outros fizeram e abre o jogo neste computador. Use quando a pessoa disser que quer começar, continuar, abrir o jogo ou ver as novidades.
argument-hint: ""
allowed-tools: Bash(node *)
---

Rode o comando abaixo e siga o guia que ele imprimir. Ele busca antes a versão mais nova das skills, então vale o guia impresso, e não o que você lembra de outra vez.

```
node "${CLAUDE_PLUGIN_ROOT}/scripts/jogo.mjs" guia comecar
```

Pedido da pessoa: $ARGUMENTS
