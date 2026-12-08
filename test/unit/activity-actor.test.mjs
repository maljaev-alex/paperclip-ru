import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { loadDictionary } from '../../tools/lib/dictionary.mjs';
import { patchActivityActorFallbacks, patchAssistantConnectionName, patchAuditActorLabels, patchBoardChatActors } from '../../tools/lib/overlay.mjs';
import { activityRowSource } from '../helpers/activity-row-fixture.mjs';

test('board chat translates both actor fallbacks while preserving names returned by the API', () => {
  const feed = 'a?.name??(e.actorType==="system"?"System":e.actorType==="user"?"Board":e.actorId||"Unknown")';
  const grouped = 'a?.name??(g.latestEvent.actorType==="system"?"System":g.latestEvent.actorType==="user"?"Board":"Unknown")';
  const both = `"BoardChat"; (a,e,g) => [${feed},${grouped}]`;
  const dict = loadDictionary();
  const patched = patchBoardChatActors(both, dict.exact);
  const evaluate = vm.runInNewContext(patched);
  const user = { actorType: 'user' };
  assert.deepEqual([...evaluate(null, user, { latestEvent: user })], ['Совет', 'Совет']);
  assert.deepEqual([...evaluate({ name: 'Board' }, user, { latestEvent: user })], ['Board', 'Board']);
  assert.equal(patchBoardChatActors(feed, dict.exact), feed);
  assert.equal(patchBoardChatActors(patched, dict.exact), patched);
});

test('the audit identity localizes only the fallback for each actor type', () => {
  const source = 'function A(e,p){if(p){const l=p;return(0,j.jsx)(I,{name:l?.label??"User",avatarUrl:l?.image??null,size:"sm",className:"font-medium text-foreground"})}const n=e.actorType==="plugin"?"Plugin":e.actorType==="agent"?"Agent":e.actorType==="user"?"User":"System";return(0,j.jsx)(I,{name:n,size:"sm",className:"font-medium text-foreground"})}r(A,"AuditActor")';
  const exact = loadDictionary().exact;
  const patched = patchAuditActorLabels(source, exact);
  const context = { j: { jsx: (_, props) => props }, I: null, r() {} };
  vm.runInNewContext(patched, context);
  for (const [type, en] of [['system', 'System'], ['agent', 'Agent'], ['user', 'User'], ['plugin', 'Plugin']]) {
    assert.equal(context.A({ actorType: type }).name, exact.get(en));
  }
  assert.equal(context.A({}, { label: 'System' }).name, 'System');
  assert.match(context.A({}, { label: 'System' }).className, /pc-ru-audit-identity/);
  assert.equal(patchAuditActorLabels(patched, exact), patched);
});

test('assistant connection labels keep the original client and owner names', () => {
  const source = 'function B(e){const r=e.clientName.trim();return`${e.user?`${m(o(e.user.name))} `:""}${r} connection`}t(B,"assistantConnectionDisplayName");';
  const patched = patchAssistantConnectionName(source);
  assert.notEqual(patched, source);
  assert.equal(patchAssistantConnectionName(patched), patched);
  const context = { t() {}, o: name => name.split(' ')[0] };
  vm.runInNewContext(patched, context);
  assert.equal(context.B({ clientName: ' Dashboard  tools ', user: { name: 'Save Owner' } }), 'Подключение «Dashboard  tools» (Save)');
  assert.equal(context.B({ clientName: 'Save' }), 'Подключение «Save»');
  for (const other of [source.replace('assistantConnectionDisplayName', 'customLabel'), source + source]) {
    assert.equal(patchAssistantConnectionName(other), other);
  }
});

test('ActivityRow fallback patch changes only source UI defaults and preserves every dynamic name source', () => {
  const dictionary = loadDictionary().exact;
  const patched = patchActivityActorFallbacks(activityRowSource, dictionary);
  assert.equal(patched.patched, true);
  assert.equal(patchActivityActorFallbacks(patched.code, dictionary).code, patched.code);
  const context = { window: {} };
  vm.runInNewContext(patched.code, context);
  for (const name of ['Dashboard', 'Board', 'System', 'Unknown', 'mcp connection revoked']) {
    assert.equal(context.window.qaActor({ actorType: 'agent' }, { name }).name, name);
    assert.equal(context.window.qaActor({ actorType: 'user' }, null, { label: name }).name, name);
    assert.equal(context.window.qaActor({ actorType: 'other', actorId: name }).name, name);
  }
  for (const [type, key] of [['system', 'System'], ['user', 'Board'], ['other', 'Unknown']]) {
    assert.equal(context.window.qaActor({ actorType: type }).name, dictionary.get(key));
  }
});

test('unreviewed actor resolution or name-leaf shapes are not patched', () => {
  const dictionary = loadDictionary().exact;
  for (const source of [
    activityRowSource.replace('g?.label', 'g?.displayName'),
    activityRowSource.replace('max-w-1/2 shrink-0 truncate', 'truncate'),
    activityRowSource.replace('"Unknown"', '"Anonymous"'),
    activityRowSource + activityRowSource,
  ]) assert.deepEqual(patchActivityActorFallbacks(source, dictionary), { code: source, patched: false });
  assert.deepEqual(patchActivityActorFallbacks(activityRowSource, new Map()), { code: activityRowSource, patched: false });
});
