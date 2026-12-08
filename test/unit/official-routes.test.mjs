import test from 'node:test';
import assert from 'node:assert/strict';
import { officialBaseRoutes, officialRoutePlan, assertOfficialRouteDestinations, validateOfficialBrowserSuite } from '../helpers/official-routes.mjs';
import { classifyEnglish } from '../helpers/route-allowlist.mjs';

const seed = {
  company: { issuePrefix: 'QA' }, agent: { id: 'agent-id', urlKey: 'agent-id' },
  project: { id: 'project-id', urlKey: 'project-key' }, issues: [{ identifier: 'QA-1' }],
  conversation: { id: 'conversation-id' },
};
const settings = { enableAgentChat: true, enableChatConnectors: true, enableStreamlinedUi: true, enablePublicMcp: true, enableFastResponses: true };

test('later stable releases cannot silently lose the September chat and governance routes', () => {
  for (const version of ['2026.916.0', '2026.916.1', '2026.1001.0', '2026.1005.0', '2026.1012.0']) {
    const plan = officialRoutePlan({ version, seed, settings });
    for (const route of ['/QA/chats/agent-id', '/QA/apps/chat/connect',
      '/QA/agents/agent-id/permissions', '/QA/agents/agent-id/api-keys', '/QA/agents/agent-id/revisions']) {
      assert.ok(plan.extraRoutes.includes(route), `${version}: ${route}`);
    }
    assert.throws(() => officialRoutePlan({ version, seed: { ...seed, conversation: null }, settings }), /real conversation/);
    assert.throws(() => officialRoutePlan({ version, seed, settings: { ...settings, enableAgentChat: false } }), /Agent Chat/);
  }
});

test('August builds and the previous stable keep their verified route inventories', () => {
  for (const version of ['2026.817.0', '2026.824.0', '2026.824.1', '2026.831.0', '2026.831.1']) {
    const plan = officialRoutePlan({ version, seed: { ...seed, conversation: null }, settings: {} });
    assert.equal(plan.extraRoutes.length, 12);
  }
  assert.equal(officialRoutePlan({ version: '2026.1001.0', seed, settings }).extraRoutes.length, 17);
});

test('the November audit follows current board routes and keeps Cases', () => {
  const routes = ['/CMP/pipelines', '/CMP/review-queue', '/CMP/learnings', '/CMP/cases'];
  assert.deepEqual(officialBaseRoutes(routes, '2026.1023.0'), routes);
  assert.deepEqual(officialBaseRoutes(routes, '2026.1106.0'), ['/CMP/cases']);
  for (const version of ['2026.1023.0', '2026.1106.0']) {
    const { destinations } = officialRoutePlan({ version, seed, settings, authenticated: true });
    for (const route of ['/QA/company/settings/connections', '/QA/apps/gateways', '/QA/apps/assistant-connection']) {
      assert.ok(destinations.some(entry => entry.route === route && entry.finalPath === route));
    }
    assert.equal(destinations.some(entry => entry.route === '/QA/activity/commentary'), version === '2026.1106.0');
    assert.throws(() => officialRoutePlan({ version, seed, settings: { ...settings, enableFastResponses: false } }), /fast responses/);
  }
});

test('October audits reach new forms and reject a silent redirect away from an expected page', () => {
  const plan = officialRoutePlan({ version: '2026.1012.0', seed, settings, authenticated: true });
  for (const route of ['/QA/skills/sources/new', '/QA/skills/studio/new', '/QA/agents/agent-id/channels',
    '/QA/apps/advanced/profiles/new', '/QA/company/settings/instance/environments/new',
    '/QA/projects/project-id/configuration', '/QA/projects/project-id/budget', '/QA/apps/assistant-connection']) {
    assert.ok(plan.extraRoutes.includes(route), route);
  }
  const matrix = { routes: plan.destinations.map(entry => ({ ...entry })) };
  assertOfficialRouteDestinations(matrix, plan);
  matrix.routes.find(entry => entry.route.endsWith('/channels')).finalPath = '/QA/dashboard';
  assert.throws(() => assertOfficialRouteDestinations(matrix, plan), /intended surface/);
  assert.equal(officialRoutePlan({ version: '2026.1005.0', seed, settings, authenticated: true }).extraRoutes.some(r => r.endsWith('/assistant-connection')), false);
});

