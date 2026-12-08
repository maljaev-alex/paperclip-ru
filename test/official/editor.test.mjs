import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright';
import { officialApi, seedOfficial } from '../helpers/official-seed.mjs';
import { verifyInstall } from '../../tools/lib/apply.mjs';
import { officialBrowserOptions, useOriginalOfficialAssets } from '../helpers/official-auth.mjs';

test('official editor preserves stored bytes and native save/dirty behavior', async (t) => {
  const baseUrl = process.env.PAPERCLIP_TEST_BASE_URL;
  const serverDir = process.env.PAPERCLIP_SERVER_DIR;
  assert.ok(baseUrl && serverDir, 'Official gate requires an explicit running disposable server and its package directory');
  assert.equal(verifyInstall({ serverDir }).ok, true);
  const api = officialApi(baseUrl);
  const seed = process.env.PAPERCLIP_TEST_SEED ? JSON.parse(fs.readFileSync(process.env.PAPERCLIP_TEST_SEED, 'utf8')) : await seedOfficial(baseUrl);
  const prefix = seed.company.issuePrefix;
  const route = `/${prefix}/agents/${seed.agent.id}/instructions`;
  const fileRoute = `/agents/${seed.agent.id}/instructions-bundle/file?path=AGENTS.md`;
  const before = await api(fileRoute);
  const paperclipVersion = JSON.parse(fs.readFileSync(path.join(serverDir, 'package.json'), 'utf8')).version;
  const browser = await chromium.launch({ headless: true, channel: 'chromium' });
  t.after(() => browser.close());
  const results = [];
  for (const translated of [false, true]) {
    const context = await browser.newContext(officialBrowserOptions());
    if (!translated) await useOriginalOfficialAssets(context, serverDir);
    const page = await context.newPage();
    const dashboardLink = page.getByRole('link', { name: translated ? 'Обзор' : 'Dashboard', exact: true })
      .and(page.locator(`a[href="/${prefix}/dashboard"], a[href="/${prefix}/responsibilities"]`));
    const errors = [], httpErrors = [], dialogs = [], saves = [];
    page.on('pageerror', e => errors.push(String(e)));
    page.on('console', e => {
      if (e.type() === 'error' && !e.text().startsWith('Failed to load resource:')) errors.push(e.text());
    });
    page.on('response', response => {
      if (response.status() >= 400) httpErrors.push(`${response.status()} ${new URL(response.url()).pathname}`);
    });
    page.on('dialog', async d => { dialogs.push(d.message()); await d.dismiss(); });
    await page.route('**/instructions-bundle/file**', async (request) => {
      if (request.request().method() !== 'PUT') return request.continue();
      const payload = request.request().postDataJSON();
      saves.push(payload.content);
      return request.fulfill({ json: { ...before, content: payload.content, size: Buffer.byteLength(payload.content) } });
    });
    await page.goto(`${baseUrl}${route}`, { waitUntil: 'networkidle' });
    const source = page.getByTestId('instructions-raw-source');
    const lexicalEditor = page.locator('[data-lexical-editor="true"]');
    const legacyEdit = page.getByRole('button', { name: /^(Edit|Изменить)$/i });
    await source.or(lexicalEditor).or(legacyEdit).first().waitFor();
    const rawEditor = await source.isVisible();
    const editor = rawEditor ? page.locator('textarea[spellcheck="false"]') : lexicalEditor;
    const openEditor = async () => {
      if (rawEditor) {
        // The current instructions view exposes the exact Markdown source and
        // toolbar edit action; the file name remains part of its accessible label.
        await source.waitFor();
        assert.deepEqual(Buffer.from(await source.textContent()), Buffer.from(before.content), 'Read mode preserves the exact instruction source');
        await page.locator('button[aria-pressed="false"][aria-label$=" AGENTS.md"]').click();
      } else if (!await editor.count()) {
        await legacyEdit.click();
      }
      await editor.waitFor();
    };
    const addSpace = async () => {
      await (rawEditor ? editor : editor.locator('li').first()).click();
      if (rawEditor) await page.keyboard.press('Control+Home');
      await page.keyboard.press('End');
      await page.keyboard.insertText(' ');
    };
    await openEditor();
    const opened = rawEditor ? await editor.inputValue() : await editor.locator('h1,p,li,.cm-line').allTextContents();
    // HTML textareas expose LF even when the untouched file and read view use CRLF.
    if (rawEditor) assert.equal(opened, before.content.replace(/\r\n?/g, '\n'), 'Editor input applies only native textarea newline normalization');
    assert.deepEqual(Buffer.from((await api(fileRoute)).content), Buffer.from(before.content), 'Opening must not write or normalize stored instructions');
    if (translated) {
      assert.equal(await page.getByRole('button', { name: /^Сохранить(?: изменения)?$/ }).filter({ visible: true }).evaluateAll(buttons => buttons.filter(b => !b.disabled).length), 0, 'Opening must not create a false dirty state');
      await dashboardLink.click();
      assert.equal(dialogs.length, 0, 'Opening and leaving must not prompt');
      await page.goto(`${baseUrl}${route}`, { waitUntil: 'networkidle' });
      await openEditor();
    }
    await addSpace();
    const save = page.getByRole('button', { name: translated ? /^Сохранить(?: изменения)?$/ : /^Save(?: changes)?$/ });
    await save.waitFor();
    await Promise.all([page.waitForResponse(r => r.url().includes('/instructions-bundle/file') && r.request().method() === 'PUT'), save.click()]);
    assert.equal(saves.length, 1);
    if (rawEditor) assert.deepEqual(Buffer.from(saves[0]), Buffer.from(opened.replace('\n', ' \n')), 'Saving emits only the edit on the native textarea value');

    // Upstream 2026.817.0 navigates away without a dirty guard; later stable
    // builds retain the route after the dismissed native confirm. Compatibility
    // means preserving the exact behavior of the same unpatched build, not
    // imposing a newer build's behavior on an older one.
    await addSpace();
    await save.waitFor();
    await dashboardLink.click();
    const dirtyNavigation = { dialogs: dialogs.length, pathname: new URL(page.url()).pathname };
    if (/^2026\.(824|831)\./.test(paperclipVersion)) {
      assert.deepEqual(dirtyNavigation, { dialogs: 1, pathname: route }, 'Current upstream builds must retain their native dirty guard');
    }
    results.push({ opened, savedBytes: [...Buffer.from(saves[0])], dirtyNavigation, errors, httpErrors: [...new Set(httpErrors)].sort() });
    await context.close();
  }
  assert.deepEqual(results[1], results[0], 'Translated editor DOM and exact emitted save bytes must match the unpatched application');
  if (paperclipVersion !== '2026.817.0') assert.deepEqual(results[0].errors, [], results[0].errors.join('\n'));
  assert.deepEqual(Buffer.from((await api(fileRoute)).content), Buffer.from(before.content), 'Network interception must leave stored bytes unchanged');
});
