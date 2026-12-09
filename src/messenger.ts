import { CliError } from "@wirecat/cli-base"
import {
  environmentOf,
  type Messenger,
  openAppStore,
  ProfileTokenStore,
  type ProviderEntry,
  recalledAccount,
  rememberAccount,
} from "@wirecat/cli-core"
import type { Command } from "commander"
import { configuration, type SlackSettings, THREAD_WINDOW_DAYS } from "./config.js"
import { PACE, type ServiceEnvironment, slackFor, tokenFromEnvironment, tokenOf } from "./context.js"
import { IDENTITY, PROVIDER, SERVICE, SKILL } from "./identity.js"
import { HISTORY_MOST, slackAdapter } from "./slack/adapter.js"
import type { SlackClient } from "./slack/client.js"
import { selfOf } from "./slack/map.js"
import { whoAmI } from "./slack/tokens.js"

export { importSlackExport } from "./slack/import.js"
export { PROVIDER }

/** What every other WireCat CLI's search reads to know a `slack` account holds messages. */
export const PROVIDER_ENTRY: ProviderEntry = {
  name: PROVIDER,
  kind: "messages",
  aliases: [],
  command: IDENTITY.command,
  opens: { chat: "messages list", message: "messages show", contact: "contacts show" },
}

const tokensOf = (env: NodeJS.ProcessEnv, keyring?: ConstructorParameters<typeof ProfileTokenStore>[0]["keyring"]) =>
  new ProfileTokenStore({ app: IDENTITY, env, keyring })

/**
 * Whose token this is. `session start` checked a saved token and remembered its account; one from WCSLACK_TOKEN never
 * went through it, so it is asked of `auth.test` every run, remembered, and refused when the profile already holds
 * another person's or workspace's messages.
 */
const accountOf = async (command: Command, slack: SlackClient, profile: string, env: NodeJS.ProcessEnv) => {
  const remembered = recalledAccount(IDENTITY, PROVIDER, profile, env)?.account
  if (remembered && !tokenFromEnvironment(command)) return remembered
  const { id } = await whoAmI(slack)
  if (remembered && remembered !== id)
    throw new CliError(
      "validation_error",
      `${IDENTITY.envPrefix}_TOKEN belongs to ${id}, not to ${remembered}, whose messages profile ${profile} holds; use another profile`,
    )
  if (!remembered) rememberAccount(IDENTITY, profile, id, env)
  return id
}

/**
 * Slack for cli-core's shared commands. What Slack has no primitive for is turned off or listed in `never`, so its
 * command is hidden; what comes with the write slice is in `lacks`.
 */
