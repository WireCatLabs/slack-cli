import { readdirSync, readFileSync, statSync } from "node:fs"
import { basename, join, posix, relative, sep } from "node:path"
import { CliError } from "@wirecat/cli-base"
import { type ChatEvent, type ChatUpdate, type ExportFile, type Message, unpacked } from "@wirecat/cli-core"
import * as v from "valibot"
import {
  type Conversation,
  chatEventOf,
  chatOf,
  isService,
  isShown,
  messageOf,
  nameOf,
  type Self,
  type User,
  type WireMessage,
  wireMessage,
  wireUser,
} from "./map.js"

/**
 * A Slack workspace export (https://slack.com/help/articles/220556107-How-to-read-Slack-data-exports), a zip or its
 * unzipped folder: users.json (org_users.json in an Enterprise Grid export), one list file per kind of conversation,
 * and a folder per conversation of `YYYY-MM-DD.json` day files, each an array of messages as `conversations.history`
 * hands them out.
 */

const LISTS = {
  "channels.json": "public",
  "groups.json": "private",
  "dms.json": "im",
  "mpims.json": "mpim",
} as const

type ListKind = (typeof LISTS)[keyof typeof LISTS]

const text = v.optional(v.looseObject({ value: v.optional(v.string()) }))

const listed = v.looseObject({
  id: v.string(),
  name: v.optional(v.string()),
  members: v.optional(v.array(v.string())),
  user: v.optional(v.string()),
  is_archived: v.optional(v.boolean()),
  topic: text,
  purpose: text,
})

/** Why a conversation, a file or a message is not imported; each one is counted. */
export type SkipReason =
  | "conversation_without_you"
  | "malformed_conversation"
  | "unlisted_folder"
  | "unreadable_file"
  | "malformed_message"
  | "not_a_message"

export interface ExportedChat {
  chat: ChatUpdate
  /** Who the list file says is in it; empty when it does not say. */
  members: string[]
  messages: Message[]
  events: ChatEvent[]
}

export interface SlackExport {
  /** The workspace the export's people belong to, when users.json says; an Enterprise Grid export leaves it out. */
  team: string | undefined
  users: User[]
  chats: ExportedChat[]
  skipped: Partial<Record<SkipReason, number>>
}

const decoder = new TextDecoder("utf-8")

const textOf = (file: ExportFile) => (file.text ?? decoder.decode(file.bytes ?? new Uint8Array())).replace(/^﻿/, "")

// Node reads no larger file whole (ERR_FS_FILE_TOO_LARGE); an export that big is read from its unzipped folder.
const MAX_ZIP_BYTES = 2 ** 31 - 1

const walk = (root: string, folder = root): ExportFile[] =>
  readdirSync(folder, { withFileTypes: true }).flatMap((entry) => {
    const path = join(folder, entry.name)
    if (entry.isDirectory()) return walk(root, path)
    if (!entry.name.endsWith(".json")) return []
    return [{ name: relative(root, path).split(sep).join("/"), text: readFileSync(path, "utf8") }]
  })

/** The export's JSON files by their path inside it, from the zip or the folder. */
export const exportFiles = (path: string): ExportFile[] => {
  let found: ReturnType<typeof statSync>
  try {
    found = statSync(path)
  } catch {
    throw new CliError("not_found", `no file or folder at ${path}`)
  }
  if (found.isDirectory()) return walk(path)
  if (found.size > MAX_ZIP_BYTES)
    throw new CliError("validation_error", `${path} is over 2 GB: unzip it and import the folder instead`)
  const issues: { file: string; message: string }[] = []
  const files = unpacked([{ name: basename(path), bytes: readFileSync(path) }], issues)
  const [issue] = issues
  if (issue) throw new CliError("validation_error", `${path}: ${issue.message}`)
  if (files.length === 1 && files[0]?.name === basename(path))
    throw new CliError("validation_error", `${path} is neither a Slack export zip nor its unzipped folder`)
  return files.filter((file) => file.name.endsWith(".json") && file.bytes !== undefined)
}

