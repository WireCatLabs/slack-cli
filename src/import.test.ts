import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import { dirname, join } from "node:path"
import { openStore } from "@wirecat/cli-core"
import { beforeEach, describe, expect, it } from "vitest"
import { AUTH_TEST, FAKE_TOKEN, fakeSlack } from "./testing/fake-slack.js"
import { runCli } from "./testing/harness.js"
import { remembered } from "./testing/workspace.js"
import { zipOf } from "./testing/zip.js"

const TEAM = AUTH_TEST.team_id
const ME = AUTH_TEST.user_id
const NADIA = "U0IMPRT02"
const OSKAR = "U0IMPRT03"
const PIA = "U0IMPRT04"
const key = { provider: "slack", account: `${TEAM}:${ME}` }

const GENERAL = "C0IMPRT01"
const SECRET = "G0IMPRT01"
const DM = "D0IMPRT01"
const GROUP_DM = "C0IMPRT02"
const THEIR_DM = "D0IMPRT02"
const ROOT = "1760000000.000100"
// Shaped like the files token a real export appends, and made up; GitHub's push protection refuses the shape whole.
const FILE_TOKEN = ["xoxe", "0synth-wirecat-fake"].join("-")

const person = (id: string, name: string, realName: string, team = TEAM) => ({
  id,
  team_id: team,
  name,
  real_name: realName,
  deleted: false,
  is_bot: false,
  profile: { real_name: realName, display_name: "" },
})

// Laid out as Slack's workspace export (https://slack.com/help/articles/220556107-How-to-read-Slack-data-exports);
// every person, team and word is made up.
const exportFiles = (team = TEAM): Record<string, unknown> => ({
  "users.json": [
    person(ME, "test.person", "Test Person", team),
    person(NADIA, "nadia.q", "Nadia Quill", team),
    person(OSKAR, "oskar.v", "Oskar Vale", team),
    person(PIA, "pia.r", "Pia Rook", team),
    person("U0OUTSDR1", "guest.x", "Guest Outsider", "T0OTHER01"),
  ],
  "channels.json": [
    {
      id: GENERAL,
      name: "general",
      members: [ME, NADIA, OSKAR],
      topic: { value: "Synthetic news", creator: NADIA, last_set: 1760000000 },
      purpose: { value: "Everything", creator: NADIA, last_set: 1760000000 },
    },
  ],
  "groups.json": [{ id: SECRET, name: "plans", members: [ME, NADIA] }],
  "dms.json": [
    { id: DM, members: [ME, NADIA] },
    { id: THEIR_DM, members: [OSKAR, PIA] },
  ],
  "mpims.json": [{ id: GROUP_DM, name: "mpdm-test.person--nadia.q--oskar.v-1", members: [ME, NADIA, OSKAR] }],
  "general/2025-10-09.json": [
    {
      type: "message",
      subtype: "channel_join",
      user: OSKAR,
      text: "<@U0IMPRT03> has joined the channel",
      ts: "1760000000.000050",
    },
    {
      type: "message",
      user: NADIA,
      text: "Plan for <@U0IMPRT03>: the launch list",
      ts: ROOT,
      thread_ts: ROOT,
      reply_count: 2,
      replies: [
        { user: OSKAR, ts: "1760000100.000200" },
        { user: ME, ts: "1760000200.000300" },
      ],
      reactions: [{ name: "eyes", users: [ME, OSKAR], count: 2 }],
    },
    { type: "message", user: OSKAR, text: "On it", ts: "1760000100.000200", thread_ts: ROOT, parent_user_id: NADIA },
    {
      type: "message",
      user: ME,
      text: "Draft attached",
      ts: "1760000200.000300",
      thread_ts: ROOT,
      parent_user_id: NADIA,
      files: [
        {
          id: "F0IMPRT01",
          name: "draft.pdf",
          title: "draft.pdf",
          mimetype: "application/pdf",
          size: 2048,
          url_private: `https://files.slack.com/files-pri/${TEAM}-F0IMPRT01/draft.pdf?t=${FILE_TOKEN}`,
          url_private_download: `https://files.slack.com/files-pri/${TEAM}-F0IMPRT01/download/draft.pdf?t=${FILE_TOKEN}`,
        },
      ],
    },
    {
      type: "message",
      subtype: "bot_message",
      bot_id: "B0IMPRT01",
      username: "deploybot",
      text: "Deployed build 12",
      ts: "1760000300.000400",
    },
  ],
  "plans/2025-10-10.json": [{ type: "message", user: NADIA, text: "Quiet plan", ts: "1760090000.000100" }],
  [`${DM}/2025-10-11.json`]: [{ type: "message", user: NADIA, text: "Lunch?", ts: "1760180000.000100" }],
  "mpdm-test.person--nadia.q--oskar.v-1/2025-10-12.json": [
    { type: "message", user: OSKAR, text: "Three of us", ts: "1760270000.000100" },
  ],
  [`${THEIR_DM}/2025-10-12.json`]: [{ type: "message", user: PIA, text: "Not yours", ts: "1760270000.000200" }],
})

