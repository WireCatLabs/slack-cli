### Changed — may break callers

- **`readonly` stops only a change in Slack.** What changes only this computer, such as a download, tags or
  `import`, runs through `slk_read` over MCP; `slk_write` refuses it and names `slk_read`. `import` still checks
  `permissions.store.import` ([configuration](../docs/configuration.md)).
