// Os passos do Git feitos do mesmo jeito para todo mundo, sem depender de o Claude lembrar a ordem.
// A primeira palavra da saída (NO_AR, CONFLITO...) diz ao guia o que aconteceu.

import { spawn, spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const TESTE = process.env.BICHOMATO_TESTE ?? 'https://teste.n7core.com.br';
const JOGAR = process.env.BICHOMATO_JOGAR ?? 'https://jogo.n7core.com.br';
const DONO = 'NatanNarciso';
const REPO = `${DONO}/bichomato`;
const LOJA = 'bichomato';
const PLUGIN = `jogo@${LOJA}`;
const LOJA_REPO = `${DONO}/bichomato-skills`;
const CONFIG = join(homedir(), '.bichomato.json');
const CLAUDE = process.env.CLAUDE_CONFIG_DIR ?? join(homedir(), '.claude');
const AQUI = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const MAX_MB = 10;

class Aviso extends Error {}
const parar = (texto) => { throw new Aviso(texto); };
const dormir = (ms) => new Promise((ok) => setTimeout(ok, ms));
const lerJson = (arquivo) => { try { return JSON.parse(readFileSync(arquivo, 'utf8')); } catch { return null; } };

// ---------- pasta do jogo e Git ----------

function pastaAcima(inicio) {
  for (let d = inicio; ; d = dirname(d)) {
    if (lerJson(join(d, 'package.json'))?.name === 'bichomato' && existsSync(join(d, '.git'))) return d;
    if (dirname(d) === d) return '';
  }
}

function acharPasta() {
  const aqui = pastaAcima(process.cwd());
  if (aqui) return aqui;
  const salva = lerJson(CONFIG)?.pasta;
  if (salva && existsSync(join(salva, '.git'))) return salva;
  return parar('SEM_JOGO: não achei a pasta do jogo neste computador. Use /jogo:instalar.');
}

let pasta = '';
// mensagens do Git em inglês, porque algumas são lidas aqui
const ambiente = { ...process.env, GIT_TERMINAL_PROMPT: '0', GIT_EDITOR: 'true', GIT_MERGE_AUTOEDIT: 'no', LANGUAGE: 'C', LC_MESSAGES: 'C' };
delete ambiente.LC_ALL;
const rodar = (cmd, args, opcoes) => {
  const r = spawnSync(cmd, args, { cwd: pasta || undefined, env: ambiente, encoding: 'utf8', windowsHide: true, maxBuffer: 2 ** 26, ...opcoes });
  return { ok: r.status === 0, saida: (r.stdout ?? '').trim(), tudo: `${r.stdout ?? ''}${r.stderr ?? ''}${r.error?.message ?? ''}`.trim() };
};
const esperarParado = (ms) => Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms);
/** com o jogo aberto, a sincronização pode estar usando o Git neste instante: espera a vez */
const tenta = (cmd, args, opcoes = {}) => {
  let r = rodar(cmd, args, opcoes);
  for (let i = 0; i < 10 && cmd === 'git' && !args.includes('push') && !r.ok && /\.lock'|cannot lock ref/.test(r.tudo); i++) {
    esperarParado(300);
    r = rodar(cmd, args, opcoes);
  }
  return r;
};
const git = (...args) => {
  const r = tenta('git', ['-c', 'core.quotepath=false', ...args]);
  return r.ok ? r.saida : parar(`ERRO no git ${args[0]}: ${r.tudo.slice(-1500)}`);
};
const gitOk = (...args) => tenta('git', args).ok;
const linhas = (texto) => texto.split('\n').filter(Boolean);
const juntando = () => gitOk('rev-parse', '-q', '--verify', 'MERGE_HEAD');
const conflitos = () => linhas(git('diff', '--name-only', '--diff-filter=U'));
const mudancas = () => linhas(git('status', '--porcelain', '-uall'));

