import { CliError } from "@wirecat/cli-base"
import { annotate } from "@wirecat/cli-base/commands"
import {
  itemOf,
  LOCAL_WRITE,
  levelFor,
  type MessengerContext,
  messengerContext,
  renderAnswer,
  snakeKeys,
} from "@wirecat/cli-core"
import { Command } from "commander"
import { importSlackExport, SLACK } from "../messenger.js"

const PERMISSION = "store.import"

/**
 * `ask` by default, so an unattended run needs --yes. `readonly` asks the same way: unlike cli-core's `store import`,
 * which replaces the store, this one only adds to it and changes nothing in Slack, so it is no change of the source.
 */
const refuseUnpermitted = (context: MessengerContext, yes: boolean) => {
  const { settings } = context
  const { level, key } = levelFor(settings.permissions, PERMISSION)
  const asks = level === "ask" || level === "readonly"
  if (level === "allow" || (asks && (yes || context.agent))) return
  const source = `permissions.${key} is ${level}, from the ${settings.permissionSources[key ?? ""] ?? "default"}`
  if (asks)
    throw new CliError(
      "confirmation_required",
      `import writes into profile ${settings.profile}'s store (${source}) — ` +
        "add --yes, or --dry-run to see the counts",
      { permission: PERMISSION },
    )
  throw new CliError("permission_error", `profile ${settings.profile} does not let ${PERMISSION} write (${source})`, {
    permission: PERMISSION,
  })
}

/** `import` — a Slack workspace export into this profile's own history, as a sync would have saved it. */
export const importCommand = (): Command =>
  annotate(new Command("import"), {
    output: { entity: "slack_import" },
    effects: LOCAL_WRITE,
    examples: ["slk work import ~/Downloads/'Acme Slack export Jan 1 2025 - Dec 1 2026.zip' --yes"],
  })
    .summary("load a Slack workspace export into this profile's local store")
    .description(
      "load a Slack workspace export (the zip from Workspace settings → Import/Export data, or its unzipped folder) " +
        "into this profile's local store, keyed as a sync keys chats and messages: what the store already holds is " +
        "left as it is, so a second import or a later sync adds no copies. Threads, reactions and file details come " +
        "along; files are named, never downloaded, and their links lose any token. Joins, topic changes and the " +
        "like become chat events. DMs and private channels you are not in are skipped. The export must be of the " +
        "profile's workspace. Nothing connects to Slack. Asks for --yes unless permissions.store.import is allow; " +
        "an agent over MCP, with no one to add --yes, goes ahead",
    )
    .argument("<path>", "the export's zip, or the folder it unzips to")
    .option("--dry-run", "count what would be added and skipped; change nothing")
    .action(async function (this: Command, path: string) {
      const context = messengerContext(this, SLACK)
      const dryRun = this.opts<{ dryRun?: boolean }>().dryRun === true
      const yes = this.optsWithGlobals<{ yes?: boolean }>().yes === true
      if (!dryRun) refuseUnpermitted(context, yes)
      const answer = await context.withStore(
        async (store, account) => {
          const counts = await importSlackExport(store, account, path, { write: !dryRun, profile: context.profile })
          return { profile: context.profile, account: account.account, dryRun, ...counts }
        },
        dryRun ? { readOnly: true } : {},
      )
      renderAnswer(this, context, itemOf(snakeKeys(answer)))
    })
