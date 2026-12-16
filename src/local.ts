// Runs the action locally against a fixture payload.
// Usage: npm run local -- [fixture-file] [event-name] [--send]
// Nothing is posted to Slack unless --send is given.
import path from 'node:path';
import dotenv from 'dotenv';

const root = path.join(import.meta.dirname, '..');
dotenv.config({ path: path.join(root, 'envs', '.env') });

const args = process.argv.slice(2);
const send = args.includes('--send');
const [fixture = 'test/fixtures/pull_request.opened.json', eventName] = args.filter(
  (arg) => arg !== '--send',
);
process.env['INPUT_DRY-RUN'] = String(!send);
process.env['INPUT_SLACK-TOKEN'] = process.env.SLACK_API_TOKEN ?? '';
process.env['INPUT_SLACK-CHANNEL-ID'] = process.env.SLACK_CHANNEL_ID ?? '';
process.env.GITHUB_EVENT_PATH = path.resolve(root, fixture);
// Fixture files are named <event>.<variant>.json
process.env.GITHUB_EVENT_NAME = eventName ?? path.basename(fixture).split('.')[0];

// Imported last: @actions/github reads the variables above when it loads.
await import('./index.js');
