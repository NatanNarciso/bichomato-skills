---
description: Liga ou desliga o salvar automático do jogo Bichomato, só para esta pessoa. Use quando ela pedir para salvar sozinho, parar de salvar sozinho ou perguntar se está ligado.
argument-hint: "[ligar | desligar]"
allowed-tools: Bash(node *)
---

Rode o comando abaixo e siga o guia que ele imprimir. Ele busca antes a versão mais nova das skills, então vale o guia impresso, e não o que você lembra de outra vez.

```
node "${CLAUDE_PLUGIN_ROOT}/scripts/jogo.mjs" guia automatico
```

Pedido da pessoa: $ARGUMENTS
