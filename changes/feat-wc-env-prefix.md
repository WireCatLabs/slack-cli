### Changed — may break callers

- **Rename `SLACK_*` to `WCSLACK_*`.** From this release slk reads only the `WCSLACK_` names (`WCSLACK_PROFILE`,
  `WCSLACK_TOKEN`, `WCSLACK_CONFIG_DIR`, `WCSLACK_STATE_DIR`, `WCSLACK_CACHE_DIR`, `WCSLACK_READ_ONLY`,
  `WCSLACK_NO_UPDATE_CHECK`, …); the old `SLACK_*` names do nothing. Rename them in your shell profile, scripts, cron
  jobs and systemd units. Schedules saved before keep running. Restart a running `mcp serve` or `mcp server start`.
