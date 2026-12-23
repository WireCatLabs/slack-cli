### Fixed

- **`slk chats show` names who is in a channel or a group DM**: `members` was `null` for every chat but a DM. A
  channel of more than 200 people still answers `null`; `slk chats members list` pages through them.
- **A send repeated under one operation id in the same run leaves one message.** A repeat from a later
  run already looked for the first message; a repeat inside one run, such as an MCP server's, posted a second one.
