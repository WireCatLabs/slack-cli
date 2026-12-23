import { describe, expect, it } from "vitest"
import { messageOf, peopleIn, type WireMessage } from "./map.js"

const names = new Map([["U0SYNTH01", "Ana"]])
const read = (wire: Partial<WireMessage> & Record<string, unknown>) =>
  messageOf("C0SYNTH01", { ts: "1700000050.000100", user: "U0SYNTH01", ...wire }, { user: "U0", team: "T0" }, names)

const mrkdwn = (text: string) => ({ type: "mrkdwn", text })
const rich = (...elements: unknown[]) => ({ type: "rich_text", elements })
const line = (...elements: unknown[]) => ({ type: "rich_text_section", elements })
const word = (text: string, style = {}) => ({ type: "text", text, style })

/** One of each block type Slack documents that shows words (https://docs.slack.dev/reference/block-kit/blocks/). */
const BLOCKS: Record<string, [block: Record<string, unknown>, text: string]> = {
  section: [{ text: mrkdwn("*Down*"), fields: [mrkdwn("db-1"), mrkdwn("97%")] }, "*Down*\ndb-1\n97%"],
  header: [{ text: { type: "plain_text", text: "Deploy <2>" } }, "Deploy <2>"],
  context: [{ elements: [{ type: "image", alt_text: "logo" }, mrkdwn("host db-1")] }, "logo\nhost db-1"],
  markdown: [{ text: "**Done** today" }, "**Done** today"],
  rich_text: [
    rich(
      line(word("Hi "), { type: "user", user_id: "U0SYNTH01" }, word(" & all")),
      { type: "rich_text_list", style: "ordered", elements: [line(word("one")), line(word("two"))] },
      { type: "rich_text_preformatted", elements: [word("a < b")] },
    ),
    "Hi @Ana & all\n1. one\n2. two\na < b",
  ],
  table: [{ rows: [[{ type: "raw_text", text: "Region" }, rich(line(word("Sold")))]] }, "Region | Sold"],
  data_table: [{ caption: "Sales", rows: [[{ type: "raw_number", value: 1, text: "1" }]] }, "Sales\n1"],
  video: [{ title: { type: "plain_text", text: "Demo" }, video_url: "https://example.com" }, "Demo"],
  alert: [{ text: mrkdwn("Trial ends") }, "Trial ends"],
  card: [
    { title: mrkdwn("MDR"), body: mrkdwn("Badge"), actions: [{ type: "button", text: mrkdwn("Go") }] },
    "MDR\nBadge",
  ],
  carousel: [{ elements: [{ type: "card", title: mrkdwn("First") }] }, "First"],
  container: [{ title: mrkdwn("Bulk"), child_blocks: [{ type: "section", text: mrkdwn("Row") }] }, "Bulk\nRow"],
  layout: [{ rows: [{ items: [{ block: { type: "section", text: mrkdwn("Stage") } }] }] }, "Stage"],
  plan: [
    { title: "Thinking", tasks: [{ title: "Fetched", output: rich(line(word("Loaded"))) }] },
    "Thinking\nFetched\nLoaded",
  ],
  task_card: [{ title: "Weather", sources: [{ type: "url", url: "https://e.com", text: "e.com" }] }, "Weather\ne.com"],
  question: [{ questions: [{ question: "Where?", options: [{ label: "Staging" }] }] }, "Where?\nStaging"],
  data_visualization: [{ title: "Bars", chart: { type: "pie", segments: [{ label: "Kit", value: 4 }] } }, "Bars\nKit"],
  not_known_yet: [{ body: { headline: mrkdwn("New kind") } }, "New kind"],
}

describe("the words of a message", () => {
  it.each(Object.entries(BLOCKS))(
    "**are read from a %s block**, alone and beside a short text",
    (type, [block, text]) => {
      expect(read({ text: "", blocks: [{ ...block, type }] }).text).toBe(text)
      expect(read({ text: "New alert", blocks: [{ ...block, type }] }).text).toBe(`New alert\n${text}`)
    },
  )

  it("names a block in which nothing could be read, and not a divider", () => {
    const { providerMetadata } = read({ text: "x", blocks: [{ type: "divider" }, { type: "hologram", url: "u" }] })
    expect(providerMetadata).toEqual({ slack_unread_blocks: ["hologram"] })
  })

  it("**say a person's message once**, though Slack sends it as text and as rich text", () => {
    const text =
      "*Plan* for <@U0SYNTH01> in <#C1|general>: <https://e.com|the doc> &amp; <https://e.com/b>, ask <!here> :+1::skin-tone-2:\n" +
      "1. one\n2. two\n    ◦ inner\n&gt; quoted\n```a &lt; b```"
    const blocks = [
      rich(
        line(
          word("Plan", { bold: true }),
          word(" for "),
          { type: "user", user_id: "U0SYNTH01" },
          word(" in "),
          { type: "channel", channel_id: "C1" },
          word(": "),
          { type: "link", url: "https://e.com", text: "the doc" },
          word(" & "),
          { type: "link", url: "https://e.com/b" },
          word(", ask "),
          { type: "broadcast", range: "here" },
          word(" "),
          { type: "emoji", name: "+1", skin_tone: 2 },
        ),
        { type: "rich_text_list", style: "ordered", elements: [line(word("one")), line(word("two"))] },
        { type: "rich_text_list", style: "bullet", indent: 1, elements: [line(word("inner"))] },
        { type: "rich_text_quote", elements: [word("quoted")] },
        { type: "rich_text_preformatted", elements: [word("a < b")] },
      ),
    ]
    expect(read({ text, blocks }).text).toBe(read({ text }).text)
  })

  it("**keep a shared message** with who wrote it beside the sender's own words", () => {
    const shared = { is_share: true, author_name: "Boris", text: "Contract ends Friday", fallback: "[Nov 1] boris: …" }
    expect(read({ text: "see this", attachments: [shared] }).text).toBe("see this\nBoris: Contract ends Friday")
  })

  it("**keep every part of an integration's attachment**, once", () => {
    const alert = {
      pretext: "Alert",
      title: "db-1",
      text: "disk 97%",
      fallback: "disk 97%",
      fields: [{ title: "Env", value: "prod" }],
      blocks: [
        { type: "section", text: mrkdwn("disk 97%") },
        { type: "section", text: mrkdwn("since noon") },
      ],
    }
    expect(read({ text: "New alert", attachments: [alert] }).text).toBe(
      "New alert\nAlert\ndb-1\ndisk 97%\nEnv: prod\ndisk 97%\nsince noon",
    )
    expect(read({ text: "disk 97%", attachments: [{ text: "disk 97%" }] }).text).toBe("disk 97%")
    expect(read({ text: "", attachments: [{ fallback: "only this" }] }).text).toBe("only this")
  })

  it("leave a link's preview out of the text and count it", () => {
    const preview = { from_url: "https://e.com", original_url: "https://e.com", title: "Example", text: "A page" }
    const message = read({ text: "<https://e.com>", attachments: [preview] })
    expect(message.text).toBe("https://e.com")
    expect(message.providerMetadata).toEqual({ slack_link_previews: 1 })
  })

  it("**survive a shape Slack never documented**, and name the people in them", () => {
    expect(read({ text: "ok", blocks: "none", attachments: [null, 3, { fields: "x" }] }).text).toBe("ok")
    const blocks = [{ type: "section", text: mrkdwn("ask <@U0SYNTH09>") }]
    expect(peopleIn({ ts: "1.0", text: "", blocks })).toEqual(["U0SYNTH09"])
  })
})