const asText = (files: Record<string, unknown>) =>
  Object.fromEntries(Object.entries(files).map(([name, value]) => [name, JSON.stringify(value)]))

let root: string

beforeEach(() => {
  root = mkdtempSync(join(tmpdir(), "slack-import-"))
  process.env.WCSLACK_STATE_DIR = join(root, "state")
  process.env.MESSAGING_STORE = join(root, "wirecat.db")
  remembered()
})

const zipAt = (files: Record<string, unknown>, name = "export.zip") => {
  const path = join(root, name)
  writeFileSync(path, zipOf(asText(files)))
  return path
}

const folderAt = (files: Record<string, unknown>) => {
  const folder = join(root, "unzipped")
  for (const [name, text] of Object.entries(asText(files))) {
    mkdirSync(dirname(join(folder, name)), { recursive: true })
    writeFileSync(join(folder, name), text)
  }
  return folder
}

const imported = async (args: string[]) => {
  const service = fakeSlack({}, FAKE_TOKEN)
  const ran = await runCli(["personal", "import", ...args, "--json"], { service })
  expect(service.calls, "import reaches no Slack").toEqual([])
  return { ...ran, receipt: () => ran.json().item }
}

const stored = async (chatId: string) => {
  const store = await openStore({ path: process.env.MESSAGING_STORE as string })
  try {
    const all = await store.chats.chats(key, { limit: 50, includeLeft: true })
    return {
      chat: all.items.find((one) => one.id === chatId),
      messages: (await store.messages.messages(key, chatId, { limit: 50 })).items,
      events: await store.roster.chatEvents(key, chatId),
      members: (await store.roster.members(key, chatId)).map((one) => one.id),
      chats: all.items.map((one) => one.id).sort(),
    }
  } finally {
    await store.close()
  }
}

