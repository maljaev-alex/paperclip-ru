import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { createTestRoot, makeTempServer, treeHashes } from '../helpers/copy-fixture.mjs';
import { makeReleaseVariant, NEXT_TOOL_VERSION } from '../helpers/release-variant.mjs';
import { buildRelease } from '../../tools/lib/release-builder.mjs';
import { extractReleaseArchive } from '../../tools/lib/archive-read.mjs';
import { installRuntimeDeps } from '../../tools/lib/lifecycle.mjs';
import { TOOL_VERSION } from '../../tools/lib/constants.mjs';

const shells = process.platform === 'win32'
  ? [{ name: 'PowerShell 5.1', exe: 'powershell', ext: 'ps1' }, { name: 'PowerShell 7', exe: process.env.PAPERCLIP_TEST_PWSH || 'pwsh', ext: 'ps1' }, { name: 'Git Bash', exe: 'C:/Program Files/Git/bin/bash.exe', ext: 'sh' }]
  : [{ name: 'POSIX Bash', exe: 'bash', ext: 'sh' }];

for (const shell of shells) test(`${shell.name}: verified archive bootstrap install/update/uninstall`, async (t) => {
  const root = createTestRoot('bootstrap-lifecycle', t);
  const dist = process.env.PAPERCLIP_RU_DIST_DIR || buildRelease({ testBuild: true, outDir: path.join(root, 'dist') }).dist;
  const updateDist = makeReleaseVariant(dist, path.join(root, 'update-dist'));
  const bootstrap = path.join(root, 'bootstrap');
  const asset = `paperclip-ru-${TOOL_VERSION}.${shell.ext === 'ps1' ? 'zip' : 'tar.gz'}`;
  extractReleaseArchive(path.join(dist, asset), bootstrap);
  const tool = path.join(bootstrap, 'paperclip-ru');
  installRuntimeDeps(tool);
  const server = makeTempServer({ label: 'bootstrap-server', t });
  fs.writeFileSync(path.join(server, 'test-user-data.txt'), 'Preserve test company data\n');
  const original = treeHashes(server);
  const dest = path.join(root, 'installed');
  const run = (action, { dry = false, panelFlag } = {}) => new Promise((resolve, reject) => {
    const values = { 'install-dir': dest, 'server-dir': server };
    if (action === 'install') Object.assign(values, { 'source-dir': dist, version: TOOL_VERSION });
    if (action === 'update') Object.assign(values, { 'source-dir': updateDist, version: NEXT_TOOL_VERSION });
    const option = value => shell.ext === 'ps1' ? '-' + value.split('-').map(p => p[0].toUpperCase() + p.slice(1)).join('') : '--' + value;
    const args = [option('json'), option('non-interactive'), ...(dry ? [option('dry-run')] : []),
      ...(panelFlag ? [option(panelFlag)] : []), ...Object.entries(values).flatMap(([k, v]) => [option(k), v])];
    const file = path.join(tool, 'scripts', `${action}.${shell.ext}`);
    const child = spawn(shell.exe, [...(shell.ext === 'ps1' ? ['-NoProfile', '-File'] : []), file, ...args], { windowsHide: true });
    let stdout = '', stderr = '';
    child.stdout.on('data', b => { stdout += b; });
    child.stderr.on('data', b => { stderr += b; });
    const timeout = setTimeout(() => { child.kill(); reject(new Error(`${shell.name} ${action} timed out`)); }, 300000);
    child.on('error', reject);
    child.on('close', code => {
      clearTimeout(timeout);
      try {
        assert.equal(code, 0, stderr + stdout);
        const json = JSON.parse(stdout);
        assert.equal(json.ok, true); assert.equal(json.error, null); assert.equal(json.action, action);
        resolve(json);
      } catch (error) { reject(error); }
    });
  });
  const manifestPath = path.join(server, 'ui-dist', '.paperclip-ru', 'manifest.json');
  const features = () => JSON.parse(fs.readFileSync(manifestPath, 'utf8')).features;
  const enabled = ['translation', 'panel-resize'];
  const disabled = ['translation'];
  for (const panelResize of [true, false]) {
    const panelFlag = panelResize ? undefined : 'without-panel-resize';
    const expected = panelResize ? enabled : disabled;
    assert.equal((await run('install', { dry: true, panelFlag })).changed, false);
    assert.equal(fs.existsSync(dest), false);
    assert.deepEqual(treeHashes(server), original, 'dry-run must be read-only');
    assert.equal((await run('install', { panelFlag })).stateAfter, 'applied/current');
    assert.deepEqual(features(), expected, 'Fresh wrapper install honors the default or explicit opt-out');

    const updated = await run('update');
    assert.equal(updated.stateAfter, 'applied/current');
    assert.equal(updated.toolVersion, NEXT_TOOL_VERSION);
    assert.deepEqual(features(), expected, 'Flagless wrapper update keeps the installed preference');
    const override = panelResize ? 'without-panel-resize' : 'with-panel-resize';
    assert.equal((await run('update', { panelFlag: override })).stateAfter, 'applied/current');
    assert.deepEqual(features(), panelResize ? disabled : enabled, 'An explicit update flag takes precedence');

    await run('uninstall');
    assert.equal(fs.existsSync(dest), false);
    assert.deepEqual(treeHashes(server), original, 'uninstall must restore the bundle and preserve other data');
  }
});
