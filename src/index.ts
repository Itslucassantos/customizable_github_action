import * as core from '@actions/core';
import * as github from '@actions/github';
import { parseEvent } from './context.js';
import { isEnabled, parseEvents } from './events.js';
import { buildMessage } from './message.js';
import { postMessage } from './slack.js';

async function run(): Promise<void> {
  const token = core.getInput('slack-token');
  if (token) core.setSecret(token);
  core.setOutput('sent', 'false');

  const events = parseEvents(core.getInput('events') || 'opened,closed,approved,rejected');
  const { eventName, payload } = github.context;
  const pr = parseEvent(eventName, payload);

  if (!pr) {
    core.info(`Nothing to report for event "${eventName}" (action: ${payload.action ?? 'none'}).`);
    return;
  }

  core.info(`PR #${pr.id} (${pr.status}) in ${pr.repo}`);
  core.info(`Title:  ${pr.title}`);
  core.info(`Author: ${pr.author}`);
  core.info(`Branch: ${pr.branch}`);
  core.info(`URL:    ${pr.url}`);

  if (!isEnabled(pr.status, events)) {
    core.info(`Status "${pr.status}" is not listed in "events", so no message is sent.`);
    return;
  }

  const message = buildMessage(pr, {
    template: core.getInput('message-template'),
    mention: core.getInput('mention'),
  });

  if (core.getInput('dry-run') === 'true') {
    core.info(`Dry run, message not sent:\n${JSON.stringify(message, null, 2)}`);
    return;
  }

  const channel = core.getInput('slack-channel-id');
  const missing = [!token && '"slack-token"', !channel && '"slack-channel-id"'].filter(Boolean);
  if (missing.length > 0) {
    throw new Error(
      `Missing input ${missing.join(' and ')}. Check the names of your secret and variable ` +
        '(Dependabot pull requests only read Dependabot secrets).',
    );
  }

  const ts = await postMessage(token, channel, message);
  core.setOutput('sent', 'true');
  core.setOutput('message-ts', ts);
  core.info(`Slack message sent (ts=${ts})`);
}

try {
  await run();
} catch (err) {
  core.setFailed(err instanceof Error ? err.message : String(err));
}
