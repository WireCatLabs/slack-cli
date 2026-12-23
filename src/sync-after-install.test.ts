import { mkdtempSync } from "node:fs"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { syncAfterInstallCases } from "@wirecat/cli-core/testing"
import { beforeAll, describe, it } from "vitest"
import { FAKE_TOKEN, fakeSlack } from "./testing/fake-slack.js"
import { runCli } from "./testing/harness.js"
import { remembered, workspace } from "./testing/workspace.js"

beforeAll(() => {
  const state = mkdtempSync(join(tmpdir(), "slack-install-"))
  process.env.WCSLACK_STATE_DIR = state
  process.env.MESSAGING_STORE = join(state, "wirecat.db")
  remembered()
})

describe("sync runs right after install, whatever the shared WireCat config holds", () => {
  for (const one of syncAfterInstallCases({
    sync: ["personal", "messages", "sync", "general", "--pause", "1ms"],
    run: (argv, env) => runCli(argv, { service: fakeSlack({}, FAKE_TOKEN, workspace()), env }),
    refusedUnderReadOnly: ["personal", "messages", "send", "general", "hello"],
    profileLevels: { variable: "WCSLACK_CONFIG_DIR", keys: ["messages"] },
  }))
    it(one.name, () => one.run())
})
