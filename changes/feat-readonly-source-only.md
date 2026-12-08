### Changed — may break callers

- **`readonly` stops only a change in Slack.** What changes only this computer, such as a download, tags or
  `import`, runs through `slk_read` over MCP; `slk_write` refuses it and names `slk_read`. `import` now runs under
  `permissions.store.import: readonly` as under `ask`: with `--yes` in a terminal, at once over MCP; `deny` still
  refuses it ([usage](../docs/usage.md)).
