import * as core from '@actions/core';
import * as github from '@actions/github';
import { parseEvent } from './context.js';

try {
  const { eventName, payload } = github.context;
  const pr = parseEvent(eventName, payload);

  if (!pr) {
    core.info(`Nothing to report for event "${eventName}" (action: ${payload.action ?? 'none'}).`);
  } else {
    core.info(`PR #${pr.id} (${pr.status}) in ${pr.repo}`);
    core.info(`Title:  ${pr.title}`);
    core.info(`Author: ${pr.author}`);
    core.info(`Branch: ${pr.branch}`);
    core.info(`URL:    ${pr.url}`);
  }
} catch (err) {
  core.setFailed(err instanceof Error ? err.message : String(err));
}
