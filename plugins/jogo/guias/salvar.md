# Salvar e enviar as mudanças

A pessoa pode não ser programadora: português simples, sem jargão (nada de "branch", "merge", "commit"), e decida sozinho o que for técnico.

1. Veja o que mudou (`git status` e `git diff` na pasta do jogo). Se houver algo que não tem relação com o que a pessoa pediu, pergunte antes de enviar.
2. Se mudou desenho, rode `npm run previa` e olhe `previa/sprites.png`.
3. Rode `{{JOGO}} salvar "<frase curta em português dizendo o que mudou>"`, com limite de tempo de 6 minutos. Se a pessoa não disse o que mudou, escreva a frase você mesmo a partir do que viu. Ele junta com o trabalho dos outros, testa, envia e espera aparecer na página de teste.
4. Conforme o resultado:
   - `NO_AR`: conte que está em {{TESTE}} e que os outros já podem ver. Quem estiver com a página aberta recebe a novidade sozinho.
   - `NADA`: não havia mudança para enviar.
   - `CONFLITO`: siga a seção abaixo.
   - `TESTE_FALHOU`: nada foi enviado. Leia o erro, conserte e rode de novo. Nunca apague nem afrouxe um teste para passar.
   - `NAO_PUBLICOU`: foi enviado, mas a página de teste continuou na versão anterior. Investigue, conserte e salve de novo.
   - `DEMORA`: foi enviado, e o servidor ainda não terminou. Avise que deve aparecer em alguns minutos.

Regras: nunca use `git push --force`, `git reset --hard` nem `git clean`. Nunca envie por outro caminho que não este comando.

{{CONFLITO}}
