### Added

- **`slk contacts list kind:`** (cli-core 3.20.6): what a contact is, `person`, `bot`, `service` or `organization`;
  `-kind:person` lists all the others.

### Changed — may break callers

- **`slk mcp add` no longer needs `--allow-writes`** (cli-core 3.20.0): it installs a profile that may write without
  it and says how many of its tools may write. The flag is still accepted.

### Fixed

- **Contacts and `search all`'s person lane find the people of direct messages.** A DM's id is `D…` and its
  person's `U…`, and neither a sync nor `watch` recorded who the DM is with, so no DM partner was found after a sync.
  Every DM now carries its person, and the store records them as its member.
- **`slack import` no longer makes the owner a contact of their own.** It wrote both members of each DM from the
  export, the owner included, so a search for the owner's name found the owner as a contact. A DM an earlier import
  stored keeps its members, and contacts leave the owner out of it.
- **cli-core 3.20.9** (from 3.19.2). The shared store moves to version 92: every other WireCat CLI that opens it
  needs a version that speaks it (`<cli> upgrade`).