const NPM = [
  join(dirname(process.execPath), 'node_modules/npm/bin/npm-cli.js'),
  join(dirname(process.execPath), '../lib/node_modules/npm/bin/npm-cli.js'),
].find(existsSync);
// sem shell quando dá, porque no Windows o npm é um .cmd
const npm = (...args) => NPM
  ? tenta(process.execPath, [NPM, ...args])
  : tenta('npm', args, { shell: process.platform === 'win32' });

function buscar() {
  const r = tenta('git', ['fetch', '-q', '--tags', 'origin', 'main'], { timeout: 60_000 });
  if (!r.ok) parar(`SEM_REDE: não consegui falar com o GitHub.\n${r.tudo.slice(-600)}`);
}

function conferirLugar() {
  const atual = git('rev-parse', '--abbrev-ref', 'HEAD');
  if (atual !== 'main') parar(`ERRO: a pasta do jogo está em "${atual}", e o normal é "main". Guarde o que houver e volte para main antes.`);
}

function instalarPacotes() {
  const marca = join(pasta, 'node_modules', '.bichomato');
  const lock = createHash('sha1').update(readFileSync(join(pasta, 'package-lock.json'))).digest('hex');
  if (existsSync(marca) && readFileSync(marca, 'utf8') === lock) return;
  console.log('Instalando as peças do jogo...');
  const r = npm('ci', '--no-audit', '--no-fund');
  if (!r.ok) parar(`ERRO ao instalar as peças. Se o jogo estiver aberto (npm run dev), feche e tente de novo.\n${r.tudo.slice(-1500)}`);
  mkdirSync(dirname(marca), { recursive: true });
  writeFileSync(marca, lock);
}

function avisarConflito() {
  const lista = conflitos();
  const quem = linhas(git('log', '--no-merges', '--format=%an: %s', 'HEAD..MERGE_HEAD', '--', ...lista)).slice(0, 8);
  parar(`CONFLITO nestes arquivos (pasta ${pasta}):\n${lista.map((a) => `- ${a}`).join('\n')}\nDo outro lado:\n${quem.join('\n')}`);
}

/** traz o que está no GitHub, sem nunca reescrever o que a pessoa fez */
function juntar() {
  if (gitOk('merge-base', '--is-ancestor', 'origin/main', 'HEAD')) return;
  const r = tenta('git', ['merge', '--no-edit', 'origin/main']);
  if (r.ok) return;
  if (juntando()) avisarConflito();
  if (/overwritten by merge/.test(r.tudo)) parar('PRIMEIRO_SALVAR: há mudanças não enviadas no mesmo lugar em que os outros mexeram.');
  parar(`ERRO ao juntar: ${r.tudo.slice(-1500)}`);
}

// ---------- atualização das skills ----------

function claude(...args) {
  // o claude pode ser .exe ou .cmd no Windows; os argumentos são todos fixos
  return tenta('claude', args, { shell: process.platform === 'win32', timeout: 40_000, cwd: homedir() });
}

function instalado() {
  const lista = lerJson(join(CLAUDE, 'plugins', 'installed_plugins.json'))?.plugins?.[PLUGIN] ?? [];
  return [...lista].sort((a, b) => String(b.lastUpdated).localeCompare(String(a.lastUpdated)))[0] ?? null;
}

function atualizarSkills() {
  // carregado direto de uma pasta (testes): não há o que atualizar
  if (process.env.BICHOMATO_SEM_ATUALIZAR || !instalado()) return AQUI;
  const ok = claude('plugin', 'marketplace', 'update', LOJA).ok && claude('plugin', 'update', PLUGIN).ok;
  if (!ok) console.log('(não consegui conferir se há skill nova; seguindo com a que está aqui)');
  const novo = instalado()?.installPath;
  return novo && existsSync(join(novo, 'guias')) ? novo : AQUI;
}

/** sem isto, plugin de fora não se atualiza sozinho */
function ligarAtualizacao() {
  const arquivo = join(CLAUDE, 'settings.json');
  const atual = existsSync(arquivo) ? lerJson(arquivo) : {};
  if (!atual || typeof atual !== 'object') return false;
  atual.extraKnownMarketplaces = {
    ...atual.extraKnownMarketplaces,
    [LOJA]: { source: { source: 'github', repo: LOJA_REPO }, ...atual.extraKnownMarketplaces?.[LOJA], autoUpdate: true },
  };
  mkdirSync(CLAUDE, { recursive: true });
  writeFileSync(arquivo, `${JSON.stringify(atual, null, 2)}\n`);
  return true;
}

