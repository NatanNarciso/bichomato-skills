---
description: Prepara este computador para criar o jogo Bichomato (Git, Node, GitHub e a pasta do jogo). Use na primeira vez, ou quando faltar algum programa.
argument-hint: "[pasta]"
allowed-tools: Bash(node *) Bash(git --version) Bash(gh --version) Bash(gh auth status*)
---

A pessoa pode não ser programadora. Fale em português simples, um passo por vez, e faça você mesmo tudo que der.

1. Confira `node -v` (24 ou mais novo), `git --version` e `gh --version`.
2. Instale só o que faltar, avisando antes em uma frase:
   - Windows: `winget install --id OpenJS.NodeJS.LTS -e`, `winget install --id Git.Git -e`, `winget install --id GitHub.cli -e` (com `--accept-source-agreements --accept-package-agreements`). Uma janela do Windows pode pedir permissão: avise a pessoa para clicar em Sim.
   - Mac: `brew install node git gh`. Sem o Homebrew, mande a pessoa baixar em https://nodejs.org e https://cli.github.com.
   - Se instalou algo e o comando ainda não é encontrado, peça para fechar e abrir o Claude Code de novo e repetir `/jogo:instalar`.
3. Se `gh auth status` disser que não há login, rode `gh auth login --hostname github.com --git-protocol https --web` em segundo plano, leia o código que ele mostra e passe à pessoa junto com o endereço https://github.com/login/device. Se a conta não for dela, quem digita o código nesse endereço é o dono da conta, no próprio computador; assim ninguém precisa passar senha. Espere confirmar.
4. Pergunte o nome da pessoa (o primeiro nome basta, diferente do nome dos outros). Todos podem usar a mesma conta do GitHub, e é por este nome que se sabe quem fez o quê. Depois rode o comando abaixo. Ele aceita o convite do repositório, baixa o jogo na pasta `bichomato` do usuário, instala tudo e liga a atualização automática das skills. Se a pessoa indicou uma pasta, acrescente `--pasta "<caminho>"`.

```
node "${CLAUDE_PLUGIN_ROOT}/scripts/jogo.mjs" instalar --nome "<nome da pessoa>"
```

5. Se disser que falta acesso, a conta usada no login não participa do jogo: a pessoa precisa falar com o Natan.
6. No fim, explique: feche o Claude Code, abra de novo **dentro da pasta do jogo** (o comando mostra qual é) e digite `/jogo:comecar`.

Pedido da pessoa: $ARGUMENTS