describe("slk <profile> import", () => {
  it("**loads a workspace export as a sync would save it**, and a second import adds nothing", async () => {
    const path = zipAt(exportFiles())
    const preview = await imported([path, "--dry-run"])
    expect(preview.receipt()).toMatchObject({
      dry_run: true,
      chats: { new: 4, known: 0 },
      messages: { new: 7, unchanged: 0 },
      thread_replies: 2,
      reactions: 2,
      files: 1,
      events: 1,
      skipped: { conversation_without_you: 1 },
    })
    expect((await stored(GENERAL)).chats).toEqual([])

    const first = await imported([path, "--yes"])
    expect(first.code, first.err).toBe(0)
    expect(first.receipt()).toMatchObject({
      dry_run: false,
      chats: { new: 4 },
      messages: { new: 7 },
      people: { new: 3 },
    })
    expect(first.out).not.toContain(FILE_TOKEN)

    const general = await stored(GENERAL)
    expect(general.chats).toEqual([DM, GENERAL, GROUP_DM, SECRET].sort())
    expect(general.chat).toMatchObject({ title: "general", kind: "group", membershipState: "joined" })
    expect(general.members.sort()).toEqual([ME, NADIA, OSKAR].sort())
    const byId = new Map(general.messages.map((one) => [one.id, one]))
    expect(byId.get(ROOT)).toMatchObject({
      senderName: "Nadia Quill",
      text: "Plan for @Oskar Vale: the launch list",
      threadId: ROOT,
      reactions: { total: 2, mine: "eyes" },
    })
    expect(byId.get("1760000100.000200")).toMatchObject({ threadId: ROOT, outgoing: false })
    const draft = byId.get("1760000200.000300")
    expect(draft).toMatchObject({ outgoing: true, threadId: ROOT })
    expect(draft?.attachments[0]).toMatchObject({ kind: "file", name: "draft.pdf", size: 2048 })
    expect(JSON.stringify(draft?.attachments)).not.toContain("xoxe")
    expect(draft?.attachments[0]?.providerRef).toMatchObject({
      url: `https://files.slack.com/files-pri/${TEAM}-F0IMPRT01/download/draft.pdf`,
    })
    expect(byId.get("1760000300.000400")).toMatchObject({ senderIsBot: true, senderName: "deploybot" })
    expect(byId.has("1760000000.000050")).toBe(false)
    expect(general.events).toEqual([expect.objectContaining({ event: "join", messageId: "1760000000.000050" })])

    expect((await stored(SECRET)).messages.map((one) => one.text)).toEqual(["Quiet plan"])
    expect((await stored(DM)).chat).toMatchObject({ kind: "dialog", title: "Nadia Quill" })
    const groupDm = await stored(GROUP_DM)
    expect(groupDm.chat).toMatchObject({ kind: "group", title: "test.person, nadia.q, oskar.v" })
    expect(groupDm.messages.map((one) => one.text)).toEqual(["Three of us"])

    const again = await imported([path, "--yes"])
    expect(again.receipt()).toMatchObject({
      chats: { new: 0, known: 4 },
      messages: { new: 0, unchanged: 7 },
      events: 0,
      people: { new: 0 },
    })
  })

  it("**records a DM's person, never the owner**, so contacts and the person lane find them and not the owner", async () => {
    expect((await imported([zipAt(exportFiles()), "--yes"])).code).toBe(0)

    expect((await stored(DM)).members).toEqual([NADIA])
    const service = fakeSlack({}, FAKE_TOKEN)
    const contacts = await runCli(["personal", "contacts", "list", "--offline", "--json"], { service })
    expect((contacts.json().items as { id: string }[]).map((one) => one.id)).toEqual([NADIA])
    const owner = await runCli(["personal", "contacts", "list", 'name:"Test Person"', "--offline", "--json"], {
      service,
    })
    expect(owner.json().items).toEqual([])
    const found = await runCli(["personal", "search", "all", "Nadia lunch", "--json"], { service })
    expect((found.json().items as { ref: string }[]).map((one) => one.ref)).toContain(
      `msg:slack/${TEAM}%3A${ME}/${DM}/1760180000.000100`,
    )
  })

  it("reads the unzipped folder, and a zip that keeps everything under one top folder", async () => {
    const files = exportFiles()
    const nested = Object.fromEntries(Object.entries(files).map(([name, value]) => [`Synth export/${name}`, value]))
    expect((await imported([zipAt(nested, "nested.zip"), "--dry-run"])).receipt()).toMatchObject({
      messages: { new: 7 },
    })
    expect((await imported([folderAt(files), "--dry-run"])).receipt()).toMatchObject({ messages: { new: 7 } })
  })

  it("refuses another workspace's export and writes nothing", async () => {
    const ran = await imported([zipAt(exportFiles("T0OTHER01")), "--yes"])
    expect(ran.code).not.toBe(0)
    expect(JSON.parse(ran.err).error.message).toContain("workspace T0OTHER01")
    expect((await stored(GENERAL)).chats).toEqual([])
  })

  it("leaves what the store already holds as a sync saved it", async () => {
    const path = zipAt(exportFiles())
    expect((await imported([path, "--yes"])).code).toBe(0)
    const store = await openStore({ path: process.env.MESSAGING_STORE as string })
    try {
      const [root] = (await store.messages.messages(key, GENERAL, { limit: 50 })).items.filter((one) => one.id === ROOT)
      if (!root) throw new Error("the root was not imported")
      await store.messages.saveMessages(key, GENERAL, [{ ...root, text: "Edited since the export" }], {
        via: "history",
      })
      await store.roster.saveMembers(key, GENERAL, [ME, NADIA, OSKAR, PIA])
    } finally {
      await store.close()
    }
    expect((await imported([path, "--yes"])).receipt()).toMatchObject({ messages: { new: 0, unchanged: 7 } })
    const general = await stored(GENERAL)
    expect(general.messages.find((one) => one.id === ROOT)?.text).toBe("Edited since the export")
    expect(general.members).toContain(PIA)
  })

  it("refuses an export without users.json, which cannot say whose workspace it is", async () => {
    const { "users.json": _users, ...rest } = exportFiles()
    const ran = await imported([zipAt(rest), "--yes"])
    expect(JSON.parse(ran.err).error.message).toContain("no readable users.json")
    const broken = await imported([zipAt({ ...rest, "users.json": { not: "a list" } }, "broken.zip"), "--yes"])
    expect(JSON.parse(broken.err).error.message).toContain("no readable users.json")
    expect((await stored(GENERAL)).chats).toEqual([])
  })

  it("writes only with --yes, and not at all where the profile denies store.import", async () => {
    const ran = await imported([zipAt(exportFiles())])
    expect(JSON.parse(ran.err).error.code).toBe("confirmation_required")
    expect((await runCli(["personal", "config", "set", "permissions.store.import", "deny"])).code).toBe(0)
    const denied = await imported([zipAt(exportFiles()), "--yes"])
    expect(JSON.parse(denied.err).error.code).toBe("permission_error")
    expect((await stored(GENERAL)).chats).toEqual([])
  })

  it("runs under a readonly store.import, which changes nothing in Slack, still only with --yes", async () => {
    expect((await runCli(["personal", "config", "set", "permissions.store.import", "readonly"])).code).toBe(0)
    const asked = await imported([zipAt(exportFiles())])
    expect(JSON.parse(asked.err).error.code).toBe("confirmation_required")
    const ran = await imported([zipAt(exportFiles()), "--yes"])
    expect(ran.code, ran.err).toBe(0)
    expect((await stored(GENERAL)).chats).toContain(GENERAL)
  })
})
