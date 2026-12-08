import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright';
import { officialApi, seedOfficial } from '../helpers/official-seed.mjs';
import { officialBrowserOptions, useOriginalOfficialAssets } from '../helpers/official-auth.mjs';
import { stableAtLeast } from '../helpers/official-routes.mjs';

test('official user names equal to dictionary keys stay unchanged in both locales', async () => {
  const baseUrl = process.env.PAPERCLIP_TEST_BASE_URL;
  const serverDir = process.env.PAPERCLIP_SERVER_DIR;
  assert.ok(baseUrl && serverDir, 'An explicit disposable official server is required');
  const version = JSON.parse(fs.readFileSync(path.join(serverDir, 'package.json'), 'utf8')).version;
  const api = officialApi(baseUrl);
  const seed = process.env.PAPERCLIP_TEST_SEED ? JSON.parse(fs.readFileSync(process.env.PAPERCLIP_TEST_SEED)) : await seedOfficial(baseUrl);
  const issue = seed.issues[0];
  const browser = await chromium.launch({ headless: true, channel: 'chromium' });
  try {
    await api(`/issues/${issue.id}`, 'PATCH', { title: 'Dashboard' });
    await api(`/agents/${seed.agent.id}`, 'PATCH', { name: 'Settings' });
    await api(`/companies/${seed.company.id}`, 'PATCH', { name: 'Dashboard' });
    await api(`/projects/${seed.project.id}`, 'PATCH', { name: 'Settings' });
    for (const translated of [false, true]) {
      const context = await browser.newContext(officialBrowserOptions());
      if (!translated) await useOriginalOfficialAssets(context, serverDir);
      const page = await context.newPage();
      const prefix = seed.company.issuePrefix;
      await page.goto(`${baseUrl}/${prefix}/issues`, { waitUntil: 'networkidle' });
      // React can commit the list after networkidle; wait for its title leaves,
      // then assert their exact values without waiting for a translated string.
      const issueTitles = stableAtLeast(version, '2026.1005.0')
        ? page.locator(`[data-slot="task-row"][data-issue-id="${issue.id}"] [data-slot="task-row-title-text"], [data-issue-row-id="${issue.id}"] .line-clamp-2.text-sm`)
        : page.locator('.line-clamp-2.text-sm');
      await issueTitles.first().waitFor({ state: 'visible', timeout: 15000 });
      const renderedTitles = await issueTitles.allTextContents();
      if (stableAtLeast(version, '2026.1005.0')) assert.equal(await issueTitles.first().innerText(), 'Dashboard', 'Specific issue list user title');
      else assert.ok(renderedTitles.includes('Dashboard'), `Issue list user title: ${JSON.stringify(renderedTitles)}`);
      const sidebarAgents = page.locator(`a[href*="/${prefix}/agents/"] .truncate`);
      if (await sidebarAgents.count()) assert.ok((await sidebarAgents.allTextContents()).includes('Settings'), 'Agent sidebar user name');
      const dashboard = page.getByRole('link', { name: translated ? 'Обзор' : 'Dashboard', exact: true })
        .and(page.locator(`a[href="/${prefix}/dashboard"], a[href="/${prefix}/responsibilities"]`));
      await dashboard.waitFor();
      const switcher = page.locator('button[aria-label*="Dashboard"]').first();
      const switcherLabel = await switcher.getAttribute('aria-label');
      assert.match(switcherLabel || '', translated ? /[А-Яа-яЁё].*Dashboard|Dashboard.*[А-Яа-яЁё]/ : /[A-Za-z].*Dashboard|Dashboard.*[A-Za-z]/, 'Company switcher chrome uses the expected language without changing the company name');
      assert.match(await switcher.innerText(), /Dashboard/, 'Company name');
      const companyTooltip = switcher.locator('[title]').filter({ hasText: 'Dashboard' });
      if (await companyTooltip.count()) assert.equal(await companyTooltip.first().getAttribute('title'), 'Dashboard', 'Company tooltip');
      await switcher.click();
      assert.ok((await page.locator('[role="menuitem"] > .truncate, [role="menuitem"] .truncate[class*="organization-popover-name-line-height"]').allTextContents()).includes('Dashboard'), 'Company switcher menu name');
      await page.keyboard.press('Escape');
      await page.getByRole('button', { name: translated ? /^Доска$/ : /^Board(?: view)?$/ }).click();
      const boardCards = page.locator('main [role="button"].cursor-grab');
      await boardCards.filter({ hasText: 'Dashboard' }).first().waitFor({ state: 'visible' });
      await boardCards.filter({ hasText: 'Settings' }).first().waitFor({ state: 'visible' });
      await page.waitForLoadState('networkidle');
      // The board query can replace its cards after the view switch. Wait for
      // the final render before inspecting the translated DOM, not just the
      // initial cards that may disappear while the query is refreshed.
      await page.waitForFunction(() => {
        const cards = [...document.querySelectorAll('main [role="button"].cursor-grab')];
        return cards.some(card => card.textContent.includes('Dashboard'))
          && cards.some(card => card.textContent.includes('Settings'));
      });
      const boardCardText = await boardCards.allTextContents();
      assert.ok(boardCardText.some(text => text.includes('Dashboard')), `Board card user title: ${JSON.stringify(boardCardText)}`);
      assert.ok(boardCardText.some(text => text.includes('Settings')), `Board card assignee name: ${JSON.stringify(boardCardText)}`);
      const assigneeTooltips = boardCards.locator('span.inline-flex[title]:has([data-slot="avatar"])');
      if (await assigneeTooltips.count()) assert.ok((await assigneeTooltips.evaluateAll(elements => elements.map(el => el.title))).every(title => title === 'Settings'), 'Board assignee tooltips preserve user names');
      await page.goto(`${baseUrl}/${prefix}/agents/all`, { waitUntil: 'networkidle' });
      assert.ok((await page.locator('main').innerText()).includes('Settings'), 'Agent list user name');
      await page.goto(`${baseUrl}/${prefix}/issues/${issue.identifier}`, { waitUntil: 'networkidle' });
      const issueHeader = page.locator('[data-testid="issue-detail-header"] h2');
      if (await issueHeader.count()) assert.equal(await issueHeader.innerText(), 'Dashboard');
      else assert.ok((await page.locator('main').innerText()).includes('Dashboard'), 'Issue detail user title');
      const issueBreadcrumb = page.locator('[data-slot="breadcrumb-page"] .truncate');
      if (await issueBreadcrumb.count()) assert.ok((await issueBreadcrumb.allTextContents()).every(text => text.trim() === 'Dashboard'), 'Every responsive issue breadcrumb keeps its user title');
      const composerPicker = page.locator('[data-testid="task-chat-composer-assignee"]');
      if (stableAtLeast(version, '2026.1005.0')) await composerPicker.waitFor({ state: 'visible', timeout: 15000 });
      if (await composerPicker.count()) {
        const combinedPicker = stableAtLeast(version, '2026.1005.0') && !stableAtLeast(version, '2026.1012.0');
        // 1005 renders the selected name and the model hint as separate direct
        // spans; 1012 gives the name its own test ID. Never select by its value.
        const composerAssignee = composerPicker.locator(stableAtLeast(version, '2026.1012.0')
          ? '[data-testid="task-chat-composer-assignee-label"]'
          : combinedPicker ? ':scope > span.max-w-24.truncate' : '.truncate');
        assert.equal(await composerAssignee.count(), 1, 'Exactly one selected agent name slot');
        assert.equal(await composerAssignee.innerText(), 'Settings', 'Composer keeps the selected agent name');
        if (combinedPicker) {
          const modelHint = composerPicker.locator(':scope > span.min-w-0.truncate.text-muted-foreground');
          assert.equal(await modelHint.count(), 1, 'Exactly one model hint next to the selected agent');
          assert.equal(await modelHint.innerText(), translated ? 'По настройкам оболочки' : 'Harness default', 'Composer model hint uses the expected language');
        }
      } else assert.ok((await page.locator('main').innerText()).includes('Settings'), 'Issue detail assignee name');
      await page.goto(`${baseUrl}/${prefix}/agents/${seed.agent.id}/dashboard`, { waitUntil: 'networkidle' });
      assert.ok((await page.locator('h1,h2').allTextContents()).includes('Settings'), 'Agent heading user name');
      if (new URL(page.url()).pathname.endsWith('/overview')) {
        await page.goto(`${baseUrl}/${prefix}/agents/${seed.agent.id}/instructions`, { waitUntil: 'networkidle' });
        // Renaming the agent may replace its UUID URL with a readable URL key.
        const agentCrumbs = page.locator(`a.truncate[href^="/${prefix}/agents/"][href$="/overview"]`);
        await agentCrumbs.first().waitFor();
        assert.ok((await agentCrumbs.allTextContents()).every(text => text.trim() === 'Settings'), 'Contextual agent breadcrumb user name');
        await page.goto(`${baseUrl}/${prefix}/chats/${seed.agent.id}`, { waitUntil: 'networkidle' });
        assert.ok((await page.locator('main').innerText()).includes('Settings'), 'Agent chat keeps the user name');
      }
      await page.goto(`${baseUrl}/${prefix}/projects`, { waitUntil: 'networkidle' });
      assert.ok((await page.locator('main').innerText()).includes('Settings'), 'Project list name');
      await page.goto(`${baseUrl}/${prefix}/projects/${seed.project.id}/issues`, { waitUntil: 'networkidle' });
      const projectHeading = page.locator('h2.text-xl.cursor-pointer');
      if (await projectHeading.count()) assert.equal(await projectHeading.innerText(), 'Settings', 'Project heading');
      else assert.ok((await page.locator('main').innerText()).includes('Settings'), 'Project heading');
      const projectBreadcrumb = page.locator('[data-slot="breadcrumb-page"]');
      if (await projectBreadcrumb.count()) assert.ok((await projectBreadcrumb.allTextContents()).every(text => text.trim() === 'Settings'), 'Project breadcrumb');
      await context.close();
    }
    assert.equal((await api(`/issues/${issue.id}`)).title, 'Dashboard');
    assert.equal((await api(`/agents/${seed.agent.id}`)).name, 'Settings');
    assert.equal((await api(`/companies/${seed.company.id}`)).name, 'Dashboard');
    assert.equal((await api(`/projects/${seed.project.id}`)).name, 'Settings');
  } finally {
    await api(`/issues/${issue.id}`, 'PATCH', { title: issue.title });
    await api(`/agents/${seed.agent.id}`, 'PATCH', { name: seed.agent.name });
    await api(`/companies/${seed.company.id}`, 'PATCH', { name: seed.company.name });
    await api(`/projects/${seed.project.id}`, 'PATCH', { name: seed.project.name });
    await browser.close();
  }
});
