# Skills do Bichomato

Comandos do Claude Code para criar o jogo Bichomato em equipe, sem precisar entender de Git.

- Jogar: https://jogo.n7core.com.br
- Ver o que acabou de ser salvo: https://teste.n7core.com.br

## Primeira vez

1. Combine com o Natan qual conta do GitHub usar. No login aparece um código; o dono da conta pode aprová-lo de outro computador.
2. Abra o Claude Code e digite, uma linha por vez:

```
/plugin marketplace add NatanNarciso/bichomato-skills
/plugin install jogo@bichomato
/reload-plugins
/jogo:instalar
```

3. Feche o Claude Code, abra de novo dentro da pasta do jogo e digite `/jogo:comecar`.

No Windows, se o primeiro comando reclamar que falta o Git, instale por https://git-scm.com e tente de novo.

## No dia a dia

| Comando | O que faz |
|---|---|
| `/jogo:comecar` | pega a última versão, conta as novidades e abre o jogo, que continua recebendo sozinho o que os outros enviam |
| `/jogo:salvar` | junta com o trabalho dos outros, testa e envia para a página de teste |
| `/jogo:automatico` | liga ou desliga o salvar automático, só para você |
| `/jogo:desfazer` | volta atrás em algo que você fez |
| `/jogo:versao` | lança uma versão na página de jogar (só o Natan) |

Entre um e outro, é só pedir ao Claude o que você quer no jogo. A sincronização nunca mexe no que você ainda não enviou: se alguém mudou o mesmo arquivo, a novidade espera você salvar.

## Para quem mantém

As skills se atualizam sozinhas: basta enviar para a `main` daqui. Cada comando busca o guia mais novo antes de agir; comando novo ou descrição nova aparece na sessão seguinte.
O plugin não tem `version` de propósito: assim, cada envio já conta como versão nova.

- `plugins/jogo/guias/`: o que o Claude lê em cada comando.
- `plugins/jogo/scripts/jogo.mjs`: os passos do Git, iguais para todo mundo.
- `npm test`: simula duas pessoas mexendo ao mesmo tempo. Rode antes de enviar.

O que for enviado aqui roda no computador de todos os devs. Este repositório é público: nada de senha, endereço interno ou código do jogo.