test('December audits reach Marketplace detail, Reviews and the experimental Board', () => {
  const decemberSettings = { ...settings, enableResponsibilities: true, enableConferenceRoomChat: true };
  const legacy = officialRoutePlan({ version: '2026.1106.0', seed, settings });
  const december = officialRoutePlan({ version: '2026.1207.0', seed, settings: decemberSettings });
  for (const [route, finalPath] of [
    ['/QA', '/QA/responsibilities'],
    ['/QA/board-chat', '/QA/board-chat'],
    ['/QA/apps/review', '/QA/apps/review'],
    ['/QA/apps/browse', '/QA/apps'],
    ['/QA/apps/category/developer', '/QA/apps/category/developer'],
    ['/QA/apps/plugin/github-code-review-bot', '/QA/apps/plugin/github-code-review-bot'],
    ['/QA/company/settings/environments', '/QA/company/settings/instance/environments'],
    ['/QA/agents/agent-id/instructions', '/QA/agents/agent-id/identity'],
    ['/QA/projects/project-id', '/QA/projects/project-key/issues'],
  ]) {
    assert.ok(december.extraRoutes.includes(route), route);
    assert.deepEqual(december.destinations.find(entry => entry.route === route), { route, finalPath });
  }
  assert.deepEqual(december.destinations.find(entry => entry.route === '/QA/company/export'),
    { route: '/QA/company/export', finalPath: '/QA/company/export/files/README.md' });
  for (const [tab, view] of [['mine', 'mine'], ['unread', 'unread'], ['blocked', 'blocked'], ['all', 'everything']]) {
    const route = `/QA/inbox/${tab}`;
    assert.deepEqual(december.destinations.find(entry => entry.route === route), { route, finalPath: '/QA/issues', finalSearch: `?view=${view}` });
    assert.ok(!legacy.destinations.some(entry => entry.route === route));
  }
  const matrix = { routes: december.destinations.map(entry => ({ ...entry })) };
  assertOfficialRouteDestinations(matrix, december);
  matrix.routes.find(entry => entry.route === '/QA/inbox/unread').finalSearch = '?view=mine';
  assert.throws(() => assertOfficialRouteDestinations(matrix, december), /intended view/);
  assert.ok(legacy.extraRoutes.includes('/QA/issues?view=board'));
  assert.ok(december.extraRoutes.includes('/QA/issues?view=all'));
  assert.ok(!december.extraRoutes.includes('/QA/issues?view=board'));
  for (const [tab, canonical, previous] of [['runs', 'runs', '/activity/runs'], ['audit', 'activity', '/activity'], ['budget', 'budgets', '/activity/budgets']]) {
    const route = `/QA/agents/agent-id/${tab}`;
    assert.equal(december.destinations.find(entry => entry.route === route).finalPath, `/QA/agents/agent-id/${canonical}`);
    assert.equal(legacy.destinations.find(entry => entry.route === route).finalPath, `/QA${previous}`);
  }
  assert.ok(!legacy.extraRoutes.includes('/QA/apps/category/developer'));
  assert.throws(() => officialRoutePlan({
    version: '2026.1207.0', seed, settings: { ...decemberSettings, enableResponsibilities: false },
  }), /must enable Responsibilities/);
  assert.throws(() => officialRoutePlan({
    version: '2026.1207.0', seed, settings: { ...decemberSettings, enableConferenceRoomChat: false },
  }), /must enable Conference Room Chat/);
});

test('assistant diagnostics cannot stand in for artifact validation or pass an entirely skipped older release', () => {
  validateOfficialBrowserSuite({ version: '2026.1012.0', browserSuite: 'assistant-connection' });
  validateOfficialBrowserSuite({ version: '2026.1005.0', browserSuite: 'all', artifact: true });
  assert.throws(() => validateOfficialBrowserSuite({ version: '2026.1012.0', browserSuite: 'assistant-connection', artifact: true }), /complete official browser suite/);
  assert.throws(() => validateOfficialBrowserSuite({ version: '2026.1005.0', browserSuite: 'assistant-connection' }), /public MCP/);
  assert.throws(() => validateOfficialBrowserSuite({ version: '2026.1012.0', browserSuite: 'unknown' }), /PAPERCLIP_TEST_SUITE/);
});

test('persisted QA assistant names are accepted only in the identified client-name surface', () => {
  const options = { assistantClientNames: ['Dashboard'] };
  assert.equal(classifyEnglish({ value: 'Dashboard', tag: 'P', context: 'assistant-client-name' }, options), 'seeded-assistant-client-name');
  assert.equal(classifyEnglish({ value: 'Dashboard', tag: 'H1' }, options), null);
  assert.equal(classifyEnglish({ value: 'Settings', tag: 'P', context: 'assistant-client-name' }, options), null);
});

test('assistant product names do not exempt untranslated instructions from the audit', () => {
  assert.equal(classifyEnglish({ value: 'ChatGPT / Claude \u0432 \u0431\u0440\u0430\u0443\u0437\u0435\u0440\u0435', tag: 'BUTTON' }), 'translated-text-with-known-name');
  assert.equal(classifyEnglish({ value: 'Connect ChatGPT', tag: 'BUTTON' }), null);
  assert.equal(classifyEnglish({ value: '\u041f\u043e\u0434\u043a\u043b\u044e\u0447\u0438\u0442\u044c ChatGPT and enable access', tag: 'BUTTON' }), null);
});
