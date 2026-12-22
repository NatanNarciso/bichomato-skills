// Duas pessoas, um repositório de mentira, e o comando de verdade.

import assert from 'node:assert/strict';
import { execFileSync, spawn, spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, test } from 'node:test';
import { fileURLToPath } from 'node:url';

const SCRIPT = fileURLToPath(new URL('../plugins/jogo/scripts/jogo.mjs', import.meta.url));
const bases = [];
after(() => { for (const b of bases) rmSync(b, { recursive: true, force: true, maxRetries: 5 }); });

function cenario() {
  const base = mkdtempSync(join(tmpdir(), 'skills-'));
  bases.push(base);
  const casa = join(base, 'casa');
  mkdirSync(casa);
  const env = { ...process.env, HOME: casa, USERPROFILE: casa, CLAUDE_CONFIG_DIR: join(casa, '.claude'), GIT_CONFIG_NOSYSTEM: '1', BICHOMATO_SEM_ATUALIZAR: '1', BICHOMATO_SEM_ESPERA: '1' };
  const git = (dir, ...a) => execFileSync('git', ['-C', dir, ...a], { env, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim();
  const orig = join(base, 'orig.git');
  mkdirSync(orig);
  git(orig, 'init', '-q', '--bare', '-b', 'main');
  const pessoa = (nome) => {
    const dir = join(base, nome);
    execFileSync('git', ['clone', '-q', orig, dir], { env, stdio: 'ignore' });
    git(dir, 'config', 'user.name', nome);
    git(dir, 'config', 'user.email', `${nome}@teste`);
    const caminho = (a) => join(dir, a);
    return {
      dir, env,
      git: (...a) => git(dir, ...a),
      escreve: (a, t) => writeFileSync(caminho(a), t),
      le: (a) => readFileSync(caminho(a), 'utf8').replaceAll('\r\n', '\n'),
      tem: (a) => existsSync(caminho(a)),
      jogo: (...a) => { const r = spawnSync(process.execPath, [SCRIPT, ...a], { cwd: dir, env, encoding: 'utf8', input: '{}' }); return { saida: r.stdout + r.stderr, codigo: r.status }; },
    };
  };
  const natan = pessoa('natan');
  natan.git('checkout', '-q', '-B', 'main');
  natan.escreve('.gitignore', 'node_modules/\n');
  natan.escreve('package.json', JSON.stringify({ name: 'bichomato', version: '1.0.0', scripts: { checar: 'node checar.cjs' } }));
  natan.escreve('package-lock.json', JSON.stringify({ name: 'bichomato', version: '1.0.0', lockfileVersion: 3, requires: true, packages: { '': { name: 'bichomato', version: '1.0.0' } } }));
  natan.escreve('checar.cjs', "if (require('fs').existsSync('quebrado')) { console.log('deu ruim'); process.exit(1); }");
  natan.escreve('arvore.txt', 'cor verde\n');
  natan.git('add', '-A');
  natan.git('commit', '-qm', 'começo');
  natan.git('push', '-q', '-u', 'origin', 'main');
  return { natan, ela: pessoa('ela'), orig: (...a) => git(orig, ...a) };
}

test('os dois criam coisas ao mesmo tempo e nada se perde', () => {
  const { natan, ela } = cenario();
  natan.escreve('pedra.txt', 'pedra\n');
  ela.escreve('flor.txt', 'flor\n');
  assert.match(natan.jogo('salvar', 'cria pedra').saida, /ENVIADO/);
  assert.match(ela.jogo('salvar', 'cria flor').saida, /ENVIADO/);
  const r = natan.jogo('comecar');
  assert.match(r.saida, /ela, .*cria flor/);
  for (const p of [natan, ela]) assert.ok(p.tem('pedra.txt') && p.tem('flor.txt'));
  assert.match(natan.jogo('salvar', 'nada').saida, /NADA/);
});

test('mesma linha: avisa, não envia com marcas, e continua depois de resolvido', () => {
  const { natan, ela, orig } = cenario();
  natan.escreve('arvore.txt', 'cor azul\n');
  natan.jogo('salvar', 'árvore azul');
  ela.escreve('arvore.txt', 'cor rosa\n');
  const r = ela.jogo('salvar', 'árvore rosa');
  assert.match(r.saida, /CONFLITO[\s\S]*arvore\.txt[\s\S]*natan: árvore azul/);
  assert.match(ela.jogo('salvar', '--continuar').saida, /ainda há marcas/);
  assert.match(orig('show', 'main:arvore.txt'), /azul/);
  ela.escreve('arvore.txt', 'cor azul e rosa\n');
  assert.match(ela.jogo('salvar', '--continuar').saida, /ENVIADO/);
  assert.equal(orig('show', 'main:arvore.txt'), 'cor azul e rosa');
});

test('na dúvida, guarda à parte sem mexer no jogo', () => {
  const { natan, ela, orig } = cenario();
  natan.escreve('arvore.txt', 'cor azul\n');
  natan.jogo('salvar', 'azul');
  ela.escreve('arvore.txt', 'cor rosa\n');
  ela.jogo('salvar', 'rosa');
  assert.match(ela.jogo('salvar', '--ajuda', 'não sei qual cor').saida, /GUARDADO em ajuda\/ela-/);
  const ramo = orig('branch', '--list', 'ajuda/*', '--format=%(refname:short)');
  assert.equal(orig('show', `${ramo}:arvore.txt`), 'cor rosa');
  assert.equal(orig('show', 'main:arvore.txt'), 'cor azul');
});

test('teste quebrado, senha e arquivo enorme não saem do computador', () => {
  const { ela, orig } = cenario();
  const antes = orig('rev-parse', 'main');
  ela.escreve('.env', 'SENHA=1');
  assert.match(ela.jogo('salvar', 'x').saida, /senha/);
  rmSync(join(ela.dir, '.env'));
  ela.escreve('som.wav', Buffer.alloc(11 * 2 ** 20));
  assert.match(ela.jogo('salvar', 'x').saida, /passa de 10 MB/);
  rmSync(join(ela.dir, 'som.wav'));
  ela.escreve('quebrado', 'sim');
  const r = ela.jogo('salvar', 'quebra');
  assert.match(r.saida, /TESTE_FALHOU[\s\S]*deu ruim/);
  assert.equal(r.codigo, 1);
  assert.equal(orig('rev-parse', 'main'), antes);
  rmSync(join(ela.dir, 'quebrado'));
  assert.match(ela.jogo('salvar', 'conserta').saida, /ENVIADO/);
});

test('começar com coisa não enviada: mantém, e avisa se bater no mesmo arquivo', () => {
  const { natan, ela } = cenario();
  natan.escreve('pedra.txt', 'pedra\n');
  natan.jogo('salvar', 'pedra');
  ela.escreve('flor.txt', 'minha\n');
  assert.match(ela.jogo('comecar').saida, /PRONTO[\s\S]*não foram enviadas[\s\S]*flor\.txt/);
  assert.ok(ela.tem('pedra.txt') && ela.tem('flor.txt'));
  natan.escreve('arvore.txt', 'cor azul\n');
  natan.jogo('salvar', 'azul');
  ela.escreve('arvore.txt', 'cor rosa\n');
  assert.match(ela.jogo('comecar').saida, /PRIMEIRO_SALVAR/);
  assert.equal(ela.le('arvore.txt'), 'cor rosa\n');
});

test('desfaz só o que é da própria pessoa', () => {
  const { natan, ela } = cenario();
  ela.escreve('flor.txt', 'flor\n');
  ela.jogo('salvar', 'cria flor');
  natan.escreve('pedra.txt', 'pedra\n');
  natan.jogo('salvar', 'cria pedra');
  const codigo = ela.git('log', '-1', '--format=%h');
  assert.match(natan.jogo('desfazer', codigo).saida, /de outra pessoa/);
  assert.match(ela.jogo('desfazer').saida, /cria flor/);
  assert.match(ela.jogo('desfazer', codigo).saida, /FEITO/);
  assert.match(ela.jogo('salvar', 'desfaz flor').saida, /ENVIADO/);
  assert.ok(!ela.tem('flor.txt') && ela.tem('pedra.txt'));
  ela.escreve('teste.txt', 'rascunho');
  assert.match(ela.jogo('desfazer', '--nao-salvo').saida, /ficaram guardadas/);
  assert.ok(!ela.tem('teste.txt') && ela.git('stash', 'list'));
});

test('todo guia sai completo, com comando e endereços', () => {
  const { ela } = cenario();
  for (const g of ['comecar', 'salvar', 'desfazer', 'versao', 'automatico']) {
    const { saida, codigo } = ela.jogo('guia', g);
    assert.equal(codigo, 0);
    assert.match(saida, /node ".*jogo\.mjs"/);
    assert.doesNotMatch(saida, /\{\{/);
  }
  assert.match(ela.jogo('guia', 'salvar').saida, /https:\/\/teste\.n7core\.com\.br/);
  assert.match(ela.jogo('guia', '../x').saida, /não existe/);
});

test('mesma conta do GitHub: cada um continua sendo um, e só o Natan lança versão', () => {
  const { natan, ela } = cenario();
  assert.match(natan.jogo('nome', 'Natan').saida, /"Natan"/);
  assert.match(ela.jogo('nome', 'Zoé').saida, /"Zoé"/);
  ela.escreve('flor.txt', 'flor\n');
  ela.jogo('salvar', 'cria flor');
  assert.match(natan.jogo('comecar').saida, /Zoé, .*cria flor/);
  assert.match(natan.jogo('desfazer', ela.git('log', '-1', '--format=%h')).saida, /de outra pessoa/);
  assert.match(ela.jogo('versao').saida, /só o Natan/);
  assert.match(natan.jogo('versao').saida, /Última versão: nenhuma/);
  assert.match(ela.jogo('nome', ' ').saida, /FALTA_NOME/);
  assert.match(ela.jogo('instalar').saida, /FALTA_NOME/);
});

test('salvar automático: só para quem ligou, só com algo por enviar', () => {
  const { natan, ela } = cenario();
  assert.match(ela.jogo('comecar').saida, /NAO_ESCOLHIDO/);
  ela.escreve('flor.txt', 'flor\n');
  natan.escreve('pedra.txt', 'pedra\n');
  assert.equal(ela.jogo('ao-terminar').saida, '');
  ela.jogo('automatico', 'ligar');
  assert.equal(JSON.parse(ela.jogo('ao-terminar').saida).decision, 'block');
  assert.equal(natan.jogo('ao-terminar').saida, '');
  const repetido = spawnSync(process.execPath, [SCRIPT, 'ao-terminar'], { cwd: ela.dir, encoding: 'utf8', input: '{"stop_hook_active":true}' });
  assert.equal(repetido.stdout, '');
  // em outro projeto, fica quieto
  const fora = spawnSync(process.execPath, [SCRIPT, 'ao-terminar'], { cwd: tmpdir(), encoding: 'utf8', input: '{}' });
  assert.equal(fora.stdout + fora.stderr, '');
  assert.match(ela.jogo('salvar', 'flor').saida, /ENVIADO/);
  assert.equal(ela.jogo('ao-terminar').saida, '');
  ela.escreve('flor.txt', 'outra\n');
  assert.match(ela.jogo('automatico', 'desligar').saida, /desligado/);
  assert.equal(ela.jogo('ao-terminar').saida, '');
});

test('sincronizar: traz o dos outros sem tocar no que não foi enviado', () => {
  const { natan, ela } = cenario();
  ela.jogo('comecar');
  assert.match(ela.jogo('sincronizar').saida, /EM_DIA/);
  natan.escreve('pedra.txt', 'pedra\n');
  natan.jogo('salvar', 'cria pedra');
  ela.escreve('flor.txt', 'rascunho\n');
  assert.match(ela.jogo('sincronizar').saida, /CHEGOU:\nnatan, .*cria pedra/);
  assert.ok(ela.tem('pedra.txt'));
  assert.equal(ela.le('flor.txt'), 'rascunho\n');
  // o que chegou sozinho ainda é contado no próximo começar, uma vez só
  assert.match(ela.jogo('comecar').saida, /Chegou agora:\nnatan, .*cria pedra/);
  assert.match(ela.jogo('comecar').saida, /Nada novo/);

  // mesmo arquivo, ainda não enviado
  natan.escreve('arvore.txt', 'cor azul\n');
  natan.jogo('salvar', 'azul');
  ela.escreve('arvore.txt', 'cor rosa\n');
  assert.match(ela.jogo('sincronizar').saida, /ESPERANDO/);
  assert.equal(ela.le('arvore.txt'), 'cor rosa\n');

  // já guardado, mas ainda não enviado
  ela.git('commit', '-qam', 'rosa');
  const meu = ela.git('rev-parse', 'HEAD');
  assert.match(ela.jogo('sincronizar').saida, /ESPERANDO/);
  assert.equal(ela.git('rev-parse', 'HEAD'), meu);

  // no meio de um conflito
  assert.match(ela.jogo('salvar', 'flor').saida, /CONFLITO/);
  assert.match(ela.jogo('sincronizar').saida, /ESPERANDO/);
});

test('sincronizar: peças novas esperam o jogo ser reaberto', () => {
  const { natan, ela } = cenario();
  natan.escreve('package-lock.json', `${natan.le('package-lock.json')}\n`);
  natan.jogo('salvar', 'peça nova');
  const antes = ela.git('rev-parse', 'HEAD');
  assert.match(ela.jogo('sincronizar').saida, /REABRIR/);
  assert.equal(ela.git('rev-parse', 'HEAD'), antes);
});

test('abrir: o jogo aberto recebe a novidade e fecha junto', async () => {
  const { natan, ela } = cenario();
  natan.escreve('dev.cjs', "console.log('jogo aberto'); setInterval(() => {}, 1000);");
  natan.escreve('package.json', JSON.stringify({ ...JSON.parse(natan.le('package.json')), scripts: { checar: 'node checar.cjs', dev: 'node dev.cjs' } }));
  natan.jogo('salvar', 'dá para abrir');
  ela.jogo('comecar');
  const aberto = spawn(process.execPath, [SCRIPT, 'abrir'], { cwd: ela.dir, env: { ...ela.env, BICHOMATO_INTERVALO: '300' } });
  let saida = '';
  aberto.stdout.on('data', (d) => { saida += d; });
  const ate = async (padrao) => {
    for (let i = 0; i < 150 && !padrao.test(saida); i++) await new Promise((ok) => setTimeout(ok, 100));
    assert.match(saida, padrao);
  };
  const fim = new Promise((ok) => aberto.on('exit', ok));
  try {
    await ate(/jogo aberto/);
    natan.escreve('pedra.txt', 'pedra\n');
    natan.jogo('salvar', 'cria pedra');
    await ate(/\[sincronizar\] CHEGOU:\nnatan, .*cria pedra/);
    assert.ok(ela.tem('pedra.txt'));
    // salvar com a sincronização rodando ao mesmo tempo
    ela.escreve('flor.txt', 'flor\n');
    assert.match(ela.jogo('salvar', 'cria flor').saida, /ENVIADO/);
  } finally { aberto.kill(); }
  await fim;
});
