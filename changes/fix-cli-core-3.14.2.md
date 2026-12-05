### Fixed

- **`conversations rebuild` stops before its time limit and says what is left, instead of failing at it.** A first
  rebuild of a large store could run for minutes and then exit 9 (`command.timed-out`) after its work was saved, and
  neither `--timeout`, Ctrl-C nor SIGTERM acted until it ended. It now stops between chats and batches, answers with
  `left`, and the next run goes on.
- **On cli-core 3.14.2 and cli-base 3.2.9.** The shared commands and the note's fields match tg, max, wa and drive
  again. `mcp add` and `mcp config` name the stable Node link and the package's pnpm link, so an entry survives a Node
  or package upgrade: run `slk <profile> mcp add <client>` once to rewrite it. A write through the `api` group refuses
  `SLACK_TOKEN` when the computer has several profiles, since the variable signs in whichever profile runs.
