import { contractCases, type IdMaker, type Seed } from "@wirecat/cli-core/testing"
import { describe, it } from "vitest"
import { AUTH_TEST, FAKE_TOKEN, type FakeWorkspace, fakeSlack } from "../testing/fake-slack.js"
import { slackAdapter } from "./adapter.js"
import { slackClient } from "./client.js"
import { selfOf, tsOf } from "./map.js"

const slackIds: IdMaker = (kind, n, time) => {
  if (kind === "message") return tsOf(time.getTime())
  // The first person is the owner: the account is `<team>:<user>`, and the fake signs its own user in.
  if (kind === "person") return n === 1 ? `${AUTH_TEST.team_id}:${AUTH_TEST.user_id}` : `U0SEED${n}`
  // The seed's second chat is its one-to-one chat.
  return `${n === 2 ? "D" : "C"}0SEED${n}`
}

const userOf = (id: string) => selfOf(id).user || id

const workspaceOf = (seed: Seed): FakeWorkspace => {
  const people = new Map(Object.values(seed.members).flatMap((members) => members.map((one) => [one.id, one])))
  return {
    users: [...people.values()].map(({ id, name, username }) => ({
      id: userOf(id),
      name: username ?? userOf(id),
      ...(name ? { real_name: name } : {}),
    })),
    channels: seed.chats.map(({ id, title }) => ({
      id,
      members: (seed.members[id] ?? []).map((one) => userOf(one.id)),
      ...(id === seed.dialog
        ? { kind: "im" as const, user: seed.person }
        : { kind: "private" as const, name: title ?? id }),
    })),
    messages: Object.fromEntries(
      seed.chats.map(({ id }) => [
        id,
        seed.messages
          .filter((one) => one.chatId === id)
          .map((one) => ({ ts: one.id, user: userOf(one.senderId ?? ""), text: one.text })),
      ]),
    ),
  }
}

const connect = (seed: Seed) => {
  const service = fakeSlack({}, FAKE_TOKEN, workspaceOf(seed))
  return slackAdapter({
    slack: slackClient({ token: FAKE_TOKEN, fetch: service.fetch }),
    token: FAKE_TOKEN,
    self: seed.account ? selfOf(seed.account.id) : undefined,
    threadWindowDays: 14,
    fetch: service.fetch,
  })
}

describe("the Slack adapter keeps the port's promises", () => {
  for (const one of contractCases({ connect, ids: slackIds, orderBy: "time" }))
    it(one.name, async (context) => {
      const result = await one.run()
      if (result) context.skip(result.skipped)
    })
})
