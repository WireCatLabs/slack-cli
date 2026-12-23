import type { WireMessage } from "./map.js"

type Node = Record<string, unknown>

const isNode = (value: unknown): value is Node => typeof value === "object" && value !== null && !Array.isArray(value)
const stringOf = (value: unknown) => (typeof value === "string" ? value : "")
const listOf = (value: unknown): unknown[] => (Array.isArray(value) ? value : [])

/** Only `<` and `>` are escaped: Slack may hand plain text out with its `&` already written as `&amp;`. */
const plain = (text: string) => text.replaceAll("<", "&lt;").replaceAll(">", "&gt;")

/** The words inside one line of rich text, written as Slack writes them in a message's `text`. */
const inlineOf = (node: Node): string | undefined => {
  switch (node.type) {
    case "text":
      return plain(stringOf(node.text))
    case "link":
      return node.text ? `<${stringOf(node.url)}|${plain(stringOf(node.text))}>` : `<${stringOf(node.url)}>`
    case "user":
      return `<@${stringOf(node.user_id)}>`
    case "channel":
      return `<#${stringOf(node.channel_id)}>`
    case "usergroup":
      return `<!subteam^${stringOf(node.usergroup_id)}>`
    case "broadcast":
      return `<!${stringOf(node.range)}>`
    case "emoji":
      return `:${stringOf(node.name)}${node.skin_tone ? `::skin-tone-${node.skin_tone}` : ""}:`
    case "date":
      return plain(stringOf(node.fallback))
    case "color":
      return stringOf(node.value)
    default:
      return undefined
  }
}

const RICH_LINES = new Set(["rich_text_section", "rich_text_quote", "rich_text_preformatted"])

/** Controls to press, and how a block looks: no words of the message. */
const CONTROL = /button|select|overflow|picker|checkboxes|_input$/
const NOT_WORDS = new Set(["actions", "accessory", "confirm", "placeholder", "style", "icon", "hero_image"])
/** Fields Slack shows as they are; the text of a nested object is found on the way down. */
const SHOWN = new Set([
  "text",
  "title",
  "subtitle",
  "caption",
  "label",
  "header",
  "question",
  "description",
  "alt_text",
])

const richLine = (node: Node) =>
  listOf(node.elements)
    .map((one) => (isNode(one) ? (inlineOf(one) ?? linesOf(one).join(" ")) : ""))
    .join("")

/**
 * The lines a block shows, top to bottom. Slack adds block types often
 * (https://docs.slack.dev/reference/block-kit/blocks/), so a block is walked by the fields that hold words and not by
 * its type: a new one is read too.
 */
const linesOf = (value: unknown): string[] => {
  if (Array.isArray(value)) return value.flatMap(linesOf)
  if (!isNode(value)) return []
  const type = stringOf(value.type)
  if (CONTROL.test(type)) return []
  if (RICH_LINES.has(type)) return [richLine(value)]
  if (type === "rich_text_list")
    return listOf(value.elements).map((one, at) => {
      const mark = value.style === "ordered" ? `${Number(value.offset ?? 0) + at + 1}.` : "•"
      return `${mark} ${linesOf(one).join("\n")}`
    })
  if (type === "table" || type === "data_table")
    return [
      ...(value.caption ? [plain(stringOf(value.caption))] : []),
      ...listOf(value.rows).map((row) =>
        listOf(row)
          .map((cell) => linesOf(cell).join(" "))
          .join(" | "),
      ),
    ]
  return Object.entries(value).flatMap(([key, inner]) => {
    if (NOT_WORDS.has(key)) return []
    if (typeof inner !== "string") return linesOf(inner)
    if (!SHOWN.has(key) || !inner) return []
    return [type === "mrkdwn" || type === "markdown" ? inner : plain(inner)]
  })
}

/** Blocks that hold nothing to read, so finding no words in one is no loss. */
const WORDLESS = new Set(["divider", "actions", "context_actions", "file", "image"])

const isShared = (one: Node) => one.is_share === true || one.is_msg_unfurl === true

/** What Slack shows under a link it found in the text: the page's words, not the sender's. */
const isPreview = (one: Node) => !isShared(one) && Boolean(one.original_url ?? one.from_url)

const attachmentLines = (one: Node): string[] => {
  const lines = [
    one.pretext,
    // Who wrote a shared message stands before its words.
    isShared(one) && one.author_name ? `${stringOf(one.author_name)}: ${stringOf(one.text)}` : one.author_name,
    one.title,
    isShared(one) && one.author_name ? undefined : one.text,
    ...listOf(one.fields).flatMap((field) =>
      isNode(field) ? [[field.title, field.value].map(stringOf).filter(Boolean).join(": ")] : [],
    ),
  ]
    .map(stringOf)
    .filter(Boolean)
  const nested = shownOnce(lines.join("\n"), linesOf(one.blocks))
  const all = [...lines, ...nested, ...(one.footer ? [stringOf(one.footer)] : [])]
  return all.length > 0 ? all : [stringOf(one.fallback)].filter(Boolean)
}

/** A text as its letters and digits alone, its marks, list signs and link labels gone. */
const bare = (raw: string) => {
  const flat = raw
    .replace(/<!date\^[^<>|]*\|([^<>]*)>/g, "$1")
    .replace(/<([^<>|]*)\|[^<>]*>/g, "<$1>")
    .replaceAll("&lt;", "<")
    .replaceAll("&gt;", ">")
    .replaceAll("&amp;", "&")
  return flat.replace(/[^\p{L}\p{N}]+/gu, "").toLowerCase() || flat.replace(/\s+/g, "")
}

/** `lines`, or none when `said` already has them all in this order: Slack repeats most texts in a block. */
const shownOnce = (said: string, lines: readonly string[]): string[] => {
  const whole = bare(said)
  let from = 0
  for (const line of lines) {
    const words = bare(line.replace(/^(•|\d+\.) /, ""))
    const at = whole.indexOf(words, from)
    if (at < 0) return [...lines]
    from = at + words.length
  }
  return []
}

export interface Words {
  text: string
  /** Block types that show something this version found no words in. */
  unread: string[]
  /** Link previews left out of the text. */
  previews: number
}

/**
 * Everything a message says, in Slack's mrkdwn: its `text`, then what its blocks and attachments say beyond it. An
 * integration's `text` is often only a short notice of what its blocks or attachments hold.
 */
export const wordsOf = (wire: WireMessage): Words => {
  let text = wire.text ?? ""
  const say = (lines: readonly string[]) => {
    text = [text, ...shownOnce(text, lines.filter(Boolean))].filter(Boolean).join("\n")
  }
  const unread = new Set<string>()
  for (const block of listOf(wire.blocks).filter(isNode)) {
    const lines = linesOf(block).filter(Boolean)
    const type = stringOf(block.type) || "unknown"
    if (lines.length === 0 && !WORDLESS.has(type) && type !== "rich_text") unread.add(type)
    say(lines)
  }
  const attached = listOf(wire.attachments).filter(isNode)
  const previews = text ? attached.filter(isPreview) : []
  for (const one of attached) if (!previews.includes(one)) say(attachmentLines(one))
  return { text, unread: [...unread], previews: previews.length }
}
