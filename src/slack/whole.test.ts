import { mkdtempSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { beforeEach, describe, expect, it } from "vitest"
import { FAKE_TOKEN, type FakeMessage, type FakeWorkspace, fakeSlack } from "../testing/fake-slack.js"
import { runCli } from "../testing/harness.js"
import { ANNA, BORIS, daysAgo, GENERAL, ME, PUBLIC_UNJOINED, remembered, ts, workspace } from "../testing/workspace.js"

type Fetch = ReturnType<typeof fakeSlack>["fetch"]

const slk = async (service: { fetch: Fetch }, ...words: string[]) => {
  const ran = await runCli(["personal", ...words, "--json"], { service })
  return { ...ran, body: ran.json() as Record<string, unknown> & { items: Record<string, unknown>[] } }
}

const errorOf = (ran: { err: string }) =>
  (JSON.parse(ran.err) as { error: { code: string; message: string; details?: Record<string, unknown> } }).error

const world = (messages: FakeMessage[]): FakeWorkspace => {
  const whole = workspace()
  whole.messages[GENERAL] = messages
  return whole
}

beforeEach(() => {
  const state = mkdtempSync(join(tmpdir(), "slack-state-"))
  process.env.WCSLACK_STATE_DIR = state
  process.env.MESSAGING_STORE = join(state, "wirecat.db")
  remembered()
})

describe("what was not read is never called read", () => {
  it("**a deleted root at the end of a page is not the chat's start**", async () => {
    const service = fakeSlack(
      {},
      FAKE_TOKEN,
      world(
        [6, 5, 4, 3, 2, 1].map((day) => ({
          ts: daysAgo(day),
          user: ANNA,
          text: `m${7 - day}`,
          ...(day === 2 ? { subtype: "tombstone" } : {}),
        })),
      ),
    )
    const synced = await slk(service, "messages", "sync", "general", "--limit", "2", "--full-history")
    expect(synced.body.item).toMatchObject({ fetched: 2, complete: false })
  })

  const threadBehind = (newer: number) => {
    const root = daysAgo(5)
    const busy = world([
      { ts: root, user: ME, text: "root", subscribed: true, last_read: root },
      { ts: daysAgo(0.01), user: ANNA, text: "reply to you", thread_ts: root },
      ...Array.from({ length: newer }, (_, at) => ({ ts: daysAgo(4 - at * 0.002), user: BORIS, text: `n${at}` })),
    ])
    const general = busy.channels.find((one) => one.id === GENERAL)
    if (general) general.lastRead = daysAgo(0.5)
    return fakeSlack({}, FAKE_TOKEN, busy)
  }

  it("**inbox finds a reply to an old thread** behind 150 newer messages", async () => {
    const { out } = await slk(threadBehind(150), "inbox")
    expect(out).toContain("reply to you")
  })

  it("**inbox says when a channel is too busy** to look for older threads", async () => {
    const { body } = await slk(threadBehind(1100), "inbox")
    expect(JSON.stringify(body.missing)).toContain("older threads of 1 busy channels")
  })
})

describe("a chat Slack no longer lists", () => {
  const left = async (service: { fetch: Fetch }) => {
    expect((await slk(service, "chats", "list")).code).toBe(0)
    return (await slk(service, "store", "clear", "--left", "--dry-run")).body.item
  }

  it("**an archived channel is not one the owner left**, and its messages stay", async () => {
    const service = fakeSlack({}, FAKE_TOKEN, world([{ ts: ts(1), user: ANNA, text: "kept" }]))
    await slk(service, "messages", "sync", "general")
    const general = service.workspace.channels.find((one) => one.id === GENERAL)
    if (general) general.archived = true
    expect(await left(service)).toMatchObject({ chats: 0 })
  })

  it("**a public channel read without joining it** is not one the owner left", async () => {
    const service = fakeSlack({}, FAKE_TOKEN, workspace())
    expect((await slk(service, "messages", "sync", PUBLIC_UNJOINED)).code).toBe(0)
    expect(await left(service)).toMatchObject({ chats: 0 })
  })

  it("a channel left with `chats leave` still is", async () => {
    const service = fakeSlack({}, FAKE_TOKEN, world([{ ts: ts(1), user: ANNA, text: "gone" }]))
    await slk(service, "messages", "sync", "general")
    expect((await slk(service, "chats", "leave", "general", "--yes")).code).toBe(0)
    expect(await left(service)).toMatchObject({ chats: 1 })
  })
})

describe("a write that stops part way", () => {
  const three = () =>
    world([
      { ts: ts(1), user: ME, text: "a" },
      { ts: ts(2), user: ANNA, text: "b" },
      { ts: ts(3), user: ME, text: "c" },
    ])

  it("**names the messages already deleted**", async () => {
    const service = fakeSlack({}, FAKE_TOKEN, three())
    const words = ["messages", "delete", GENERAL, ts(1), ts(2), ts(3), "--for-everyone", "--yes"]
    const error = errorOf(await slk(service, ...words))
    expect(error.code).toBe("permission_error")
    expect(error.message).toContain(`deleted before that: ${ts(1)}`)
    expect(error.details).toMatchObject({ deleted: [ts(1)] })
    expect(service.workspace.messages[GENERAL]?.map((one) => one.text)).toEqual(["b", "c"])
  })

  it("**names the reactions already taken off**, and a repeat goes on", async () => {
    const reactions = ["eyes", "ok"].map((name) => ({ name, users: [ME], count: 1 }))
    const service = fakeSlack({}, FAKE_TOKEN, world([{ ts: ts(1), user: ANNA, text: "x", reactions }]))
    let asked = 0
    const second = {
      fetch: (async (input, init) =>
        String(input).endsWith("/reactions.remove") && ++asked === 2
          ? Response.json({ ok: false, error: "ratelimited" })
          : service.fetch(input, init)) as Fetch,
    }
    const words = ["reactions", "remove", "general", ts(1)]
    const error = errorOf(await slk(second, ...words))
    expect(error.message).toContain("removed before that: eyes")
    expect(error.details).toMatchObject({ removed: ["eyes"] })
    expect((await slk(second, ...words)).code).toBe(0)
    expect(service.workspace.messages[GENERAL]?.[0]?.reactions).toEqual([])
  })
})

it("**a file message Slack shows late is kept once**, and a delete by the file's id is refused", async () => {
  const service = fakeSlack({}, FAKE_TOKEN, world([]))
  let hidden = true
  const late = {
    fetch: (async (input, init) =>
      hidden && String(input).endsWith("/conversations.history")
        ? Response.json({ ok: true, messages: [], has_more: false })
        : service.fetch(input, init)) as Fetch,
  }
  const file = join(mkdtempSync(join(tmpdir(), "slack-upload-")), "a.txt")
  writeFileSync(file, "bytes")
  const sent = await slk(late, "messages", "send", "general", "cap", "--file", file)
  const { id } = (sent.body.item as { message: { id: string } }).message
  hidden = false
  await slk(late, "messages", "sync", "general")
  const held = await slk(late, "--offline", "messages", "list", GENERAL)
  expect(held.body.items.map((one) => one.text)).toEqual(["cap"])
  const words = ["messages", "delete", GENERAL, id, "--for-everyone", "--yes"]
  expect(errorOf(await slk(late, ...words)).code).toBe("validation_error")
  expect(service.workspace.messages[GENERAL]).toHaveLength(1)
})

describe("people", () => {
  it("**6,000 of them are read in a few calls**, no further than the names asked for", async () => {
    const big = workspace()
    for (let at = 0; at < 6000; at++) big.users.push({ id: `U0BIG${String(at).padStart(5, "0")}`, name: `p${at}` })
    for (const at of [0, 1, 2, 3, 1500])
      big.channels.push({ id: `D0BIG${at}`, kind: "im", user: `U0BIG${String(at).padStart(5, "0")}`, members: [ME] })
    const service = fakeSlack({}, FAKE_TOKEN, big)
    const listed = await slk(service, "chats", "list", "--limit", "50")
    expect(listed.body.items.map((one) => one.title)).toContain("p1500")
    expect(service.calls.filter((one) => one.method === "users.list").length).toBeLessThanOrEqual(2)
    const all = await slk(service, "contacts", "list", "--limit", "10")
    expect(all.code, all.err).toBe(0)
    expect(service.calls.filter((one) => one.method === "users.list").length).toBeLessThanOrEqual(9)
  })

  it("**an outage while a person is looked up is not «no such chat»**", async () => {
    const down = fakeSlack({ "users.list": { body: { ok: false, error: "internal_error" } } }, FAKE_TOKEN, workspace())
    expect(errorOf(await slk(down, "messages", "send", "Zoya", "hi")).code).toBe("provider_unavailable")
    const twins = workspace()
    twins.users.push({ id: "U0TWIN001", name: "zoya" }, { id: "U0TWIN002", name: "zoya" })
    const both = errorOf(await slk(fakeSlack({}, FAKE_TOKEN, twins), "messages", "send", "zoya", "hi"))
    expect(both.message).toContain("more than one person")
    const none = errorOf(await slk(fakeSlack({}, FAKE_TOKEN, workspace()), "messages", "send", "Zoya", "hi"))
    expect(none.code).toBe("not_found")
  })
})
