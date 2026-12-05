### Fixed

- **Direct messages are found by meaning.** `slk conversations rebuild` and `conversations search --refresh` built
  only group chats unless a chat was named with `--chat`, so a direct message never got vectors. On cli-core 3.14.6
  they are built after the group chats, within the same `--max-chats` limit; channels are still built only when named.
  Cancelled calendar events, people and meeting transcripts in the shared store are also found by meaning.