function guia(nome) {
  const raiz = atualizarSkills();
  const ler = (n) => readFileSync(join(raiz, 'guias', `${n}.md`), 'utf8').trim();
  if (!/^[a-z]+$/.test(nome ?? '') || !existsSync(join(raiz, 'guias', `${nome}.md`))) parar(`ERRO: não existe o guia "${nome}".`);
  const comando = `node "${join(raiz, 'scripts', 'jogo.mjs').replaceAll('\\', '/')}"`;
  console.log(ler(nome).replace('{{CONFLITO}}', () => ler('_conflito'))
    .replaceAll('{{JOGO}}', () => comando).replaceAll('{{TESTE}}', TESTE).replaceAll('{{JOGAR}}', JOGAR));
}

// ---------- quem é quem ----------

const EMAIL_NATAN = `110243556+${DONO}@users.noreply.github.com`;
const apelido = (nome) => (nome ?? '').normalize('NFD').replace(/[^a-zA-Z0-9]+/g, '-').toLowerCase().replace(/^-|-$/g, '');

/** a conta do GitHub pode ser a mesma para todos: quem fez o quê vem do nome gravado nesta pasta */
function identificar(nome) {
  const a = apelido(nome);
  if (!a) parar('FALTA_NOME: diga o nome da pessoa.');
  git('config', '--local', 'user.name', nome);
  git('config', '--local', 'user.email', a === 'natan' ? EMAIL_NATAN : `${a}@bichomato.invalid`);
  console.log(`As mudanças feitas aqui vão aparecer como "${nome}".`);
}

// ---------- comandos ----------

function instalar(args) {
  if (Number(process.versions.node.split('.')[0]) < 24) parar(`ERRO: o Node daqui é o ${process.version}, e o jogo precisa do 24 ou mais novo.`);
  const opcao = (o) => { const i = args.indexOf(o); return i >= 0 ? args[i + 1] : undefined; };
  const nome = opcao('--nome')?.trim();
  if (!apelido(nome)) parar('FALTA_NOME: pergunte o nome da pessoa e rode de novo com --nome "<nome>".');
  const destino = resolve(opcao('--pasta') ?? join(homedir(), 'bichomato'));
  const eu = tenta('gh', ['api', 'user']);
  if (!eu.ok) parar('SEM_LOGIN: entre no GitHub primeiro (gh auth login).');
  const { login } = JSON.parse(eu.saida);
  gitGh();
  if (!existsSync(join(destino, '.git'))) {
    const convites = tenta('gh', ['api', 'user/repository_invitations']);
    for (const c of convites.ok ? JSON.parse(convites.saida) : []) {
      if (c.repository?.full_name === REPO) tenta('gh', ['api', '-X', 'PATCH', `user/repository_invitations/${c.id}`]);
    }
    if (!tenta('gh', ['api', `repos/${REPO}`]).ok) parar(`SEM_ACESSO: o usuário "${login}" ainda não foi convidado para ${REPO}.`);
    const r = tenta('gh', ['repo', 'clone', REPO, destino]);
    if (!r.ok) parar(`ERRO ao baixar o jogo: ${r.tudo.slice(-1000)}`);
  }
  pasta = destino;
  if (lerJson(join(pasta, 'package.json'))?.name !== 'bichomato') parar(`ERRO: ${pasta} já existe e não é o jogo. Escolha outra pasta.`);
  identificar(nome);
  instalarPacotes();
  writeFileSync(CONFIG, JSON.stringify({ pasta }));
  const auto = ligarAtualizacao();
  console.log(`PRONTO: o jogo está em ${pasta}`);
  console.log(auto ? 'As skills vão se atualizar sozinhas.' : 'Não consegui ligar a atualização automática: em /plugin > Marketplaces > bichomato, ligue o auto-update.');
}
const gitGh = () => tenta('gh', ['auth', 'setup-git']);

