---
description: Envia as mudanças da pessoa no jogo Bichomato: junta com o trabalho dos outros, testa e põe na página de teste. Use quando a pessoa pedir para salvar, enviar, publicar ou mostrar aos outros o que fez no jogo.
argument-hint: "[o que mudou]"
allowed-tools: Bash(node *)
---

Rode o comando abaixo e siga o guia que ele imprimir. Ele busca antes a versão mais nova das skills, então vale o guia impresso, e não o que você lembra de outra vez.

```
node "${CLAUDE_PLUGIN_ROOT}/scripts/jogo.mjs" guia salvar
```

Pedido da pessoa: $ARGUMENTS
