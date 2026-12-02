### Fixed

- **Times show in your own time zone, with the offset** (cli-core 3.9.0). Text and `--compact` rows print
  `2026-06-10 14:33 +02:00` in place of a UTC time with no mark, or `06-10 12:33` with no year. A `--json` answer
  keeps every UTC field and adds `<field>_local` beside it, with the zone in `meta.timezone`.
- **A shorter first `--help` screen and `commands` list** (cli-core 3.9.0): `--help` points agents to `slk skill
  show` first, and a long `commands` list or group `--help` prints an index of its groups.
- **`slk session start --help` fits its size cap.** The guide points to step 2 of the README's
  [sign-in section](../README.md#sign-in-with-your-own-slack-app) for the app link, which carries the whole manifest,
  in place of printing that 1.4 KB link. `slk setup` and WireCat Desktop still give the link itself.
- **The admin API reference is split in three parts** (cli-base 3.2.1): `slk skill show api-admin-1`, `api-admin-2`
  and `api-admin-3`.