function comecar() {
  if (juntando()) avisarConflito();
  conferirLugar();
  buscar();
  const antes = git('rev-parse', 'HEAD');
  juntar();
  instalarPacotes();
  // conta desde o último começar, porque a sincronização pode já ter trazido coisas sem a pessoa ver
  const visto = tenta('git', ['config', '--local', 'bichomato.visto']).saida;
  const desde = visto && gitOk('merge-base', '--is-ancestor', visto, 'HEAD') ? visto : antes;
  const novas = novidades(desde);
  git('config', '--local', 'bichomato.visto', git('rev-parse', 'HEAD'));
  console.log(`PRONTO: a pasta ${pasta} está com a última versão.`);
  console.log(novas.length ? `\nChegou agora:\n${novas.slice(0, 20).join('\n')}` : `\nNada novo desde a última vez. As mais recentes:\n${git('log', '--no-merges', '-8', '--format=%an, %cr: %s')}`);
  console.log(`\nSalvar automático: ${modoAutomatico() || 'NAO_ESCOLHIDO'}`);
  const minhas = mudancas();
  if (minhas.length) console.log(`\nMudanças desta pessoa que ainda não foram enviadas:\n${minhas.join('\n')}`);
}

/** o que os outros fizeram desde um ponto */
function novidades(desde) {
  const eu = git('config', 'user.email');
  return linhas(git('log', '--no-merges', '--format=%ae%x09%an, %cr: %s', `${desde}..HEAD`))
    .filter((l) => !l.startsWith(`${eu}\t`)).map((l) => l.slice(l.indexOf('\t') + 1));
}

// ---------- jogo aberto, acompanhando o que os outros enviam ----------

/**
 * Traz o que os outros enviaram só quando dá para fazer sem encostar no trabalho da pessoa.
 * Nunca cria conflito: o que não entra sozinho fica para o salvar ou o começar.
 */
function sincronizar() {
  if (juntando() || git('rev-parse', '--abbrev-ref', 'HEAD') !== 'main') return 'ESPERANDO: a pasta está no meio de outra tarefa.';
  buscar();
  if (gitOk('merge-base', '--is-ancestor', 'origin/main', 'HEAD')) return '';
  if (!gitOk('merge-base', '--is-ancestor', 'HEAD', 'origin/main')) return 'ESPERANDO: há novidades dos outros, que entram quando a pessoa salvar.';
  // trocar as peças com o jogo aberto pode derrubá-lo
  if (!gitOk('diff', '--quiet', 'HEAD', 'origin/main', '--', 'package-lock.json')) return 'REABRIR: chegaram peças novas do jogo. Use /jogo:comecar para receber.';
  const antes = git('rev-parse', 'HEAD');
  const r = tenta('git', ['merge', '--ff-only', '-q', 'origin/main']);
  if (r.ok) return `CHEGOU:\n${novidades(antes).slice(0, 20).join('\n')}`;
  if (/overwritten by merge/.test(r.tudo)) return 'ESPERANDO: os outros mexeram num arquivo que a pessoa também está mudando. Entra quando ela salvar.';
  return `ESPERANDO: não consegui trazer as novidades agora. ${r.tudo.slice(-300)}`;
}

/** abre o jogo e fica sincronizando enquanto ele estiver aberto */
function abrir() {
  const args = ['run', 'dev', '--', '--open'];
  const opcoes = { cwd: pasta, stdio: 'inherit' };
  const jogo = NPM ? spawn(process.execPath, [NPM, ...args], opcoes) : spawn('npm', args, { ...opcoes, shell: process.platform === 'win32' });
  let ultimo = '';
  const relogio = setInterval(() => {
    let aviso;
    try { aviso = sincronizar(); } catch (e) { if (!(e instanceof Aviso)) throw e; aviso = e.message; }
    // o mesmo aviso não se repete a cada volta
    if (aviso && aviso !== ultimo) console.log(`[sincronizar] ${aviso}`);
    ultimo = aviso;
  }, Number(process.env.BICHOMATO_INTERVALO ?? 30_000));
  jogo.on('error', (e) => { clearInterval(relogio); console.log(`ERRO ao abrir o jogo: ${e.message}`); process.exitCode = 1; });
  jogo.on('exit', (codigo) => { clearInterval(relogio); process.exitCode = codigo ?? 0; });
  for (const sinal of ['SIGINT', 'SIGTERM']) process.on(sinal, () => { clearInterval(relogio); jogo.kill(sinal); });
}

