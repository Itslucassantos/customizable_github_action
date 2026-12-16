import { test } from 'node:test';
import assert from 'node:assert/strict';
import { postMessage } from '../src/slack.js';

type Client = Parameters<typeof postMessage>[3];

function fakeClient(send: (args: unknown) => Promise<unknown>): Client {
  return { chat: { postMessage: send } } as unknown as Client;
}

const message = { text: 'hi', blocks: [] };

test('sends to the channel and returns the timestamp', async () => {
  let sent: unknown;
  const client = fakeClient(async (args) => {
    sent = args;
    return { ts: '1.2' };
  });
  assert.equal(await postMessage('xoxb-test', 'C1', message, client), '1.2');
  assert.deepEqual(sent, { channel: 'C1', ...message });
});

test('explains known Slack errors without leaking the token', async () => {
  const client = fakeClient(async () => {
    throw Object.assign(new Error('failed'), { data: { error: 'not_in_channel' } });
  });
  await assert.rejects(postMessage('xoxb-test', 'C1', message, client), (err: Error) => {
    assert.match(err.message, /not_in_channel.*invite the bot/);
    assert.ok(!err.message.includes('xoxb-test'));
    return true;
  });
});
