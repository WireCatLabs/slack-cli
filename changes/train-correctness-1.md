### Changed — may break callers

- **`slk session end` says when the keyring is locked**, instead of answering that there was no sign-in (cli-core 3.23.0).
  Watch for: a script that runs on after `session end` now gets exit 12 here, not 0.

### Added

- **`slk store compact`** (cli-core 3.22.2) gives the local store's free space back and makes a cold search faster. It
  loses nothing; `--dry-run` says how much it would give back.
- **`slk search all` puts its first 50 messages in a better order** when the model for it is on this computer
  (cli-core 3.22.4). `slk models download mmarco` fetches it, and `--no-rerank` turns it off for one search.

### Fixed

- **`slk search all` shows the answer that comes a few messages after a hit** (cli-core 3.22.10), and finds a document
  edited after the period it records (cli-core 3.22.13, 3.22.14).
- **`slk messages sync` no longer records history as held when saving it failed** (cli-core 3.23.0). The lost page was
  never asked for again.
- **Messages read by time or by thread are kept in the local copy**, as every `slk messages list` is (cli-core 3.23.0).
- **Your own reaction is in the local copy at once** (cli-core 3.23.0). It was there only after the chat was read again.
- **A deleted message leaves nothing it said in the local copy**: its quote, file names, links and reactions stayed
  (cli-core 3.23.0). Deleting a message also works on Node 26.14 (cli-core 3.22.15).
- **A Slack outage is reported as one**, not as a locked keyring (cli-base 3.9.0).
- **`slk store reset`, `restore` and `recover` no longer lose data** when they are stopped half-way or another program
  writes at the same moment (cli-core 3.23.0).
