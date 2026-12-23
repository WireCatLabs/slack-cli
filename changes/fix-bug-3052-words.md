### Fixed

- **`slk` no longer drops words that Slack keeps outside a message's text.** A shared message, an integration's
  attachment beside a title, and messages made only of rich text, fields, context, tables or newer blocks came out
  empty or cut, and nothing said so. Their words now follow the text, each once. A block with nothing readable is named
  in `slack_unread_blocks`, and link previews stay out of the text and are counted in `slack_link_previews`. Messages
  already in the local copy get their words when they are synced again.
