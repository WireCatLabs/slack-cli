# Changelog

Notable changes to `@wirecat/slack-cli`. One section per version, newest first.

## 0.12.0 — 14.12.2026

### Changed — may break callers

- **A locked or unreachable keyring is its own error, never "not signed in"** (cli-core 3.22.0, cli-base 3.8.0). The
  command fails with `provider_unavailable` and reason `credentials.unreachable` (exit 12) and asks to unlock the
  keyring. It was `configuration_error` with `keyring.unreachable` (exit 3). Watch for: a script that matched the old
  reason or exit 3 must match the new ones.

## 0.11.0 — 10.12.2026

### Added

- **`slk contacts list kind:`** (cli-core 3.20.6): what a contact is, `person`, `bot`, `service` or `organization`;
  `-kind:person` lists all the others.

### Changed — may break callers

- **`slk mcp add` no longer needs `--allow-writes`** (cli-core 3.20.0): it installs a profile that may write without
  it and says how many of its tools may write. The flag is still accepted.

### Fixed

- **Contacts and `search all`'s person lane find the people of direct messages.** A DM's id is `D…` and its
  person's `U…`, and neither a sync nor `watch` recorded who the DM is with, so no DM partner was found after a sync.
  Every DM now carries its person, and the store records them as its member.
- **`slack import` no longer makes the owner a contact of their own.** It wrote both members of each DM from the
  export, the owner included, so a search for the owner's name found the owner as a contact. A DM an earlier import
  stored keeps its members, and contacts leave the owner out of it.
- **cli-core 3.20.9** (from 3.19.2). The shared store moves to version 92: every other WireCat CLI that opens it
  needs a version that speaks it (`<cli> upgrade`).

## 0.10.1 — 09.12.2026

### Fixed

- **`serve` no longer keeps one CPU core busy.** Its upkeep rescanned every source's words for typo correction again
  and again on a large store; it now resumes where it stopped. Built on @wirecat/cli-core 3.19.2 (was 3.19.0).

## 0.10.0 — 09.12.2026

### Changed — may break callers

- **Rename `SLACK_*` to `WCSLACK_*`.** From this release slk reads only the `WCSLACK_` names (`WCSLACK_PROFILE`,
  `WCSLACK_TOKEN`, `WCSLACK_CONFIG_DIR`, `WCSLACK_STATE_DIR`, `WCSLACK_CACHE_DIR`, `WCSLACK_READ_ONLY`,
  `WCSLACK_NO_UPDATE_CHECK`, …); the old `SLACK_*` names do nothing. Rename them in your shell profile, scripts, cron
  jobs and systemd units. Schedules saved before keep running. Restart a running `mcp serve` or `mcp server start`.

### Fixed

- **An agent is no longer offered a delete it can never run.** `messages delete` and the raw `api` deletes (`api chat
  delete`, `api files delete` and the 20 other operations that cannot be undone) are kept off MCP: `slk_tools_search`
  does not list them, and a call answers that the owner runs them in a terminal. They still run on the command line.
- **An MCP call answers as the same command in a terminal** (cli-core 3.19.0): the same refusals with the owner's fix
  line, MCP field names in errors, and option defaults in the tool schemas.

## 0.9.0 — 08.12.2026

### Changed — may break callers

- **`readonly` stops only a change in Slack.** What changes only this computer, such as a download, tags or
  `import`, runs through `slk_read` over MCP; `slk_write` refuses it and names `slk_read`. `import` now runs under
  `permissions.store.import: readonly` as under `ask`: with `--yes` in a terminal, at once over MCP; `deny` still
  refuses it ([usage](docs/usage.md)).

## 0.8.6 — 08.12.2026

### Fixed

- **Built on @wirecat/cli-core 3.17.5 and @wirecat/cli-base 3.3.2 (were 3.15.5 and 3.2.9).** Search by meaning uses
  `embeddinggemma-gpu` by default: the same EmbeddingGemma model through llama.cpp, 3-5x faster where a GPU answers,
  and a store moves to it a part per sync. Every WireCat tool that shares the store must be on this core, or it
  embeds the old vectors again. No console window flashes on Windows when a tool starts a program or a schedule
  runs. `mcp add hermes` adds the profile's MCP server to Hermes Agent. Mentions are linked again on Node 22.16.
