### Added

- **`slk <profile> import <path>`** loads a Slack workspace export, the zip or its unzipped folder, into the
  profile's local store, keyed as a sync keys chats and messages: a second import or a later sync adds no copies, and
  what the store already holds is left as it is. Threads, reactions and file details come along; files are named,
  never downloaded, and a file link loses the token an export puts in it. Joins, topic changes and renames become chat
  events, and bot messages stay marked as bots. DMs, group DMs and private channels the owner is not in are skipped.
  An export of another workspace is refused. `--dry-run` counts what it would add and skip. Writing asks for `--yes`
  (`permissions.store.import`, `ask` by default).
