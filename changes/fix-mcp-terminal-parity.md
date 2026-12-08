### Fixed

- **An agent is no longer offered a delete it can never run.** `messages delete` and the raw `api` deletes (`api chat
  delete`, `api files delete` and the 20 other operations that cannot be undone) are kept off MCP: `slk_tools_search`
  does not list them, and a call answers that the owner runs them in a terminal. They still run on the command line.
- **An MCP call answers as the same command in a terminal** (cli-core 3.19.0): the same refusals with the owner's fix
  line, MCP field names in errors, and option defaults in the tool schemas.
