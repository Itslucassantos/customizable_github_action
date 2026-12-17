import type {
  PullRequest,
  PullRequestEvent,
  PullRequestReviewEvent,
} from '@octokit/webhooks-types';

export type PrStatus = 'opened' | 'closed' | 'merged' | 'approved' | 'rejected';

export interface PrInfo {
  id: number;
  title: string;
  author: string;
  url: string;
  status: PrStatus;
  repo: string;
  branch: string;
}

type ReviewedPullRequest = PullRequestReviewEvent['pull_request'];

function toPrInfo(
  pr: PullRequest | ReviewedPullRequest,
  repo: string,
  status: PrStatus,
): PrInfo {
  return {
    id: pr.number,
    title: pr.title,
    author: pr.user?.login ?? 'unknown',
    url: pr.html_url,
    status,
    repo,
    branch: pr.head.ref,
  };
}

/** Normalizes a webhook payload. Returns null for events that are not reported. */
export function parseEvent(eventName: string, payload: unknown): PrInfo | null {
  if (eventName === 'pull_request') {
    const { action, pull_request: pr, repository } = payload as PullRequestEvent;
    if (action === 'opened' || action === 'reopened') {
      return toPrInfo(pr, repository.full_name, 'opened');
    }
    if (action === 'closed') {
      return toPrInfo(pr, repository.full_name, pr.merged ? 'merged' : 'closed');
    }
  }

  if (eventName === 'pull_request_review') {
    const { action, review, pull_request: pr, repository } = payload as PullRequestReviewEvent;
    if (action !== 'submitted') return null;
    if (review.state === 'approved') {
      return toPrInfo(pr, repository.full_name, 'approved');
    }
    if (review.state === 'changes_requested') {
      return toPrInfo(pr, repository.full_name, 'rejected');
    }
  }

  return null;
}
