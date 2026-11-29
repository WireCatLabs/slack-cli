### Added

- **`slk <profile> messages sync --query <query>`** saves what Slack's search finds for a query, the way the search
  saved it before.

### Fixed

- **A search no longer writes to the local copy** (cli-core 3.4.1). `search messages` and `search all` saved what
  Slack's search found. Now a hit the copy lacks comes first, tagged `· server` on its line (`found_in: "server"` in
  `--json`), and is not kept. The answer names the command that saves it.
