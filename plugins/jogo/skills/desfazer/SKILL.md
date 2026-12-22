---
description: Desfaz uma mudança que a pessoa fez no jogo Bichomato, já enviada ou ainda não. Use quando a pessoa pedir para desfazer, voltar atrás ou descartar algo do jogo.
argument-hint: "[o que desfazer]"
allowed-tools: Bash(node *)
---

Rode o comando abaixo e siga o guia que ele imprimir. Ele busca antes a versão mais nova das skills, então vale o guia impresso, e não o que você lembra de outra vez.

```
node "${CLAUDE_PLUGIN_ROOT}/scripts/jogo.mjs" guia desfazer
```

Pedido da pessoa: $ARGUMENTS
