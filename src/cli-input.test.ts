import assert from "node:assert/strict"
import test from "node:test"
import { spawnSync } from "node:child_process"
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import { join } from "node:path"

function setup(t: { after: (fn: () => void) => void }) {
    const dir = mkdtempSync(join(tmpdir(), "cli-input-"))
    t.after(() => rmSync(dir, { recursive: true, force: true }))
    const file = join(dir, "tasks.json")
    const run = (...args: string[]) => spawnSync(process.execPath, ["--import", "tsx", "src/cli.ts", ...args], {
        encoding: "utf8", timeout: 10000, env: { ...process.env, TODO_CLI_DATA_FILE: file }
    })
    return { file, run }
}

test("only real calendar dates are accepted as due dates", t => {
    const { file, run } = setup(t)
    for (const date of ["20261399", "20260230", "20270229", "00000101", "2026-01-01"]) {
        const result = run("add", "Task", "--due", date)
        assert.equal(result.status, 1, date)
        assert.match(result.stderr, /real date/)
    }
    assert.equal(existsSync(file), false)
    assert.equal(run("add", "Task", "--due", "20280229").status, 0)
    assert.equal(run("edit", "1", "Task", "--due", "20280230").status, 1)
    assert.equal(JSON.parse(readFileSync(file, "utf8"))[0].dueDate, 20280229)
})

test("tasks from old files without newer fields can be listed and filtered", t => {
    const { file, run } = setup(t)
    writeFileSync(file, '[{"id":1,"title":"Old","completed":false}]')
    for (const args of [["list"], ["list"], ["list", "--sort", "due"]]) {
        const result = run(...args)
        assert.equal(result.status, 0, result.stderr)
        assert.match(result.stdout, /\[MEDIUM\]\S* Old\n/)
    }
    const filtered = run("list", "--tag", "x")
    assert.equal(filtered.status, 0, filtered.stderr)
    assert.doesNotMatch(filtered.stdout, /Old/)
})