/** The folder holding users.json: a re-zipped export keeps everything under one top folder. */
const rootOf = (files: readonly ExportFile[]): string | undefined => {
  const markers = files
    .map((file) => file.name)
    .filter((name) => ["users.json", "org_users.json", "channels.json"].includes(posix.basename(name)))
    .map((name) => posix.dirname(name))
    .sort((one, other) => one.split("/").length - other.split("/").length)
  return markers[0]
}

const parsed = (file: ExportFile | undefined): unknown => {
  if (!file) return undefined
  try {
    return JSON.parse(textOf(file))
  } catch {
    return null
  }
}

/** The workspace of the owner's own record, else of most people: a Slack Connect export lists outsiders too. */
const teamOf = (users: readonly User[], self: Self): string | undefined => {
  const own = users.find((one) => one.id === self.user)?.team_id
  if (own) return own
  const counts = new Map<string, number>()
  for (const one of users) if (one.team_id) counts.set(one.team_id, (counts.get(one.team_id) ?? 0) + 1)
  return [...counts].sort((one, other) => other[1] - one[1])[0]?.[0]
}

// A file link in an export can carry a token in its query string (`?t=xoxe-…`); the link without it is the file's.
const untokened = (url: string | undefined) => url?.split("?")[0]

const withoutTokens = (wire: WireMessage): WireMessage =>
  wire.files
    ? {
        ...wire,
        files: wire.files.map((one) => ({
          ...one,
          url_private: untokened(one.url_private),
          url_private_download: untokened(one.url_private_download),
        })),
      }
    : wire

const conversationOf = (entry: v.InferOutput<typeof listed>, kind: ListKind, self: Self): Conversation => {
  const partner = entry.user ?? entry.members?.find((one) => one !== self.user) ?? entry.members?.[0]
  return {
    id: entry.id,
    ...(entry.name === undefined ? {} : { name: entry.name }),
    is_channel: kind === "public" || kind === "private",
    is_private: kind !== "public",
    is_im: kind === "im",
    is_mpim: kind === "mpim",
    ...(kind === "im" && partner ? { user: partner } : {}),
    ...(entry.is_archived ? { is_archived: true } : {}),
    ...(entry.members && kind !== "im" ? { num_members: entry.members.length } : {}),
    topic: entry.topic,
    purpose: entry.purpose,
  }
}

/**
 * Reads the export as the profile's account `self` would have synced it: chats keyed by Slack's id, messages by `ts`,
 * a thread by its root's `ts`, service messages as chat events. A DM, group DM or private channel without the owner
 * (an admin's export holds everyone's) is skipped; a public channel without them is kept as `public`.
 */
