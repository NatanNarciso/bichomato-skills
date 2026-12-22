# Começar a trabalhar no jogo

A pessoa pode não ser programadora: português simples, sem jargão (nada de "branch", "merge", "commit"), e decida sozinho o que for técnico.

1. Se você já deixou o jogo aberto nesta sessão (`abrir` ou `npm run dev` em segundo plano), pare-o antes.
2. Rode `{{JOGO}} comecar`. Ele traz o que os outros fizeram e mostra as novidades.
   - `CONFLITO`: siga a seção "Quando duas pessoas mexeram na mesma coisa" abaixo.
   - `PRIMEIRO_SALVAR`: há mudanças da pessoa que ainda não foram enviadas e tocam no mesmo lugar que os outros mexeram. Explique e ofereça `/jogo:salvar`.
   - Outro erro: resolva se for simples; senão, explique em uma frase.
3. Rode `{{JOGO}} abrir` em segundo plano. Leia a saída e confirme o endereço (em geral http://localhost:5173). Enquanto estiver aberto, ele busca a cada 30 segundos o que os outros enviaram:
   - `CHEGOU`: já entrou no jogo da pessoa. Por isso os arquivos podem mudar sozinhos: se um deles mudou desde que você leu, leia de novo antes de editar e nunca desfaça a mudança do outro.
   - `ESPERANDO`: a novidade não entrou para não mexer no que a pessoa ainda não enviou. Ela entra no próximo salvar.
   - `REABRIR`: chegaram peças novas. Refaça este guia desde o passo 1.
4. Leia o `CLAUDE.md` da pasta do jogo, se ainda não leu: ali está como criar cada coisa.
5. Conte em poucas linhas o que os outros fizeram, com nomes, diga que o jogo aberto se atualiza sozinho, com as mudanças dela e com o que os outros enviarem, e pergunte o que ela quer criar hoje.
6. Se apareceu `Salvar automático: NAO_ESCOLHIDO`, pergunte uma vez: "Quer que eu salve sozinho sempre que terminar algo, ou você avisa quando estiver bom?". Rode `{{JOGO}} automatico ligar` ou `{{JOGO}} automatico desligar` conforme a resposta.

Endereços: página de teste, com o que todos salvaram: {{TESTE}}. Página oficial, para jogar: {{JOGAR}}.

{{CONFLITO}}
