import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { test } from 'node:test';

const root = path.join(import.meta.dirname, '..');

// Runs the action as GitHub does, with inputs as environment variables. No case here reaches Slack.
function run(inputs: Record<string, string>, fixture = 'pull_request.opened.json') {
  const env: Record<string, string> = {
    PATH: process.env.PATH ?? '',
    GITHUB_EVENT_NAME: fixture.split('.')[0],
    GITHUB_EVENT_PATH: path.join(root, 'test', 'fixtures', fixture),
  };
  for (const [name, value] of Object.entries(inputs)) {
    env[`INPUT_${name.toUpperCase()}`] = value;
  }
  const res = spawnSync(process.execPath, ['--import', 'tsx', 'src/index.ts'], {
    cwd: root,
    env,
    encoding: 'utf8',
  });
  return { code: res.status, output: res.stdout + res.stderr };
}

test('logs the message in a dry run', () => {
  const { code, output } = run({ 'dry-run': 'true' });
  assert.equal(code, 0);
  assert.match(output, /Dry run, message not sent/);
});

test('says why a status is not sent', () => {
  const { code, output } = run({ events: 'merged' });
  assert.equal(code, 0);
  assert.match(output, /Status "opened" is not listed in "events"/);
});

test('fails on an unknown event name', () => {
  const { code, output } = run({ events: 'opened,typo' });
  assert.equal(code, 1);
  assert.match(output, /Invalid "events" input/);
});

test('names the missing inputs', () => {
  const both = run({});
  assert.equal(both.code, 1);
  assert.match(both.output, /Missing input "slack-token" and "slack-channel-id"/);

  const one = run({ 'slack-token': 'xoxb-test' });
  assert.equal(one.code, 1);
  assert.match(one.output, /Missing input "slack-channel-id"\./);
});
