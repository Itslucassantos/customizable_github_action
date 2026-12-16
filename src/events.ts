import type { PrStatus } from './context.js';

const STATUSES: readonly string[] = ['opened', 'closed', 'merged', 'approved', 'rejected'];

/** Parses the comma-separated `events` input, rejecting unknown names. */
export function parseEvents(input: string): string[] {
  const events = input
    .split(',')
    .map((name) => name.trim().toLowerCase())
    .filter(Boolean);
  const unknown = events.filter((name) => !STATUSES.includes(name));

  if (unknown.length > 0 || events.length === 0) {
    throw new Error(
      `Invalid "events" input "${input}". Use a comma-separated list of: ${STATUSES.join(', ')}`,
    );
  }
  return events;
}

/** A merged pull request is also a closed one, so "closed" covers both. */
export function isEnabled(status: PrStatus, events: string[]): boolean {
  return events.includes(status) || (status === 'merged' && events.includes('closed'));
}
