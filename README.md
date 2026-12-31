# DSH Session Usage

English | [简体中文](README.zh-CN.md)

A small, local-first DeepSeek Harness (DSH) plugin that shows how many tokens a conversation used, including every subagent it spawned, grouped by provider and model.

<img src="docs/session-usage.png" width="536" alt="Session usage panel showing 1.4M tokens in total: 880K for the main agent and 520K for subagents, with per-model input, output, total and share." />

*Illustration with fictional data. The two `nova-flash` rows are labelled `north` and `west` because they come from different providers.*

## Features

- **One quiet reading.** Replaces the built-in usage pill under the composer with a session-wide token total.
- **Click for the breakdown.** A compact dialog shows the main-agent and subagent subtotals plus input, output, total and share for each model.
- **Subagents included.** Recursively aggregates every local subagent in the session tree.
- **Provider-aware.** Usage is grouped by provider and model. The provider is shown only when the same model name appears more than once.
- **Real recorded usage.** Reads `assistant/message` usage from DSH's session log instead of estimating from text length.
- **Native integration.** Uses DSH's own composer slot, theme variables, portal and keyboard conventions. No DSH files are patched.

## Installation

### From GitHub

Open **Plugins → Add plugin** in DSH Desktop or Web, enter the Git address below, then install and enable **Session usage**:

```text
github:heriec/dsh-session-usage
```

Or with the DSH CLI:

```sh
dsh plugin --profile <profile> add github:heriec/dsh-session-usage
```

`<profile>` is the DSH profile to install into (for example `web` or `desktop`). The repository ships the built `dist/index.js` and `dist/client.js`, so no build step is needed for a GitHub install.

### From source

```sh
git clone https://github.com/heriec/dsh-session-usage.git
cd dsh-session-usage
pnpm install --frozen-lockfile
pnpm build
```

Then choose **Plugins → Add plugin → local directory** and select the repository root, not `dist/`. Run `pnpm build` again after changing source files.

## Usage

Click the token reading under the composer to open the usage dialog. Click outside the dialog or press <kbd>Esc</kbd> to close it. The pill and the dialog both update after new model calls, including calls made by subagents.

The dialog shows:

- the total for the whole session tree;
- the main-agent and subagent subtotals;
- a share bar and a table per provider/model: input, output, total and share.

When a model name is unique, only the model is shown. When several providers use the same model name, each row gets its provider under the model name. A missing provider is grouped separately and shown as **Unknown provider**.

The plugin replaces DSH's built-in `usage` entry in the composer dock while enabled. Disable it in Plugins to restore the native entry. Do not enable another plugin that overrides the same `usage` slot entry at the same time.

## Accounting

Usage is summed from recorded `assistant/message.usage` events in the current session and its descendant subagents.

- **Subagents:** discovered recursively through DSH's subagent catalog and deduplicated by session id.
- **Forks:** events before a session's inheritance boundary are ignored, so copied parent history is not counted again.
- **Input:** uncached input plus cache reads and cache writes. **Output:** the recorded output count; reasoning tokens are already part of it.
- **Provider/model:** rows are merged only when both provider and model are identical.
- **Incomplete data:** unreadable branches, external subagents and inconsistent usage records set an incomplete flag. The total is marked with `*` and only recorded data is shown.
- **Display rounding:** K and M suffixes are rounded for display; the underlying sums are integers.

This is a usage meter, not a bill. It does not apply provider prices, show remaining balance or report context-window occupancy.

## Privacy

- Everything runs locally inside DSH. The plugin does not make network requests, collect analytics or read API keys.
- The client only talks to the local DSH owner connection over loopback and only reads usage aggregates.
- The plugin does not modify DSH itself or rewrite recorded usage.

## Compatibility

- Tested with DSH **0.4.0-rc.2**. The package declares `engines.dsh: "^0.4.0-rc.2"`.
- Uses DSH's Client slot API (`conversation.composer.dock`, `id: usage`). A future DSH release may rename slots or change priorities; update the plugin if that happens.
- External subagents are not included in the totals; they mark the result as incomplete.

## Development

Requires Node.js 24 and pnpm 10.

```sh
pnpm install --frozen-lockfile
pnpm check       # type-check, build, tests and syntax checks
pnpm build       # rebuild dist/index.js and dist/client.js
```

`dist/` is committed because DSH installs the repository directly from GitHub. Run `pnpm build` and commit the result whenever source files change.

```text
src/host/       Usage accounting, session projection and RPC handler
src/client/     React components, dialog hook, formatting and styles
src/shared/     Shared types and the RPC channel name
tests/          Unit, integration and loader tests
docs/           Architecture notes and the example image
scripts/        esbuild build script
```

See [docs/architecture.md](docs/architecture.md) for the module layout and data flow. Contributions are welcome; please open an issue or pull request. See [CONTRIBUTING.md](CONTRIBUTING.md) for the short workflow.

## License

[MIT](LICENSE) © heriec
