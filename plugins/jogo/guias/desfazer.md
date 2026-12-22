# Desfazer uma mudança

A pessoa pode não ser programadora: português simples, sem jargão.

1. Rode `{{JOGO}} desfazer`. Ele mostra o que ainda não foi enviado e as últimas mudanças enviadas **por esta pessoa**.
2. Descubra o que ela quer desfazer. Se não estiver claro, pergunte, mostrando as opções em palavras simples.
3. Conforme o caso:
   - **Ainda não enviado, só uma parte:** desfaça você mesmo nos arquivos.
   - **Ainda não enviado, tudo:** rode `{{JOGO}} desfazer --nao-salvo`. Nada se perde de vez: fica guardado, e `git stash list` mostra.
   - **Já enviado:** rode `{{JOGO}} desfazer <código>` e depois `{{JOGO}} salvar "Desfaz: <o que era>"`. Se responder `CONFLITO`, alguém construiu em cima daquilo; nada foi alterado. Desfaça à mão só a parte dela, preservando a dos outros.
4. Mudança de outra pessoa: não desfaça. Sugira conversar com ela.

Nunca use `git reset --hard`, `git clean` nem `git push --force`.
