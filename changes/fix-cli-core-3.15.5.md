### Fixed

- **On cli-core 3.15.5, a messages sync makes what it saved findable by meaning.** `slk <profile> messages sync`
  builds the changed chats' conversations and embeds them after the fetch, until its deadline, so new messages need no
  separate `conversations rebuild` (`--no-catch-up` skips it). Without the meaning model it still answers complete and
  names `models download <model>`. `conversations rebuild` and `messages sync` answer `meta.complete: false` while
  messages or chats are left without a vector, instead of stopping early, and `next` is the same command.
