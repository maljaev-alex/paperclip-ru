import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { makeTempServer, runTool, treeHashes, treeInventory, assertInventoryUnchanged } from '../helpers/copy-fixture.mjs';

test('fresh apply defaults to panel resize and apply/reapply preserve either recorded choice', async (t) => {
  const server = makeTempServer({ label: 'panel-preference', t });
  const ui = path.join(server, 'ui-dist');
  const original = treeInventory(ui);
  const originalBytes = treeHashes(ui);
  const manifestPath = path.join(ui, '.paperclip-ru', 'manifest.json');
  const manifest = () => JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
  const overlayPath = path.join(ui, 'assets', 'paperclip-ru-overlay.js');
  const command = async (args) => {
    const result = await runTool([...args, '--json', '--server-dir', server]);
    assert.equal(result.code, 0, result.stderr + result.stdout);
    const output = JSON.parse(result.stdout);
    assert.equal(output.ok, true);
    return output;
  };
  const cleanDry = await command(['apply', '--dry-run']);
  assert.equal(cleanDry.changed, false);
  assert.equal(cleanDry.details.panelResize, true);
  assertInventoryUnchanged(original, ui);
  assert.equal((await command(['apply'])).details.panelResize, true);

  for (const panelResize of [true, false]) {
    const features = panelResize ? ['translation', 'panel-resize'] : ['translation'];
    if (!panelResize) {
      const disabled = await command(['reapply', '--without-panel-resize']);
      assert.equal(disabled.details.panelResize, false);
    }
    assert.deepEqual(manifest().features, features);
    assert.equal(fs.readFileSync(overlayPath, 'utf8').includes('__paperclipRuPanels'), panelResize);

    for (const action of ['apply', 'reapply']) {
      const before = treeInventory(ui);
      const dry = await command([action, '--dry-run']);
      assert.equal(dry.changed, false);
      assert.equal(dry.details.panelResize, panelResize);
      assertInventoryUnchanged(before, ui);
      const applied = await command([action]);
      assert.equal(applied.changed, false);
      assert.equal(applied.details.panelResize, panelResize);
      assertInventoryUnchanged(before, ui);
    }

    // Set the previous version on a valid manifest, keeping its feature list
    // and the hashes from applying the matching overlay.
    const stale = { ...manifest(), toolVersion: '1.0.6' };
    fs.writeFileSync(manifestPath, JSON.stringify(stale));
    assert.equal((await command(['status'])).stateAfter, 'applied/stale');
    const upgraded = await command(['reapply']);
    assert.equal(upgraded.stateAfter, 'applied/current');
    assert.equal(upgraded.details.panelResize, panelResize);
    assert.deepEqual(manifest().features, features);
  }

  // A proven v2 manifest predating feature lists represented translation only.
  const legacy = manifest();
  legacy.schema = 'paperclip-ru-manifest/v2';
  delete legacy.features;
  fs.writeFileSync(manifestPath, JSON.stringify(legacy));
  const migrated = await command(['reapply']);
  assert.equal(migrated.stateAfter, 'applied/current');
  assert.equal(migrated.details.panelResize, false);
  assert.equal(manifest().schema, 'paperclip-ru-manifest/v3');
  assert.deepEqual(manifest().features, ['translation']);

  const beforeConflict = treeInventory(ui);
  const conflict = await runTool(['apply', '--with-panel-resize', '--without-panel-resize', '--json', '--server-dir', server]);
  assert.equal(conflict.code, 2, 'Conflicting choices must fail before writing');
  assertInventoryUnchanged(beforeConflict, ui);
  assert.equal((await command(['apply', '--with-panel-resize'])).details.panelResize, true);
  assert.equal((await command(['revert'])).verification.byteIdentical, true);
  assert.deepEqual(treeHashes(ui), originalBytes);
});
