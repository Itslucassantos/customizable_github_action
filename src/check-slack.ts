// Sends a test message to verify the Slack credentials in envs/.env.
import path from 'node:path';
import dotenv from 'dotenv';
import { WebClient } from '@slack/web-api';

dotenv.config({ path: path.join(import.meta.dirname, '..', 'envs', '.env') });

async function main(): Promise<void> {
  const { SLACK_API_TOKEN: token, SLACK_CHANNEL_ID: channel } = process.env;
  if (!token || !channel) {
    console.error('Missing SLACK_API_TOKEN or SLACK_CHANNEL_ID in envs/.env');
    process.exit(1);
  }
  try {
    const res = await new WebClient(token).chat.postMessage({
      channel,
      text: ':white_check_mark: Slack credentials work. Test message from customizable_github_action.',
    });
    console.log(`OK: message sent (ts=${res.ts})`);
  } catch (err) {
    const e = err as { data?: { error?: string }; message?: string };
    console.error(`Slack error: ${e.data?.error ?? e.message}`);
    process.exit(1);
  }
}

void main();