- **A refused write names the line that allows it.** A permission level, a write switch or the read-only lock now
  refuses with the reason `permission.level`, `permission.ceiling` or `permission.read-only-lock` and the command the
  owner runs, with the real profile. A caller that matched the old refusal text sees new words.

## 0.8.5 — 06.12.2026

### Fixed

- **On cli-core 3.15.5, a messages sync makes what it saved findable by meaning.** `slk <profile> messages sync`
  builds the changed chats' conversations and embeds them after the fetch, until its deadline, so new messages need no
  separate `conversations rebuild` (`--no-catch-up` skips it). Without the meaning model it still answers complete and
  names `models download <model>`. `conversations rebuild` and `messages sync` answer `meta.complete: false` while
  messages or chats are left without a vector, instead of stopping early, and `next` is the same command.

## 0.8.4 — 06.12.2026

### Added

- **`slk <profile> import <path>`** loads a Slack workspace export, the zip or its unzipped folder, into the
  profile's local store, keyed as a sync keys chats and messages: a second import or a later sync adds no copies, and
  what the store already holds is left as it is. Threads, reactions and file details come along; files are named,
  never downloaded, and a file link loses the token an export puts in it. Joins, topic changes and renames become chat
  events, and bot messages stay marked as bots. DMs, group DMs and private channels the owner is not in are skipped.
  An export of another workspace is refused. `--dry-run` counts what it would add and skip. Writing asks for `--yes`
  (`permissions.store.import`, `ask` by default).

### Fixed

- **On cli-core 3.15.0.** A message's sender name no longer renames a person the people list named. `search all`
  gains a `code` lane for code hosts' synced pull requests; Slack holds none, so slk's answers do not change.

## 0.8.3 — 05.12.2026

### Fixed

- **Direct messages are found by meaning.** `slk conversations rebuild` and `conversations search --refresh` built
  only group chats unless a chat was named with `--chat`, so a direct message never got vectors. On cli-core 3.14.6
  they are built after the group chats, within the same `--max-chats` limit; channels are still built only when named.
  Cancelled calendar events, people and meeting transcripts in the shared store are also found by meaning.

## 0.8.2 — 05.12.2026

### Added

- **`slk setup` in WireCat Desktop speaks Russian and Spanish.** Every step of the sign-in flow has its Russian and
  Spanish text.

### Fixed

- **The setup steps say where the token is.** After installing, click your app's name in the list at
  api.slack.com/apps, then **OAuth & Permissions** under **Features** in its left menu, and copy the **User OAuth
  Token** (`xoxp-`), which reads and writes as you, direct messages included. A page with only an access token and a
  refresh token means token rotation is on: make a new app from the setup link. A new section, "Other ways to sign
  in", says why `slk` refuses a bot token and a browser session token (`xoxc-`), and what **Request to install**
  means. A page titled **Installed apps** is the workspace's list, not yours: click **Build** at the top.
  `session start` prints the same steps.
- **`conversations rebuild` stops before its time limit and says what is left, instead of failing at it.** A first
  rebuild of a large store could run for minutes and then exit 9 (`command.timed-out`) after its work was saved, and
  neither `--timeout`, Ctrl-C nor SIGTERM acted until it ended. It now stops between chats and batches, answers with
  `left`, and the next run goes on.
- **On cli-core 3.14.2 and cli-base 3.2.9.** The shared commands and the note's fields match tg, max, wa and drive
  again. `mcp add` and `mcp config` name the stable Node link and the package's pnpm link, so an entry survives a Node
  or package upgrade: run `slk <profile> mcp add <client>` once to rewrite it. A write through the `api` group refuses
  `SLACK_TOKEN` when the computer has several profiles, since the variable signs in whichever profile runs.

## 0.8.1 — 03.12.2026

### Fixed

- **Times show in your own time zone, with the offset** (cli-core 3.9.0). Text and `--compact` rows print
  `2026-06-10 14:33 +02:00` in place of a UTC time with no mark, or `06-10 12:33` with no year. A `--json` answer
  keeps every UTC field and adds `<field>_local` beside it, with the zone in `meta.timezone`.
