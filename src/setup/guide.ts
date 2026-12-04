import { en } from "./texts.js"

// The app link carries the whole manifest, about 1.4 KB, and would push `session start --help` over its size cap.
export const SETUP_DOCS = "https://github.com/WireCatLabs/slack-cli#sign-in-with-your-own-slack-app"

/**
 * The setup flow's steps as one text for `session start`, so the terminal and WireCat Desktop say the same. It is a
 * setup text's restricted Markdown: cli-core prints it plainly, its links drawn as links where the terminal can.
 */
export const TOKEN_GUIDE = [
  `## How to get the token\n\n${en["app.intro"]}`,
  `## ${en["app.title"]}\n\n${en["app.steps"]}\n\nThe link is in step 2 of [Sign in with your own Slack app](${SETUP_DOCS}).\n\n${en["app.by-hand"]}`,
  `## ${en["install.title"]}\n\n${en["install.steps"]}\n\n${en["install.admin"]}\n\n${en["install.rotation"]}`,
  `## ${en["token.title"]}\n\n${en["token.where"]} ${en["token.bot"]}`,
  `## ${en["other.title"]}\n\n${en["other.body"]}`,
].join("\n\n")