function conferirArquivos() {
  for (const nome of linhas(git('diff', '--cached', '--name-only', '--diff-filter=ACMR'))) {
    if (/(^|\/)\.env|\.(pem|key|p12)$/i.test(nome)) parar(`ERRO: "${nome}" parece ter senha ou chave e não deve ser enviado.`);
    if (statSync(join(pasta, nome)).size > MAX_MB * 2 ** 20) parar(`ERRO: "${nome}" passa de ${MAX_MB} MB. Diminua antes de enviar.`);
  }
}

async function salvar(args) {
  conferirLugar();
  if (args[0] === '--ajuda') return pedirAjuda(args.slice(1).join(' '));
  if (args[0] === '--continuar') {
    if (!juntando()) parar('ERRO: não há nada para continuar. Use salvar com uma frase.');
    const comMarca = conflitos().filter((a) => existsSync(join(pasta, a)) && /^(<{7}|>{7})( |$)/m.test(readFileSync(join(pasta, a), 'utf8')));
    if (comMarca.length) parar(`CONFLITO: ainda há marcas em ${comMarca.join(', ')}`);
    git('add', '-A');
    git('commit', '--no-edit', '-q');
  } else {
    if (juntando()) avisarConflito();
    const frase = args.join(' ').trim();
    if (mudancas().length) {
      if (!frase) parar('ERRO: faltou a frase dizendo o que mudou.');
      git('add', '-A');
      try { conferirArquivos(); } catch (e) { git('reset', '-q'); throw e; }
      git('commit', '-q', '-m', frase);
    }
  }
  // alguém pode enviar enquanto os testes rodam: junta e testa de novo
  for (let vez = 0; vez < 4; vez++) {
    buscar();
    if (gitOk('merge-base', '--is-ancestor', 'HEAD', 'origin/main')) {
      git('merge', '--ff-only', '-q', 'origin/main');
      console.log('NADA: não há mudança para enviar.');
      return;
    }
    juntar();
    instalarPacotes();
    console.log('Testando...');
    const r = npm('run', 'checar');
    if (!r.ok) {
      process.exitCode = 1;
      console.log(`TESTE_FALHOU: nada foi enviado.\n${r.tudo.split('\n').filter((l) => !/^\s*✔/.test(l)).join('\n').slice(-5000)}`);
      return;
    }
    const envio = tenta('git', ['push', '-q', 'origin', 'HEAD:refs/heads/main']);
    if (envio.ok) return esperar(TESTE, git('rev-parse', 'HEAD'));
    if (!/rejected|fetch first|non-fast-forward|failed to update ref|cannot lock ref/.test(envio.tudo)) parar(`ERRO ao enviar: ${envio.tudo.slice(-1000)}`);
    console.log('Alguém enviou algo agora mesmo; juntando de novo...');
  }
  parar('ERRO: muita gente enviando ao mesmo tempo. Tente de novo em um minuto.');
}

