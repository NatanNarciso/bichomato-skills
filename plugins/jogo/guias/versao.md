# Lançar uma versão (só o Natan)

1. Rode `{{JOGO}} versao`. Ele confere se é o Natan e mostra a última versão e o que entrou desde então.
2. Escolha o número se ele não disse: novidade de jogo sobe o do meio (v0.2.0 → v0.3.0); só conserto sobe o último.
3. Escreva as novidades no topo de `NOVIDADES.md` (crie se não existir), em português para quem joga, com o nome de quem fez cada coisa. Mostre a ele e peça confirmação: isto muda a página oficial.
4. Confirmado: `{{JOGO}} salvar "Novidades da vX.Y.Z"` e, com `NO_AR`, `{{JOGO}} versao vX.Y.Z`.
5. `NO_AR` quer dizer que {{JOGAR}} já está na versão nova. Se algo falhar, a versão anterior continua no ar; explique o que houve.
