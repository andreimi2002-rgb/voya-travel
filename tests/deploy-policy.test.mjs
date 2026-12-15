/**
 * Verifică politica PREVIEW ONLY fără a contacta Netlify și fără niciun deploy:
 * analizează netlify.toml și execută local comanda `ignore` pentru fiecare context.
 * Convenția Netlify: exit 0 = build anulat, exit 1 = build permis.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { spawnSync } from 'node:child_process';

const toml = readFileSync(new URL('../netlify.toml', import.meta.url), 'utf8');
const pkg = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'));

function section(name) {
  const start = toml.indexOf(`[${name}]`);
  if (start === -1) return '';
  const rest = toml.slice(start + name.length + 2);
  const next = rest.search(/^\[/m);
  return next === -1 ? rest : rest.slice(0, next);
}

function ignoreCommand() {
  const match = /^\s*ignore\s*=\s*"((?:[^"\\]|\\.)*)"/m.exec(section('build'));
  assert.ok(match, 'netlify.toml trebuie să conțină [build].ignore');
  return JSON.parse(`"${match[1]}"`);
}

function findShell() {
  const candidates = ['sh', 'C:/Program Files/Git/bin/sh.exe', 'C:/Program Files/Git/usr/bin/sh.exe'];
  return candidates.find(c => !spawnSync(c, ['-c', 'exit 0']).error) ?? null;
}

test('ignore permite build-uri automate numai în contextul deploy-preview', t => {
  const shell = findShell();
  if (!shell) return t.skip('nu există un shell POSIX pe această mașină');
  const cmd = ignoreCommand();
  const run = context => spawnSync(shell, ['-c', cmd], { env: { ...process.env, CONTEXT: context } }).status;
  assert.equal(run('deploy-preview'), 1, 'deploy-preview trebuie construit');
  for (const context of ['production', 'branch-deploy', 'dev', '']) assert.equal(run(context), 0, `contextul „${context}” trebuie ignorat`);
});

test('producția și branch deploy au o a doua barieră care eșuează intenționat', () => {
  for (const ctx of ['context.production', 'context.branch-deploy']) {
    const body = section(ctx);
    assert.match(body, /command\s*=\s*".*exit 1.*"/, `${ctx} trebuie să aibă o comandă care eșuează`);
  }
  assert.match(section('context.deploy-preview'), /command\s*=\s*"npm run build"/);
});

test('preview-urile nu sunt indexabile', () => {
  assert.match(toml, /X-Robots-Tag\s*=\s*"noindex/);
  assert.match(readFileSync(new URL('../src/layouts/BaseLayout.astro', import.meta.url), 'utf8'), /<meta name="robots" content="noindex, nofollow"/);
  const robots = new URL('../public/robots.txt', import.meta.url);
  assert.ok(existsSync(robots));
  assert.match(readFileSync(robots, 'utf8'), /Disallow: \//);
});

test('scripturile npm nu conțin comenzi de publicare', () => {
  const scripts = JSON.stringify(pkg.scripts);
  assert.doesNotMatch(scripts, /netlify\s+deploy|--prod/);
  assert.doesNotMatch(toml, /--prod/);
});

test('versiunea este consecventă', async () => {
  const version = readFileSync(new URL('../VERSION', import.meta.url), 'utf8').trim();
  const { site } = await import('../src/config/site.ts');
  assert.equal(pkg.version, version);
  assert.equal(site.version, version);
});