/** espera a página mostrar esta mudança (ou uma mais nova, que já a contém) */
async function esperar(site, sha, versao) {
  if (process.env.BICHOMATO_SEM_ESPERA) { console.log(`ENVIADO ${sha.slice(0, 7)}`); return; }
  console.log('Enviado. Esperando aparecer na página...');
  const limite = Date.now() + 180_000;
  while (Date.now() < limite) {
    try {
      const s = await (await fetch(`${site}/saude`, { signal: AbortSignal.timeout(8000), cache: 'no-store' })).json();
      const noAr = versao ? s.versao === versao : contem(String(s.versao).replace('teste-', ''), sha);
      if (noAr) { console.log(`NO_AR: ${site} (${s.versao})`); return; }
      if (s.publicacao?.etapa === 'falhou' && sha.startsWith(s.publicacao.sha)) {
        process.exitCode = 1;
        console.log(`NAO_PUBLICOU: ${s.publicacao.detalhe}`);
        return;
      }
    } catch { /* o site pisca durante a troca */ }
    await dormir(4000);
  }
  console.log('DEMORA: foi enviado, mas o servidor ainda não terminou.');
}
function contem(curto, sha) {
  if (!/^[0-9a-f]{7,40}$/.test(curto)) return false;
  if (sha.startsWith(curto)) return true;
  if (!gitOk('cat-file', '-e', `${curto}^{commit}`)) tenta('git', ['fetch', '-q', 'origin', 'main']);
  return gitOk('merge-base', '--is-ancestor', sha, curto);
}

function pedirAjuda(motivo) {
  if (juntando()) git('merge', '--abort');
  else if (mudancas().length) { git('add', '-A'); conferirArquivos(); git('commit', '-q', '-m', `Guardado para pedir ajuda: ${motivo || 'sem detalhe'}`); }
  buscar();
  const nome = apelido(git('config', 'user.name')) || 'dev';
  const ramo = `ajuda/${nome}-${new Date().toISOString().slice(0, 16).replace(/[:T]/g, '-')}`;
  git('push', '-q', 'origin', `HEAD:refs/heads/${ramo}`);
  const pr = tenta('gh', ['pr', 'create', '-R', REPO, '--draft', '--base', 'main', '--head', ramo, '--assignee', DONO, '--title', `Ajuda: ${motivo || nome}`, '--body', motivo || 'Conflito que precisa do Natan.']);
  console.log(`GUARDADO em ${ramo}. ${pr.ok ? `O Natan foi avisado: ${pr.saida}` : 'Não consegui avisar o Natan pelo GitHub: peça para a pessoa falar com ele.'}`);
}

function desfazer(args) {
  if (juntando()) avisarConflito();
  conferirLugar();
  const email = git('config', 'user.email');
  if (args[0] === '--nao-salvo') {
    if (!mudancas().length) { console.log('NADA: não há mudança pendente.'); return; }
    git('stash', 'push', '-u', '-q', '-m', `Desfeito em ${new Date().toLocaleString('pt-BR')}`);
    console.log('FEITO: as mudanças não enviadas saíram do jogo e ficaram guardadas.');
    return;
  }
  if (args[0]) {
    if (!/^[0-9a-f]{7,40}$/.test(args[0])) parar('ERRO: esse código não é de uma mudança.');
    if (mudancas().length) parar('PRIMEIRO_SALVAR: há mudanças não enviadas. Salve ou desfaça essas antes.');
    if (git('log', '-1', '--format=%ae', args[0]) !== email) parar('ERRO: essa mudança é de outra pessoa.');
    buscar();
    juntar();
    const r = tenta('git', ['revert', '--no-edit', args[0]]);
    if (!r.ok) {
      tenta('git', ['revert', '--abort']);
      parar(`CONFLITO: alguém mexeu depois no mesmo lugar. Nada foi alterado. Veja o que era com: git show ${args[0]}`);
    }
    console.log('FEITO neste computador. Falta enviar com salvar.');
    return;
  }
  const pendentes = mudancas();
  console.log(pendentes.length ? `Ainda não enviado:\n${pendentes.join('\n')}` : 'Nada pendente de envio.');
  console.log(`\nJá salvo por esta pessoa:\n${git('log', '--no-merges', '-8', '--fixed-strings', `--author=<${email}>`, '--format=%h  %cr: %s') || '(nada ainda)'}`);
}

// ---------- salvar automático (escolha de cada pessoa, neste computador) ----------

const modoAutomatico = () => tenta('git', ['config', '--local', 'bichomato.automatico']).saida;