- **A shorter first `--help` screen and `commands` list** (cli-core 3.9.0): `--help` points agents to `slk skill
  show` first, and a long `commands` list or group `--help` prints an index of its groups.
- **`slk session start --help` fits its size cap.** The guide points to step 2 of the README's
  [sign-in section](README.md#sign-in-with-your-own-slack-app) for the app link, which carries the whole manifest,
  in place of printing that 1.4 KB link. `slk setup` and WireCat Desktop still give the link itself.
- **The admin API reference is split in three parts** (cli-base 3.2.1): `slk skill show api-admin-1`, `api-admin-2`
  and `api-admin-3`.
- **The skill's description sends every read and search to `wcat search all`**, even when the question names Slack;
  `slk`'s own search and reads are the fallback when wcat is not installed. In a test, an agent picked a skill by its
  description and never tried wcat.
- **A shorter agent skill.** `skill show` prints the core, the typical flow and the common mistakes in 3.8 KB (was
  9.2 KB); reading, writing and sign-in are in `slk skill show reading`, `writing` and `setup`. It says to search
  with `wcat search all` first and to use `slk`'s own search when wcat is not installed, or for what wcat lacks.
- **`slk --help` lists what you can do** with slk, in seven lines.

## 0.8.0 — 30.11.2026

### Added

- **`search all --quick`** finds words and word starts only, for typing as you go: no meaning, no typo fixes, and it
  writes nothing. Built on @wirecat/cli-core 3.6.0 and @wirecat/cli-base 3.1.4 (were 3.4.1 and 2.1.0).

### Fixed

- **A search never writes to the local store**, so a store this CLI may not write is searched too. A command that
  writes indexes what it stored when it closes the store.
- **`session end` after `session start --credential-storage file` deletes `credentials.json`** when it held the last
  sign-in. It was left behind as `{}`. A file that still holds another profile's sign-in is kept.
- **The release checks keep passing after 2026-12-11.** cli-base 2.x's audit named shared differences due on
  2026-11-27, which cli-base 3.1.4 has reviewed.

## 0.7.0 — 30.11.2026

### Added

- **`slk <profile> messages sync --query <query>`** saves what Slack's search finds for a query, the way the search
  saved it before.

### Fixed

- **A contacts or people search of one or two letters finds names** (cli-core 3.3.0, was 3.2.0). Before, such a
  query was refused. Now it matches the start of any word of a name, a username or an alias, in any case: `an` finds
  `Anna` and `Ivan Andreev`, not `Svetlana`. Three letters or more still match anywhere.
- **A bot's message is never a question waiting for your answer.** `review --unanswered`, the task rules and chat
  stats now skip messages from bots, also when they read them from the store. Tasks opened for a bot's message before
  stay open; close them by hand.
- **slk's MCP server and help name only slk.** The instructions an agent gets start a text search with
  `search messages` and no longer send it to `search all`, to wcat's mail search or to `wcat facts add`.
- **`search all` reads less of a large store**, so a warm search is a little faster. Results are the same. Details in
  [cli-core's changelog](https://github.com/WireCatLabs/cli-core/blob/main/CHANGELOG.md).
- **A search no longer writes to the local copy** (cli-core 3.4.1). `search messages` and `search all` saved what
  Slack's search found. Now a hit the copy lacks comes first, tagged `· server` on its line (`found_in: "server"` in
  `--json`), and is not kept. The answer names the command that saves it.

### Security

- **Search by meaning no longer lets ONNX Runtime report to Microsoft** (cli-core 3.4.0, was 3.3.0). Microsoft's ONNX
  Runtime runs the meaning models once `slk models download` placed it. Its usage telemetry is on by default: on Linux
  and macOS it kept a device id and an event queue in `~/.cache/Microsoft/DeveloperTools/.onnxruntime/` (macOS:
  `~/Library/Application Support/Microsoft/DeveloperTools/.onnxruntime/`) and sent usage events to Microsoft. slk now
  turns it off before the runtime loads. A folder written before this release stays until you delete it. Measured
  before and after in
  [cli-testing](https://github.com/WireCatLabs/cli-testing/blob/main/performance/search/onnx-telemetry/README.md).

## 0.6.0 — 29.11.2026

### Added

- **An agent gets shorter answers from slk over MCP** (cli-core 3.2.0, was 3.0.0). `slk_tools_search` returns at most
  5 commands, full arguments only for the first two and no answer schema (the exact name with `schema: true` gives
  it). `availability` shows only on a command that is refused or asks first. A listing with no query names the upkeep
  commands and `api *` once per group. Records an agent reads over MCP leave out empty fields (`null`, `[]`, `{}`).
  The terminal, `--json` and `--full` are unchanged. Details in
  [cli-core's changelog](https://github.com/WireCatLabs/cli-core/blob/main/CHANGELOG.md).

## 0.5.0 — 28.11.2026

### Added

- **WireCat Desktop reads what it needs for slk from slk itself.** The manifest (`slk --wcat-describe`) now names the
  MCP server's port (8755) and the way to sign in (the User OAuth Token, typed on stdin). Desktop's own list stays
  only as a fallback. From cli-base 1.2.0 (was 1.0.0).

### Fixed

- **The docs say what an agent may change over MCP, and how to stop it.** Settings list the write keys and their
  `ask` default, and show `permissions.messages.send deny` and `mcp serve --permission`. Use it covers the inbox,
  threads, search and replies; troubleshooting adds the Slack errors (a bot token, admin approval,
  `chat.not-joined`, `missing` in the inbox).
- **slack's package is smaller: it no longer carries its own copy of cli-core.** Built on @wirecat/cli-core 3.0.0
  and @wirecat/cli-base 2.1.0. Needed for the WireCat store version 79 (memo became wcat).

## 0.4.0 — 27.11.2026

### Changed — may break callers

- **cli-core 2.0.0 (store version 78).** Every WireCat CLI moves to cli-core 2.0 on the same day, because they share
  one store. Once a 2.0 build opens the store, a 1.x build of any WireCat CLI refuses it, so update all of them
  together. In JSON output an agent is now `"agent"` (`agent:<id>`) where it was `"bot"`, and a sender bot is
  `bot:<id>` where it was `sender-bot:<id>`. A copy of the store is made before the upgrade.
- **`slk account list` is gone: use `slk session list`**, which lists the same profiles and their signed-in accounts.
  cli-core removed the shared messenger `account list`. The first help screen points at `slk session list`.
- **`session list` and `session status` are no longer MCP tools.** The MCP server already names every profile, and
  whether it is signed in, in each tool's `profile` field.

### Fixed

- **`messages sync` no longer misses a reply sent while it reads a long history.** The next sync asks for thread
  replies from the time before that history was read. Which threads a sync reads again is now cli-core's shared step,
  so it works the same in every WireCat messenger. [DESIGN.md](docs/dev/DESIGN.md) has the details.

## 0.3.0 — 25.11.2026

### Added

- **`inbox` shows new replies in the threads you follow.** Slack counts a thread you started, replied to or were
  mentioned in as followed, and keeps where you read it to. A channel's unread messages now include the replies after
  that point, each with `threadRootId`, and they count as meant for you, so a channel you do not follow shows too.
  Threads started within `thread_window_days` (14 by default), among the channel's newest 100 messages, are looked
  at; thread replies in DMs are not read yet. When time runs out, `missing` says how many threads were not read.

### Changed — may break callers

- **Built on cli-core 1.0.0 and cli-base 1.0.0.** The generated API files read their types from
  `@wirecat/cli-base/codegen/runtime`. Store version 73 comes with cli-core 1.0: once a 1.0 tool opens the store, a 0.x
  tool refuses it, so upgrade every WireCat CLI together. `store migrate` refuses to run without a rollback copy;
  `--no-backup` migrates anyway.

## 0.2.0 — 25.11.2026

### Added

- **`inbox` counts a mention of a user group you are in.** A channel you do not follow now shows when a message after
  your last read names a group of yours, such as `@devs`. Slack's group list is asked once a run, and only when a
  message names a group; a workspace that refuses it is named in `missing`.

### Fixed

- **`inbox` no longer stops at the DM with Slackbot.** Slack lists that DM but answers `channel_not_found` when asked
  about it; inbox now skips it and counts the other chats.
- **`inbox` reads a channel you have never opened.** Slack gives such a channel a zero last-read mark and then refuses
  that mark back, so inbox stopped there; it now counts the channel from its newest message.
- **The agent skill and the docs title name `slk`.** The skill asked agents for a `slack` binary, which the package
  does not install.

## 0.1.0 — 24.11.2026

### Added

- Started from `@wirecat/cli-template` 0.32.0.
- **`slk inbox` covers channels.** Name the channels whose every message matters with
  `slk <profile> config set inbox_channels "#general, #dev"`, or count them all with `inbox_all_channels true`. Any
  other channel shows up only when a message after your last read mentions you, or says @here, @channel or
  @everyone. Slack gives a channel no unread count, so inbox reads what came after your last read, for 15 seconds at
  most, and `missing` names what it did not reach and why.
- **History and conversation reads go at Slack's 50 a minute.** `conversations.history`, `.info`, `.replies` and
  `users.conversations` keep a pace of their own, apart from the 20 a minute of the other methods, as Slack's
  [rate limit tiers](https://docs.slack.dev/apis/web-api/rate-limits/) allow.
- **`slk personal inbox`: the DMs with unread messages, and their newest ones.** Slack gives unread counts for DMs
  only, one `conversations.info` call each, so `inbox` asks up to 40 DMs and group DMs a run, and `missing` says how
  many it counted and that channels were not. `chats list` stays one cheap list. `inbox --new` and `review` see these
  chats' last message times, so they now find new DM messages too.
- **Read Slack with the messenger commands.** `slk <profile> chats list|show|events`, `chats members list`,
  `contacts list|show`, `messages list|show|context|download` and `search` work as in every WireCat messenger CLI.
  A DM is a dialog, every channel and group DM a group, with `slack_kind` and `slack_shared` (Slack Connect) beside
  it. Message text is plain, with names for `<@U…>` and `<#C…>`; mentions are user ids; reactions keep who reacted.
  Bot messages are marked, and service messages (joins, renames, topics) are chat events, not messages.
- **Threads:** `slk <profile> messages list <chat> topic:<root ts>` reads one thread, root first. A reply sent also
  to the channel is kept once.
- **`slk <profile> messages sync`** saves a chat's history for search, with the new replies of threads it pages
  through and of threads up to `thread_window_days` (14 by default) old, through cli-core's `threadReplies`. A
  message Slack stops showing is never marked deleted.
- **`slk <profile> setup`** signs in step by step, with the same token checks as `session start`.
- **Files** download from `files.slack.com` only, with the token in the header.
- **Write to Slack with the messenger commands.** `messages send|edit|delete|pin|unpin|link`, `reactions add|remove`
  and `chats mark-read|join|leave`. Text is sent as typed; `--md` turns Markdown into Slack's mrkdwn. `--reply-to`
  answers in the thread, and `--file` uploads through Slack's external upload. A write with no answer is reported as
  unknown and never sent twice; a repeat with its `--operation-id` finds the copy Slack kept. A message to a person
  with no DM yet opens one. Slack's refusals carry a reason of their own, such as `message.not-yours` and
  `chat.not-joined`, with Slack's code in `details.slack_error`.
- **The `api` group answers by the messenger's keys.** A deny on `messages` stops `api conversations history`,
  `replies`, the searches, files, pins, stars and reactions lists too, and those keep `messages list`'s level instead
  of asking; an `api` write still asks. A refusal Slack sends with HTTP 200 is the run's error. An agent never runs an `api` delete, and its
  `messages delete` is refused as a permission. A profile never signed in is named as unknown with the profiles here,
  even when the keyring cannot be read.
- **`reactions add` takes the emoji itself** (`👍`, `👍🏽`) as well as Slack's name for it (`thumbsup`,
  `thumbsup::skin-tone-4`).
- **`slk <profile> messages send --reply-to <ts> --also-to-channel`** shows a thread reply in the channel too,
  as Slack's "Also send to #channel".
- **`search messages` and `search all` ask Slack's own search too.** They read `search.messages` and the local
  copy at once, so a message is found before any sync, with its chat's name. `--backend server` or `archive` asks
  one of them; `chat:` narrows it with Slack's `in:`. It needs the `search:read` scope, which the app manifest
  already asks for.
- **`config show` lists `thread_window_days`** with its default, 14, and what it does.
- **`setup` and the README link to Slack's app creation with the manifest filled in.** One click opens
  **Create New App** with slk's scopes; pasting `docs/slack-app-manifest.json` by hand still works.
- **Sign in with your own Slack app: `slk <profile> session start`.** Make an app in your workspace from
  [the manifest](docs/slack-app-manifest.json), install it, and paste its User OAuth Token (`xoxp-`) at the hidden
  prompt or on stdin. slack checks it with Slack's `auth.test` and keeps it in the system keyring, with the
  workspace and the person it belongs to. A bot token (`xoxb-`) and a rotating one (`xoxe.`) are refused before
  anything is sent: slack reads as you, and cannot renew a token that lasts 12 hours. `session status --check`,
  `session list` and `session end` work as in every WireCat CLI.
- **`slk doctor --online` asks Slack whose each saved token is,** every profile signed in here under its own name.
- **`slk <profile> api` reaches Slack's Web API,** one command per method, grouped by Slack's first word:
  `slk <profile> api conversations history --channel <id>`, `slk <profile> api chat post-message --body …`.
  The token goes in the `Authorization: Bearer` header only. Writes go as JSON. `--all` reads every page of the
  methods Slack pages by cursor, and of `files list` by page. A method also asks for the key of the messenger
  command that does the same thing: `messages.delete` for `chat delete`, `messages.edit` for `chat update`,
  `messages.send` for `chat post-message`, `chats.leave` for `conversations leave`, `chats.archive` for
  `conversations archive`, `messages.unpin` for `pins remove`, `reactions.remove` for `reactions remove`. Any other
  delete asks for `slack.delete`. Eleven GETs that send, share or publish (`views publish`, `files remote-share` …)
  count as writes: a read-only profile refuses them, and they are never sent twice. The 15 methods that take only a
  form and the four that answer with a token or a secret link are left out, each with its reason in `slk api show`
  and [API coverage](docs/dev/API_COVERAGE.md).

### Changed — may break callers

- **Commands Slack cannot do are gone from help, the commands page and MCP.** `chats links show|reset`,
  `chats requests`, `chats admins`, `chats folders`, `account sessions`, `contacts block|unblock` and
  `messages forward` refused when typed; cli-core 0.730.0 now hides them and the groups left empty.
- **The command is `slk`, with `wcat-slk` beside it**, not `slack`: Slack's own developer CLI installs as `slack`.
  The MCP tools are `slk_read`, `slk_write` and `slk_tools_search`.

### Fixed

- **`messages list --after` and `messages context` in a busy chat read a few pages, not every message since.** The
  window after the point is halved while it holds too many to read, so 50,000 messages in a day cost 10 calls, not
  51.
- **A missing scope carries the shared reason `oauth.scope-missing`**, so a refused server search says what to add.
- **`slk session start` prints its steps with headings, and the app's long link as one short link** in a terminal
  that shows links (GNOME Terminal, iTerm2, kitty, WezTerm, Windows Terminal, VS Code; `FORCE_HYPERLINK=1`
  for another). Elsewhere it prints the full address beside the words.
- **Signing in no longer needs help.** `slk session start` prints the steps to the token before it asks: why an app of
  your own, the link that makes it, where **Install to Workspace** and the **User OAuth Token** (`xoxp-…`) are, and
  what to do when only an administrator may install apps. `slk <profile> setup`, WireCat Desktop and the README show
  the same steps.
- **The sign-in ask names `slk`.** It said the manifest "slack" gives.
- **`slk inbox` answers within a command's 30 seconds**: it asks DMs for 20 seconds at most, then says how many it
  counted, where 40 DMs at Slack's pace took two minutes and the command timed out with nothing.
- **A server search stops when cli-core's bound ends it.** `search.messages` calls take the search's own stop
  signal, so a slow search no longer spends Slack's pace after its answer is given.
- **The agent skill names `slk help`.** It said `slack help`.
- **A stopped `messages sync` keeps the thread replies it read.** Replies come one thread at a time, and cli-core
  0.733.0 saves each thread as it arrives, so a sync killed in a chat with many threads loses at most the thread it was
  reading.
