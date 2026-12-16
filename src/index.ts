import * as core from '@actions/core';
import * as github from '@actions/github';
import { parseEvent } from './context.js';
import { buildMessage } from './message.js';
import { postMessage } from './slack.js';

async function run(): Promise<void> {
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

  const message = buildMessage(pr);

  if (core.getInput('dry-run') === 'true') {
    core.info(`Dry run, message not sent:\n${JSON.stringify(message, null, 2)}`);
    return;
  }

  const { SLACK_API_TOKEN: token, SLACK_CHANNEL_ID: channel } = process.env;
  if (!token || !channel) {
    throw new Error('Missing SLACK_API_TOKEN or SLACK_CHANNEL_ID');
  }
  core.setSecret(token);

  const ts = await postMessage(token, channel, message);
  core.info(`Slack message sent (ts=${ts})`);
}

try {
  await run();
} catch (err) {
  core.setFailed(err instanceof Error ? err.message : String(err));
}
