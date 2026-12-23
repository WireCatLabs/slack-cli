### Fixed

- **`messages sync` no longer takes a deleted message at the end of a page for the chat's start.** It called the history
  complete while older messages were still unread.
- **`inbox` finds new replies to threads behind up to 999 newer messages of the channel**, not 100, and says so when a
  channel holds more than that.
- **A delete of several messages, or `reactions remove`, that stops part way names what already went**, in the message and
  in `error.details` (`deleted`, `removed`).
- **A file message Slack shows late is kept once in the local copy.** Its stand-in was saved as a second message. A
  delete by a file's id is refused; it used to answer as done with the message still in Slack.
- **`chats list` works in a workspace of thousands of people.** `slk` reads the directory in larger pages, and only
  until it has the names it needs.
- **An outage while a person is looked up is reported as one**, not as `not_found`. So are two people of one name.
