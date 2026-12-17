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

export interface MessageOptions {
  /** Replaces the built-in layout. Comes from the workflow, so it is not escaped. */
  template?: string;
  mention?: string;
}

function fillTemplate(template: string, pr: PrInfo): string {
  const values: Record<string, string> = {
    id: String(pr.id),
    title: escape(pr.title),
    author: escape(pr.author),
    url: pr.url,
    status: pr.status,
  };
  // A single pass, so placeholders written inside a PR title are not expanded.
  return template.replace(/\{(id|title|author|url|status)\}/g, (_, key: string) => values[key]);
}

function section(text: string): KnownBlock {
  return { type: 'section', text: { type: 'mrkdwn', text } };
}

export function buildMessage(pr: PrInfo, options: MessageOptions = {}): SlackMessage {
  const { template, mention } = options;
  const prefix = mention ? `${mention} ` : '';

  if (template) {
    const text = prefix + fillTemplate(template, pr);
    return { text, blocks: [section(text)] };
  }

  const headline = HEADLINES[pr.status];
  const title = escape(pr.title);

  return {
    text: `${prefix}${headline}: #${pr.id} ${title} by ${escape(pr.author)}`,
    blocks: [
      section(`${prefix}*${headline}*\n<${pr.url}|#${pr.id} ${title}>`),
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
