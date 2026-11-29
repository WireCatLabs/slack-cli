import { describe, expect, it } from "vitest"
import { messageOf } from "./map.js"

const self = { user: "U0SYNTH00", team: "T0SYNTH00" }
const names = new Map([["U0SYNTH01", "Ana"]])

describe("messageOf", () => {
  it("marks a bot's message so the store files its sender under Bots, and no one else's", () => {
    const of = (wire: Parameters<typeof messageOf>[1]) => messageOf("C0SYNTH01", wire, self, names).senderIsBot
    expect(of({ ts: "1700000050.000100", bot_id: "B0SYNTH01", subtype: "bot_message", text: "Deployed" })).toBe(true)
    expect(of({ ts: "1700000051.000100", bot_id: "B0SYNTH01", text: "Build passed" })).toBe(true)
    expect(of({ ts: "1700000052.000100", user: "U0SYNTH01", text: "Who has the numbers?" })).toBeUndefined()
  })
})
