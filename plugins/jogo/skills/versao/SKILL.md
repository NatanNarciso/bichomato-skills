---
description: Lança uma versão nova do Bichomato na página oficial de jogar. Só o Natan.
argument-hint: "[vX.Y.Z]"
allowed-tools: Bash(node *)
disable-model-invocation: true
---

Rode o comando abaixo e siga o guia que ele imprimir. Ele busca antes a versão mais nova das skills, então vale o guia impresso, e não o que você lembra de outra vez.

```
node "${CLAUDE_PLUGIN_ROOT}/scripts/jogo.mjs" guia versao
```

Pedido da pessoa: $ARGUMENTS