export const readSlackExport = (all: readonly ExportFile[], self: Self): SlackExport => {
  const root = rootOf(all)
  if (root === undefined)
    throw new CliError(
      "validation_error",
      "this is not a Slack workspace export: it holds no users.json or channels.json",
    )
  const inside = (name: string) =>
    root === "." ? name : name.startsWith(`${root}/`) ? name.slice(root.length + 1) : ""
  const files = new Map(all.map((file) => [inside(file.name), file]))
  const skipped: Partial<Record<SkipReason, number>> = {}
  const skip = (reason: SkipReason, count = 1) => {
    skipped[reason] = (skipped[reason] ?? 0) + count
  }

  // An Enterprise Grid export lists the whole organisation, whose people's team_id may be another workspace's.
  const enterprise = !files.has("users.json") && files.has("org_users.json")
  const userList = parsed(files.get("users.json") ?? files.get("org_users.json"))
  const users = v.is(v.array(v.unknown()), userList)
    ? userList.flatMap((one) => {
        const user = v.safeParse(wireUser, one)
        return user.success ? [user.output] : []
      })
    : []
  if (users.length === 0)
    throw new CliError(
      "validation_error",
      "this Slack export has no readable users.json, so whose workspace it is is unknown",
    )
  const names = new Map<string, string>(users.map((one) => [one.id, nameOf(one)]))
  const handles = new Map(users.map((one) => [one.id, one.name ?? one.id]))

  const entries: { entry: v.InferOutput<typeof listed>; kind: ListKind }[] = []
  for (const [file, kind] of Object.entries(LISTS)) {
    const list = parsed(files.get(file))
    if (list === undefined) continue
    if (!v.is(v.array(v.unknown()), list)) {
      skip("unreadable_file")
      continue
    }
    for (const one of list) {
      const entry = v.safeParse(listed, one)
      if (entry.success) entries.push({ entry: entry.output, kind })
      else skip("malformed_conversation")
    }
  }
  for (const { entry, kind } of entries) if (entry.name && kind !== "mpim") names.set(entry.id, entry.name)

  const days = new Map<string, ExportFile[]>()
  for (const [name, file] of files) {
    const [folder, day, ...deeper] = name.split("/")
    if (!folder || !day || deeper.length || !/^\d{4}-\d{2}-\d{2}\.json$/.test(day)) continue
    const held = days.get(folder)
    if (held) held.push(file)
    else days.set(folder, [file])
  }

  const wiresOf = (dayFiles: ExportFile[]): WireMessage[] => {
    const byTs = new Map<string, WireMessage>()
    for (const file of dayFiles) {
      const list = parsed(file)
      if (!v.is(v.array(v.unknown()), list)) {
        skip("unreadable_file")
        continue
      }
      for (const one of list) {
        const wire = v.safeParse(wireMessage, one)
        if (wire.success) byTs.set(wire.output.ts, wire.output)
        else skip("malformed_message")
      }
    }
    return [...byTs.values()].sort((one, other) => Number(one.ts) - Number(other.ts))
  }

  const used = new Set<string>()
  const chats: ExportedChat[] = []
  for (const { entry, kind } of entries) {
    const folder = [entry.name, entry.id].find((one) => one !== undefined && days.has(one))
    if (folder) used.add(folder)
    const members = entry.members ?? []
    const without = members.length > 0 && !members.includes(self.user)
    if (without && kind !== "public") {
      skip("conversation_without_you")
      continue
    }
    const wires = wiresOf(folder ? (days.get(folder) ?? []) : [])
    const messages: Message[] = []
    const events: ChatEvent[] = []
    for (const wire of wires) {
      if (isService(wire)) events.push(chatEventOf(wire, names))
      else if (isShown(wire)) messages.push(messageOf(entry.id, withoutTokens(wire), self, names))
      else skip("not_a_message")
    }
    // A group DM's folder and name in a real export is `mpdm-anna--boris-1`, the members' handles; an export that
    // names it by id gets the same title from its members.
    const conversation = conversationOf(
      kind === "mpim" && !entry.name?.startsWith("mpdm-") && members.length
        ? { ...entry, name: `mpdm-${members.map((id) => handles.get(id) ?? id).join("--")}-1` }
        : entry,
      kind,
      self,
    )
    const chat = chatOf(conversation, names)
    chats.push({
      chat: {
        ...chat,
        lastMessageAt: messages.at(-1)?.timestamp ?? null,
        membershipState: without ? "public" : "joined",
        providerMetadata: { ...chat.providerMetadata, last_read: null },
      },
      // The owner among a DM's members would be a contact of their own.
      members: kind === "im" ? members.filter((id) => id !== self.user) : members,
      messages,
      events,
    })
  }
  for (const folder of days.keys()) if (!used.has(folder)) skip("unlisted_folder")

  return { team: enterprise ? undefined : teamOf(users, self), users, chats, skipped }
}

/** The people the imported chats and messages name: senders, mentions and members. */
export const peopleNamed = (exported: SlackExport): User[] => {
  const ids = new Set<string>()
  for (const { members, messages } of exported.chats) {
    for (const id of members) ids.add(id)
    for (const message of messages) {
      if (message.senderId && !message.senderIsBot) ids.add(message.senderId)
      for (const id of message.mentions ?? []) ids.add(id)
    }
  }
  return exported.users.filter((one) => ids.has(one.id))
}
