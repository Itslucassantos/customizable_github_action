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

test('fills a custom template, escaping PR text and expanding it only once', () => {
  const { text, blocks } = buildMessage(
    { ...pr, title: '<!here> {url}' },
    { template: '{status} #{id} {title} by {author}: <{url}|open> {other}' },
  );
  assert.equal(text, `opened #7 &lt;!here&gt; {url} by octocat: <${pr.url}|open> {other}`);
  assert.equal(blocks.length, 1);
});

test('adds the mention to both layouts', () => {
  for (const template of ['', '{title}']) {
    const message = buildMessage(pr, { template, mention: '<!subteam^S1>' });
    assert.ok(message.text.startsWith('<!subteam^S1> '));
    assert.ok(JSON.stringify(message.blocks).includes('<!subteam^S1>'));
  }
});
