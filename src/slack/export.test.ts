import type { ExportFile } from "@wirecat/cli-core"
import { describe, expect, it } from "vitest"
import { readSlackExport } from "./export.js"

const self = { team: "T0READ001", user: "U0READ001" }

const filesOf = (files: Record<string, unknown>): ExportFile[] =>
  Object.entries(files).map(([name, value]) => ({ name, text: JSON.stringify(value) }))

const users = [
  { id: "U0READ001", team_id: "T0READ001", name: "me.here" },
  { id: "U0READ002", team_id: "T0READ001", name: "lena.b", real_name: "Lena Brook" },
]

describe("readSlackExport", () => {
  it("takes the team from the owner's own record, not from the outsiders a shared channel lists", () => {
    const outsiders = [1, 2, 3].map((at) => ({ id: `U0OUT00${at}`, team_id: "T0OTHER01", name: `out${at}` }))
    const read = readSlackExport(filesOf({ "users.json": [...outsiders, ...users], "channels.json": [] }), self)
    expect(read.team).toBe("T0READ001")
  })

  it("leaves the team unchecked for an Enterprise Grid export, whose people span the organisation's workspaces", () => {
    const org = users.map((one) => ({ ...one, team_id: "T0HOME001" }))
    expect(readSlackExport(filesOf({ "org_users.json": org, "channels.json": [] }), self).team).toBeUndefined()
  })

  it("names a group DM listed by id after its members' handles", () => {
    const read = readSlackExport(
      filesOf({
        "users.json": users,
        "mpims.json": [{ id: "G0READ001", name: "G0READ001", members: ["U0READ001", "U0READ002"] }],
        "G0READ001/2025-01-02.json": [{ type: "message", user: "U0READ002", text: "hi", ts: "1735800000.000100" }],
      }),
      self,
    )
    expect(read.chats[0]?.chat.title).toBe("me.here, lena.b")
    expect(read.chats[0]?.messages).toHaveLength(1)
  })

  it("counts what it skips: a malformed message, a reminder, an unlisted folder, a broken day file", () => {
    const read = readSlackExport(
      filesOf({
        "users.json": users,
        "channels.json": [{ id: "C0READ001", name: "team", members: ["U0READ001"] }],
        "team/2025-01-02.json": [
          { type: "message", user: "U0READ002", text: "kept", ts: "1735800000.000100" },
          { type: "message", text: "no ts" },
          { type: "message", subtype: "reminder_add", user: "U0READ002", text: "set", ts: "1735800001.000100" },
        ],
        "team/2025-01-03.json": { not: "a list" },
        "elsewhere/2025-01-02.json": [],
      }),
      self,
    )
    expect(read.chats[0]?.messages.map((one) => one.text)).toEqual(["kept"])
    expect(read.skipped).toEqual({
      malformed_message: 1,
      not_a_message: 1,
      unreadable_file: 1,
      unlisted_folder: 1,
    })
  })

  it("refuses what is not a Slack export", () => {
    expect(() => readSlackExport(filesOf({ "notes/a.json": [] }), self)).toThrow(/not a Slack workspace export/)
  })
})
