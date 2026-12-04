### Added

- **`slk setup` in WireCat Desktop speaks Russian and Spanish.** Every step of the sign-in flow has its Russian and
  Spanish text.

### Fixed

- **The setup steps say where the token is.** After installing, click your app's name in the list at
  api.slack.com/apps, then **OAuth & Permissions** under **Features** in its left menu, and copy the **User OAuth
  Token** (`xoxp-`), which reads and writes as you, direct messages included. A page with only an access token and a
  refresh token means token rotation is on: make a new app from the setup link. A new section, "Other ways to sign
  in", says why `slk` refuses a bot token and a browser session token (`xoxc-`), and what **Request to install**
  means. A page titled **Installed apps** is the workspace's list, not yours: click **Build** at the top.
  `session start` prints the same steps.
- **On cli-core 3.12.12.** The shared commands and the note's fields match tg, max, wa and drive again.
