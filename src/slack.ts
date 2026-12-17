import { WebClient } from '@slack/web-api';
import type { SlackMessage } from './message.js';

const HINTS: Record<string, string> = {
  not_in_channel: 'invite the bot to the channel or grant it the chat:write.public scope',
  invalid_auth: 'check the Slack bot token',
  channel_not_found: 'check the channel ID (for private channels, invite the bot first)',
  missing_scope: 'add the chat:write bot scope, then reinstall the Slack app',
  is_archived: 'unarchive the channel or use another channel ID',
};

/** Posts the message and returns its Slack timestamp. */
export async function postMessage(
  token: string,
  channel: string,
  message: SlackMessage,
  client: Pick<WebClient, 'chat'> = new WebClient(token),
): Promise<string> {
  try {
    const res = await client.chat.postMessage({ channel, ...message });
    return res.ts ?? '';
  } catch (err) {
    const { data, message: reason } = err as { data?: { error?: string }; message?: string };
    const code = data?.error;
    const hint = code && HINTS[code] ? ` (${HINTS[code]})` : '';
    throw new Error(`Slack error: ${code ?? reason}${hint}`, { cause: err });
  }
}
