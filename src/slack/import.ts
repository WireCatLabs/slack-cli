import { CliError } from "@wirecat/cli-base"
import type { AccountKey, Message, MessageStore } from "@wirecat/cli-core"
import { type ExportedChat, exportFiles, peopleNamed, readSlackExport, type SlackExport } from "./export.js"
import { memberOf, type Self, selfOf } from "./map.js"

const BATCH = 1000

interface Counts {
  chats: { new: number; known: number }
  messages: { new: number; unchanged: number }
  threadReplies: number
  reactions: number
  files: number
  events: number
}

/** The export names no maker, so it has to be the workspace and person the profile is. */
const refuseOtherWorkspace = (exported: SlackExport, self: Self, profile: string) => {
  if (exported.team && exported.team !== self.team)
    throw new CliError(
      "validation_error",
      `this export is of Slack workspace ${exported.team}, and profile ${profile} is ${self.team} — ` +
        "import it into a profile of that workspace",
    )
  if (exported.users.length > 0 && !exported.users.some((one) => one.id === self.user))
    throw new CliError(
      "validation_error",
      `this export's users.json has no ${self.user}, whom profile ${profile} signs in as — ` +
        "import it into a profile of that workspace",
    )
}

/** A person the store already knows keeps the name a sync saved: the export holds the name as it was back then. */
const knownNames = (store: MessageStore, provider: AccountKey["provider"]) => {
  const names = new Map<string, string | null>()
  const nameOf = async (id: string) => {
    if (!names.has(id)) {
      const person = await store.people.personOf({ provider, id })
      names.set(id, person?.identities.find((one) => one.provider === provider && one.id === id)?.name ?? null)
    }
    return names.get(id) ?? null
  }
  return {
    nameOf,
    named: async (message: Message): Promise<Message> => {
      if (message.senderId === null || message.senderIsBot) return message
      const name = await nameOf(message.senderId)
      return name ? { ...message, senderName: name } : message
    },
  }
}

const counted = (counts: Counts, messages: readonly Message[]) => {
  counts.messages.new += messages.length
  for (const message of messages) {
    if (message.threadRootId) counts.threadReplies++
    counts.reactions += message.reactions?.total ?? 0
    counts.files += message.attachments.length
  }
}

/**
 * Only what the store does not hold yet: a chat or message a sync saved is newer than the export, and a member list
 * saved over it would drop who joined since.
 */
const importChat = async (
  store: MessageStore,
  account: AccountKey,
  { chat, members, messages, events }: ExportedChat,
  counts: Counts,
  write: boolean,
  names: ReturnType<typeof knownNames>,
) => {
  const known = (await store.chats.chatKind(account, chat.id)) !== undefined
  if (known) counts.chats.known++
  else counts.chats.new++
  const fresh = []
  for (const message of messages) {
    if (known && (await store.messages.message(account, message.id, { chatId: chat.id }))) counts.messages.unchanged++
    else fresh.push(message)
  }
  counted(counts, fresh)
  const held = known
    ? new Set((await store.roster.chatEvents(account, chat.id)).map((one) => one.messageId))
    : new Set<string | undefined>()
  const newEvents = events.filter((one) => !held.has(one.messageId))
  counts.events += newEvents.length
  if (!write) return
  if (!known) await store.chats.saveChats(account, [chat])
  // A list a sync or an earlier import saved stays: this one may be older. An empty one is filled, as a run stopped
  // between the chat and its members leaves it.
  if (members.length && (await store.roster.members(account, chat.id)).length === 0)
    await store.roster.saveMembers(account, chat.id, members)
  for (let at = 0; at < fresh.length; at += BATCH) {
    const batch = await Promise.all(fresh.slice(at, at + BATCH).map(names.named))
    await store.messages.saveMessages(account, chat.id, batch, { via: "import" })
  }
  if (newEvents.length) await store.roster.saveChatEvents(account, chat.id, newEvents)
}

/** A Slack workspace export at `path` into the profile's store; with `write` false, only the counts. */
export const importSlackExport = async (
  store: MessageStore,
  account: AccountKey,
  path: string,
  { write, profile }: { write: boolean; profile: string },
) => {
  const self = selfOf(account.account)
  const exported = readSlackExport(exportFiles(path), self)
  refuseOtherWorkspace(exported, self, profile)
  const counts: Counts = {
    chats: { new: 0, known: 0 },
    messages: { new: 0, unchanged: 0 },
    threadReplies: 0,
    reactions: 0,
    files: 0,
    events: 0,
  }
  const names = knownNames(store, account.provider)
  const people = []
  for (const person of peopleNamed(exported)) if ((await names.nameOf(person.id)) === null) people.push(person)
  if (write && people.length)
    await store.people.savePeople(
      account,
      people.map((one) => ({ ...memberOf(one), isBot: one.is_bot === true })),
    )
  for (const chat of exported.chats) await importChat(store, account, chat, counts, write, names)
  return { ...counts, people: { new: people.length }, skipped: exported.skipped }
}