export const SLACK: Messenger = {
  app: IDENTITY,
  provider: PROVIDER,
  name: SERVICE,
  resolveSettings: configuration.resolveSettings,
  // Read without the keyring, which a listing of profiles must not open: `session start` remembers the account, and a
  // token from WCSLACK_TOKEN signs every profile in.
  profileState: (profile, env) =>
    env[`${IDENTITY.envPrefix}_TOKEN`] || recalledAccount(IDENTITY, PROVIDER, profile, env) !== undefined
      ? "signed-in"
      : "signed-out",
  history: "server",
  // search.messages searches every conversation the person can see, with `in:` for one of them.
  serverSearch: true,
  // A message id is `ts`, seconds with microseconds: not a whole number, so held stretches are keyed by time. Slack
  // recommends 200 a page and takes at most 999 (https://docs.slack.dev/reference/methods/conversations.history/).
  fetching: { page: 200, maxPageSize: HISTORY_MOST, pause: "1s", maxPages: 10, orderBy: "time" },
  // One adapter call can be several Slack calls, so the pace is kept per Slack call, in the client, and off here.
  pace: { perMinute: 0, burst: PACE.burst },
  chatArgument: "a chat: #channel name, a person's name for a DM, or its Slack id (C…, D…, G…)",
  partnerOf: (chat) =>
    chat.kind === "dialog" && typeof chat.providerMetadata?.slack_user === "string"
      ? chat.providerMetadata.slack_user
      : undefined,
  skill: SKILL,
  accountRemoval: {
    signOut: async (profile, { env, keyring }) => {
      const removed = tokensOf(env, keyring).remove(profile)
      return { revoked: null, removed: removed.length ? ["the Slack user token"] : [] }
    },
  },
  // A Slack thread is read as cli-core reads a forum topic: `messages list <chat> topic:<root ts>`. There is no list
  // of threads, so the topics commands and tools stay hidden through `never`.
  topics: true,
  topicShow: false,
  folderOrder: false,
  folderJoin: false,
  inviteLinkCreate: false,
  inviteLinkList: false,
  inviteLinkRevoke: false,
  joinRequestsAll: false,
  joinRequestsByLink: false,
  channelComments: false,
  readsComments: false,
  addsWithHistory: false,
  knowsAccountAge: false,
  silentSends: false,
  sendAs: false,
  scheduledSends: false,
  autoReplies: false,
  deleteForMe: false,
  pollRevote: false,
  pollAnonymous: false,
  never: [
    "topics",
    "topic",
    "markTopicRead",
    "forumState",
    "upgradeForum",
    "enableForum",
    "createTopic",
    "editTopic",
    "orderPinnedTopics",
    "deleteTopic",
    "topicIcons",
    "inspect",
    "transcribe",
    "forward",
    "createPoll",
    "poll",
    "vote",
    "closePoll",
    "pollVoters",
    "buttons",
    "pressButton",
    "orderFolders",
    "joinFolder",
    "createInviteLink",
    "inviteLinks",
    "revokeInviteLink",
    "updateInviteLink",
    "resetInviteLink",
    "joinRequests",
    "answerJoinRequest",
    "answerAllJoinRequests",
    "discussionOf",
    "comments",
    "lookup",
    "importContacts",
    "addContact",
    "removeContact",
    "renameContact",
    "block",
    "unblock",
    "stickerSets",
    "stickers",
    "calls",
    "privacy",
    "updatePrivacy",
    "officialChatStats",
    "sendAsIdentities",
    "savedSender",
    "startBot",
    "botByLink",
    "botApp",
    "addAdmin",
    "removeAdmin",
    "scheduled",
    "cancelScheduled",
    "editScheduled",
    "sendScheduled",
    "deleteChat",
    "clearHistory",
    "markChatUnread",
    "group",
    "sessions",
    "endOtherSessions",
    "folders",
    "createFolder",
    "updateFolder",
    "deleteFolder",
  ],
  lacks: ["createGroup", "updateGroup", "addMembers", "removeMembers", "updateProfile"],
  connect: async (command, base, options = {}) => {
    const token = tokenOf(command)
    const { fetch, signal } = environmentOf<ServiceEnvironment>(command)
    const { profile } = base.settings
    // The messenger commands open the store without a provider entry; written here, every other CLI's search knows
    // that a `slack` account holds messages.
    await openAppStore(base.env, { app: IDENTITY, provider: PROVIDER_ENTRY })
      .then((store) => store.close())
      .catch(() => base.renderer.warn("could not record slack in the local store; other tools' search may skip it"))
    const slack = slackFor(command, token, options.events)
    const account = await accountOf(command, slack, profile, base.env)
    const slackSettings = base.settings as typeof base.settings & Partial<SlackSettings>
    return slackAdapter({
      slack,
      token,
      self: selfOf(account),
      threadWindowDays: slackSettings.threadWindowDays ?? THREAD_WINDOW_DAYS,
      inbox: { channels: slackSettings.inboxChannels ?? [], allChannels: slackSettings.inboxAllChannels === true },
      fetch,
      signal,
      alsoToChannel: command.opts<{ alsoToChannel?: boolean }>().alsoToChannel === true,
    })
  },
}
