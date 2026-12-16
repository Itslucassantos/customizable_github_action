import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { parseEvent } from '../src/context.js';

function fixture(name: string) {
  const file = path.join(import.meta.dirname, 'fixtures', `${name}.json`);
  return JSON.parse(readFileSync(file, 'utf8'));
}

const opened = fixture('pull_request.opened');
const approved = fixture('pull_request_review.approved');

test('normalizes an opened pull request', () => {
  assert.deepEqual(parseEvent('pull_request', opened), {
    id: 7,
    title: 'Add Slack notifications',
    author: 'octocat',
    url: 'https://github.com/octo-org/demo/pull/7',
    status: 'opened',
    repo: 'octo-org/demo',
    branch: 'feat/slack',
  });
});

test('treats reopened as opened', () => {
  assert.equal(parseEvent('pull_request', { ...opened, action: 'reopened' })?.status, 'opened');
});

test('distinguishes merged from closed', () => {
  const merged = fixture('pull_request.merged');
  assert.equal(parseEvent('pull_request', merged)?.status, 'merged');
  assert.equal(parseEvent('pull_request', { ...opened, action: 'closed' })?.status, 'closed');
});

test('maps review states', () => {
  assert.equal(parseEvent('pull_request_review', approved)?.status, 'approved');
  const rejected = { ...approved, review: { state: 'changes_requested' } };
  assert.equal(parseEvent('pull_request_review', rejected)?.status, 'rejected');
});

test('ignores events that are not reported', () => {
  const commented = { ...approved, review: { state: 'commented' } };
  assert.equal(parseEvent('pull_request_review', commented), null);
  assert.equal(parseEvent('pull_request', { ...opened, action: 'edited' }), null);
  assert.equal(parseEvent('push', {}), null);
});
