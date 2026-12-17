# Slack PR Notifications

A GitHub Action that posts a message to a Slack channel when a pull request is opened, closed, merged, approved or rejected. Each repository uses its own Slack token, channel and message settings.

## Contents

- [How it works](#how-it-works)
- [Quick start](#quick-start)
- [Inputs](#inputs)
- [Outputs](#outputs)
- [Events and statuses](#events-and-statuses)
- [Examples](#examples)
- [Example repository and evidence](#example-repository-and-evidence)
- [Troubleshooting](#troubleshooting)
- [Security and limitations](#security-and-limitations)
- [Development](#development)

## How it works

1. Something happens on a pull request, and GitHub starts your workflow.
2. The action reads the event: PR number, title, author, branch, link and status.
3. If the status is listed in `events`, the action posts a message to your Slack channel.

The action reads everything from the event payload, so it needs no checkout step, no `npm install` and no GitHub token.

## Quick start

### 1. Create a Slack app

1. Go to [api.slack.com/apps](https://api.slack.com/apps) and select **Create New App** > **From scratch**.
2. Choose a name and your workspace.
3. Open **OAuth & Permissions** and add the bot token scope `chat:write`.
4. Select **Install to Workspace** and copy the **Bot User OAuth Token** (it starts with `xoxb-`).
5. In Slack, invite the bot to your channel with `/invite @your-bot-name`. To post to public channels without inviting it, also add the `chat:write.public` scope.
6. Copy the channel ID: open the channel details and look at the bottom of the window (it looks like `C0123456789`).

### 2. Add the settings to your repository

In **Settings** > **Secrets and variables** > **Actions**:

| Tab | Name | Value |
|-----|------|-------|
| Secrets | `SLACK_API_TOKEN` | The bot token |
| Variables | `SLACK_CHANNEL_ID` | The channel ID |

Or with the GitHub CLI:

```bash
gh secret set SLACK_API_TOKEN          # paste the token when asked
gh variable set SLACK_CHANNEL_ID --body C0123456789
```

### 3. Add the workflow

Create `.github/workflows/notify-slack.yml`:

```yaml
name: Notify Slack on PR updates

on:
  pull_request:
    types: [opened, reopened, closed]
  pull_request_review:
    types: [submitted]

permissions:
  contents: read

jobs:
  notify:
    # Pull requests from forks get no secrets, so they are skipped.
    if: github.event.pull_request.head.repo.full_name == github.repository
    runs-on: ubuntu-latest
    steps:
      - uses: Itslucassantos/customizable_github_action@v1
        with:
          slack-token: ${{ secrets.SLACK_API_TOKEN }}
          slack-channel-id: ${{ vars.SLACK_CHANNEL_ID }}
```

Open a pull request and the message appears in your channel.

Keep both triggers: `pull_request` covers opened, closed and merged, while approvals and change requests only arrive through `pull_request_review`.

## Inputs

| Input | Required | Default | Description |
|-------|----------|---------|-------------|
| `slack-token` | Yes | | Slack bot token (`xoxb-...`). Always pass it from a secret. |
| `slack-channel-id` | Yes | | ID of the channel to post to. |
| `events` | No | `opened,closed,approved,rejected` | Comma-separated statuses that send a message: `opened`, `closed`, `merged`, `approved`, `rejected`. |
| `message-template` | No | Built-in layout | Custom message text. See [placeholders](#custom-message). |
| `mention` | No | | User or group to ping, such as `<@USER_ID>` or `<!subteam^GROUP_ID>`. |
| `dry-run` | No | `false` | `true` logs the message instead of sending it. |

## Outputs

| Output | Description |
|--------|-------------|
| `sent` | `true` if a message was sent, otherwise `false`. |
| `message-ts` | Slack timestamp of the sent message. |

## Events and statuses

| GitHub event | Condition | Status | Message headline |
|--------------|-----------|--------|------------------|
| `pull_request` | `opened` or `reopened` | `opened` | 🔵 Pull request opened |
| `pull_request` | `closed`, not merged | `closed` | ⚫ Pull request closed |
| `pull_request` | `closed`, merged | `merged` | 🟣 Pull request merged |
| `pull_request_review` | `approved` | `approved` | ✅ Pull request approved |
| `pull_request_review` | `changes_requested` | `rejected` | ❌ Pull request rejected (changes requested) |

- `closed` in `events` includes merged pull requests. `merged` alone does **not** include pull requests closed without a merge.
- A review that only leaves a comment sends nothing.
- An unknown name in `events` fails the step and lists the valid ones.

## Examples

The snippets below replace the step in the quick start workflow.

### Only some statuses

```yaml
- uses: Itslucassantos/customizable_github_action@v1
  with:
    slack-token: ${{ secrets.SLACK_API_TOKEN }}
    slack-channel-id: ${{ vars.SLACK_CHANNEL_ID }}
    events: opened,merged
```

### Ping a person or a group

```yaml
- uses: Itslucassantos/customizable_github_action@v1
  with:
    slack-token: ${{ secrets.SLACK_API_TOKEN }}
    slack-channel-id: ${{ vars.SLACK_CHANNEL_ID }}
    mention: <!subteam^S0123456789>
```

For a single person, use `<@U0123456789>`.

### Custom message

```yaml
- uses: Itslucassantos/customizable_github_action@v1
  with:
    slack-token: ${{ secrets.SLACK_API_TOKEN }}
    slack-channel-id: ${{ vars.SLACK_CHANNEL_ID }}
    message-template: |
      *{status}*: <{url}|#{id} {title}>
      Opened by {author}
```

| Placeholder | Value |
|-------------|-------|
| `{id}` | Pull request number |
| `{title}` | Pull request title |
| `{author}` | GitHub login of the author |
| `{url}` | Link to the pull request |
| `{status}` | `opened`, `closed`, `merged`, `approved` or `rejected` |

The template uses [Slack's mrkdwn format](https://docs.slack.dev/messaging/formatting-message-text/). It replaces the built-in layout, and the `mention` is still added at the start.

### Test without sending

```yaml
- uses: Itslucassantos/customizable_github_action@v1
  with:
    slack-token: ${{ secrets.SLACK_API_TOKEN }}
    slack-channel-id: ${{ vars.SLACK_CHANNEL_ID }}
    dry-run: 'true'
```

The message is printed in the workflow log.

### Use the outputs

```yaml
- uses: Itslucassantos/customizable_github_action@v1
  id: slack
  with:
    slack-token: ${{ secrets.SLACK_API_TOKEN }}
    slack-channel-id: ${{ vars.SLACK_CHANNEL_ID }}
- if: steps.slack.outputs.sent == 'true'
  run: echo "Message ${{ steps.slack.outputs.message-ts }} sent"
```

### Versions

- `@v1` follows the latest compatible 1.x release.
- `@v1.0.0` stays on that exact release.

## Example repository and evidence

We added the action to [Itslucassantos/user-authentication-system](https://github.com/Itslucassantos/user-authentication-system) as a real example and tested it there. It uses the action as any other project would, through `@v1`, with its own secret and variable. See its [workflow file](https://github.com/Itslucassantos/user-authentication-system/blob/main/.github/workflows/notify-slack.yml).

The test was [pull request #8](https://github.com/Itslucassantos/user-authentication-system/pull/8): opening it and merging it each sent a message to Slack.

**Pull request opened**

![Slack message for the opened pull request](docs/images/slack-pr-opened.png)

**Pull request merged**

![Slack message for the merged pull request](docs/images/slack-pr-merged.png)

The card below each message is Slack's own preview of the pull request link.

The approved and rejected statuses are covered by unit tests, but have not been tested on a live pull request.

## Troubleshooting

Start with the log: open the **Actions** tab, select the run, then the `notify` job and the notify step. The action logs the pull request it found and either `Slack message sent` or the reason it sent nothing.

### The step fails

| Error | What to do |
|-------|------------|
| `Slack error: not_in_channel` | Invite the bot to the channel, or add the `chat:write.public` scope (public channels only). |
| `Slack error: invalid_auth` | Check the `SLACK_API_TOKEN` secret. |
| `Slack error: channel_not_found` | Check the channel ID. For private channels, invite the bot first. |
| `Slack error: missing_scope` | Add the `chat:write` bot scope, then reinstall the app to the workspace. |
| `Slack error: is_archived` | The channel is archived. Unarchive it or use another channel ID. |
| `Missing input "slack-token"` or `"slack-channel-id"` | Check that the secret and the variable exist with the names used in the workflow. |
| `Invalid "events" input` | Use only `opened`, `closed`, `merged`, `approved`, `rejected`. |
| Fails only on Dependabot pull requests | Add `SLACK_API_TOKEN` under **Secrets and variables** > **Dependabot** too. |

### No message arrives, but nothing fails

| What you see | Reason and fix |
|--------------|----------------|
| `Status "..." is not listed in "events"` | Add that status to the `events` input. |
| `Nothing to report for event "..."` | The event is not one the action reports, such as a review that only leaves a comment. |
| `Dry run, message not sent` | Remove `dry-run` or set it to `'false'`. |
| `Slack message sent`, but you cannot see it | Check that `SLACK_CHANNEL_ID` is the channel you are looking at. |
| The job is skipped | The pull request comes from a fork. See [Security and limitations](#security-and-limitations). |
| No workflow run at all | Check that the workflow file has both triggers. GitHub also does not run `pull_request` workflows while the pull request has merge conflicts. |

## Security and limitations

- Keep the token in a secret. The action masks it in the logs.
- `<`, `>` and `&` in pull request titles, author and branch names are escaped, so a title cannot ping `<!channel>` or inject links. Your `message-template` and `mention` are not escaped.
- **Pull requests from forks send no message.** GitHub does not give them your secrets. The `pull_request_target` trigger does, but use it with care: never check out or run the pull request's code in that workflow.
- Every event sends a new message; messages are not grouped into a thread.

## Development

Requires Node.js 24 or later.

```bash
npm ci
npm run typecheck
npm run lint
npm test
npm run build      # bundles the action into dist/
```

`dist/` is committed, because it is what GitHub runs. Rebuild it after changing `src/`; CI fails if it is out of date.

To run the action on your machine, copy `envs/.env.example` to `envs/.env` and fill in your values. GitHub Actions does not read this file.

```bash
npm run check-slack   # sends a test message to check the credentials
npm run local         # dry run with the "opened" example event
npm run local -- test/fixtures/pull_request_review.approved.json
npm run local -- test/fixtures/pull_request.merged.json --send   # really posts
```

| File | Purpose |
|------|---------|
| `action.yml` | Action inputs, outputs and entry point |
| `src/index.ts` | Reads the inputs and runs the steps |
| `src/context.ts` | Turns the GitHub event into pull request information |
| `src/events.ts` | Applies the `events` filter |
| `src/message.ts` | Builds the Slack message |
| `src/slack.ts` | Sends the message and explains Slack errors |

## License

[MIT](LICENSE)