function automatico(args) {
  if (args[0] === 'ligar' || args[0] === 'desligar') git('config', '--local', 'bichomato.automatico', args[0] === 'ligar' ? 'ligado' : 'desligado');
  else if (args[0]) parar('ERRO: use ligar ou desligar.');
  console.log(`Salvar automático: ${modoAutomatico() || 'ainda não escolhido (vale desligado)'}`);
}

/** roda quando o Claude termina de responder; só fala se a pessoa ligou e há algo por enviar */
function aoTerminar() {
  let entrada = {};
  try { entrada = JSON.parse(readFileSync(0, 'utf8')); } catch { /* sem entrada: segue com o padrão */ }
  // já pediu uma vez nesta resposta: não insiste, para não ficar em círculo
  if (entrada.stop_hook_active) return;
  pasta = pastaAcima(entrada.cwd ?? process.cwd());
  if (!pasta || modoAutomatico() !== 'ligado') return;
  if (!mudancas().length && gitOk('merge-base', '--is-ancestor', 'HEAD', 'origin/main')) return;
  console.log(JSON.stringify({
    decision: 'block',
    reason: 'A pessoa ligou o salvar automático do jogo e há mudanças por enviar. Se o pedido dela está pronto e funcionando, use agora a skill jogo:salvar, sem perguntar. Se ainda está pela metade, ou você espera uma resposta dela, não salve: apenas encerre.',
  }));
}

async function versao(args) {
  // evita engano, não é tranca: a conta do GitHub pode ser compartilhada
  if (git('config', 'user.email') !== EMAIL_NATAN) parar('ERRO: só o Natan lança versão.');
  conferirLugar();
  buscar();
  const ultima = linhas(git('tag', '--list', 'v*', '--sort=-v:refname')).find((t) => /^v\d+\.\d+\.\d+$/.test(t));
  if (!args[0]) {
    console.log(`Última versão: ${ultima ?? 'nenhuma'}\n\nDesde então:\n${git('log', '--no-merges', '--format=%an: %s', ultima ? `${ultima}..origin/main` : 'origin/main') || '(nada)'}`);
    return;
  }
  const nova = args[0];
  const numero = (t) => t.slice(1).split('.').reduce((s, n) => s * 10_000 + Number(n), 0);
  if (!/^v\d+\.\d+\.\d+$/.test(nova)) parar('ERRO: a versão precisa ser como v0.2.0.');
  if (ultima && numero(nova) <= numero(ultima)) parar(`ERRO: a ${nova} não é maior que a ${ultima}.`);
  if (mudancas().length || git('rev-parse', 'HEAD') !== git('rev-parse', 'origin/main')) parar('PRIMEIRO_SALVAR: salve antes de lançar.');
  const sha = git('rev-parse', 'HEAD');
  const s = await fetch(`${TESTE}/saude`, { signal: AbortSignal.timeout(8000) }).then((r) => r.json()).catch(() => null);
  if (s?.versao !== `teste-${sha.slice(0, 7)}`) parar(`ERRO: a página de teste ainda não está com esta mudança (está em ${s?.versao ?? 'nenhuma'}).`);
  git('tag', '-a', nova, '-m', nova);
  git('push', '-q', 'origin', nova);
  await esperar(JOGAR, sha, nova);
}

const COMANDOS = { instalar, comecar, abrir, sincronizar: () => console.log(sincronizar() || 'EM_DIA'), salvar, desfazer, versao, automatico, nome: (args) => identificar(args.join(' ').trim()) };
const [comando, ...resto] = process.argv.slice(2);
try {
  if (comando === 'guia') guia(resto[0]);
  else if (comando === 'atualizar') atualizarSkills();
  else if (comando === 'ao-terminar') aoTerminar();
  else if (Object.hasOwn(COMANDOS, comando ?? '')) {
    if (comando !== 'instalar') pasta = acharPasta();
    await COMANDOS[comando](resto);
  } else parar(`ERRO: comandos: guia, atualizar, ${Object.keys(COMANDOS).join(', ')}`);
} catch (e) {
  if (!(e instanceof Aviso)) throw e;
  console.log(e.message);
  process.exitCode = 1;
}
