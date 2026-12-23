### Fixed

- **Archiving a channel no longer lets `store clear --left` delete its history.** `chats list` marked every chat Slack
  did not list as one you left: an archived channel, and a channel known only from `import` or read without joining it.
  Now a list marks no chat as left; `chats leave` still does. The next `chats list` takes the mark off archived channels
  you are still in. A channel you never joined and that an earlier version marked keeps the mark, so look at
  `store clear --left --dry-run` before you clear.
