import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { PrInfo } from '../src/context.js';
import { buildMessage } from '../src/message.js';

const pr: PrInfo = {
  id: 7,
  title: 'Add Slack notifications',
  author: 'octocat',
  url: 'https://github.com/octo-org/demo/pull/7',
  status: 'opened',
  repo: 'octo-org/demo',
  branch: 'feat/slack',
};

test('includes id, title, author, status and link', () => {
  const json = JSON.stringify(buildMessage(pr));
  for (const part of ['#7', pr.title, pr.author, 'opened', pr.url]) {
    assert.ok(json.includes(part), `missing ${part}`);
  }
});

test('has a headline for every status', () => {
  for (const status of ['opened', 'closed', 'merged', 'approved', 'rejected'] as const) {
    assert.match(buildMessage({ ...pr, status }).text, new RegExp(status));
  }
});

test('escapes Slack control characters', () => {
  const json = JSON.stringify(buildMessage({ ...pr, title: '<!channel> a & b' }));
  assert.ok(!json.includes('<!channel>'));
  assert.ok(json.includes('&lt;!channel&gt; a &amp; b'));
});
