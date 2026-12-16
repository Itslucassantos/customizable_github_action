// Runs the action locally against a fixture payload.
// Usage: npm run local -- [fixture-file] [event-name]
import path from 'node:path';
import dotenv from 'dotenv';

const root = path.join(import.meta.dirname, '..');
dotenv.config({ path: path.join(root, 'envs', '.env') });

const [fixture = 'test/fixtures/pull_request.opened.json', eventName] = process.argv.slice(2);
process.env.GITHUB_EVENT_PATH = path.resolve(root, fixture);
// Fixture files are named <event>.<variant>.json
process.env.GITHUB_EVENT_NAME = eventName ?? path.basename(fixture).split('.')[0];

// Imported last: @actions/github reads the variables above when it loads.
await import('./index.js');
