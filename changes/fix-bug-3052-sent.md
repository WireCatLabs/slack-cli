### Fixed

- **A message Slack took is no longer reported as failed.** After a send, an edit or a file, `slk` asked Slack for the
  names in it or read the message back. When Slack refused that call, the command failed with `rate_limited`, "retry
  later", and a repeat posted the message a second time. Now nothing that is asked after a write can fail it.
