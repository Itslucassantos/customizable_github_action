import type { KnownBlock } from '@slack/web-api';
import type { PrInfo, PrStatus } from './context.js';

export interface SlackMessage {
  /** Fallback shown in notifications. */
  text: string;
  blocks: KnownBlock[];
}

const HEADLINES: Record<PrStatus, string> = {
  opened: ':large_blue_circle: Pull request opened',
  closed: ':black_circle: Pull request closed',
  merged: ':large_purple_circle: Pull request merged',
  approved: ':white_check_mark: Pull request approved',
  rejected: ':x: Pull request rejected (changes requested)',
};

// Slack treats <, > and & as control characters. Escaping them stops a PR title
// from injecting links or mentions such as <!channel>.
function escape(text: string): string {
  return text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
}

export function buildMessage(pr: PrInfo): SlackMessage {
  const headline = HEADLINES[pr.status];
  const title = escape(pr.title);

  return {
    text: `${headline}: #${pr.id} ${title} by ${escape(pr.author)}`,
    blocks: [
      {
        type: 'section',
        text: { type: 'mrkdwn', text: `*${headline}*\n<${pr.url}|#${pr.id} ${title}>` },
      },
      {
        type: 'context',
        elements: [
          {
            type: 'mrkdwn',
            text: `Author: ${escape(pr.author)}  |  Repo: ${escape(pr.repo)}  |  Branch: ${escape(pr.branch)}`,
          },
        ],
      },
    ],
  };
}
