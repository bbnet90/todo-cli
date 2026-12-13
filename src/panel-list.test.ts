import assert from "node:assert/strict"
import test from "node:test"
import { spawnSync } from "node:child_process"
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync, statSync } from "node:fs"
import { tmpdir } from "node:os"
import { join } from "node:path"
import type { Task } from "./task.js"
import { buildList } from "./panel.js"

const today = 20260102
function task(id: number, fields: Partial<Task> = {}): Task {
    return { id, priority: "medium", completed: false, title: "Görev", dueDate: null,
        tags: [], createdAt: "", ...fields }
}

test("open tasks first by date, priority and id, then recent completed ones", () => {
    const tasks = [task(9), task(8, { priority: "high" }), task(2, { dueDate: today }),
        task(6, { dueDate: 20260101, priority: "low" }), task(3, { completed: true, dueDate: 20240101 }),
        task(4, { completed: true, priority: "high" })]
    assert.deepEqual(buildList(tasks, { today }), { rows: [
        { text: "#6 Görev", value: "01.01 gecikti", done: false },
        { text: "#2 Görev", value: "02.01", done: false },
        { text: "! #8 Görev", done: false },
        { text: "#9 Görev", done: false },
        { text: "#4 Görev", done: true },
        { text: "#3 Görev", value: "01.01", done: true },
    ] })
    assert.equal(tasks[0]?.id, 9)
})

test("empty list, sanitized and clipped titles, and row limits", () => {
    assert.deepEqual(buildList([], { today }), { rows: [] })
    const rows = buildList([task(1, { title: "a\nb\t c\u0007" }), task(2, { title: "🙂".repeat(300) }),
        task(3, { title: "   " })], { today }).rows
    assert.equal(rows[0]?.text, "#1 a b c")
    assert.equal(Array.from(rows[1]?.text ?? "").length, "#2 ".length + 120)
    assert.ok(rows[1]?.text.endsWith("…"))
    assert.equal(rows[2]?.text, "#3")
    const many = Array.from({ length: 70 }, (_, i) => task(i + 1, { completed: i >= 45 }))
    const limited = buildList(many, { today }).rows
    assert.equal(limited.filter(row => !row.done).length, 40)
    assert.equal(limited.filter(row => row.done).length, 10)
    assert.equal(limited.find(row => row.done)?.text, "#70 Görev")
})

test("panel --list prints one JSON line, is read-only and rejects other options", t => {
    const dir = mkdtempSync(join(tmpdir(), "panel-list-"))
    t.after(() => rmSync(dir, { recursive: true, force: true }))
    const file = join(dir, "tasks.json")
    const run = (...args: string[]) => spawnSync(process.execPath,
        ["--import", "tsx", "src/cli.ts", "panel", ...args], {
            encoding: "utf8", timeout: 5000, stdio: ["ignore", "pipe", "pipe"],
            env: { ...process.env, TODO_CLI_DATA_FILE: file }
        })
    const empty = run("--list")
    assert.equal(empty.status, 0)
    assert.equal(empty.stderr, "")
    assert.equal(empty.stdout, '{"rows":[]}\n')
    assert.equal(existsSync(file), false)
    const raw = '[{"id":3,"title":"Ödev","dueDate":20240228}]'
    writeFileSync(file, raw)
    const before = statSync(file).mtimeMs
    const listed = run("--list", "--today", "20240229")
    assert.equal(listed.status, 0)
    assert.equal(listed.stdout, '{"rows":[{"text":"#3 Ödev","value":"28.02 gecikti","done":false}]}\n')
    assert.equal(readFileSync(file, "utf8"), raw)
    assert.equal(statSync(file).mtimeMs, before)
    for (const options of [["--json"], ["--limit", "3"]]) {
        const result = run("--list", ...options)
        assert.equal(result.status, 1)
        assert.equal(result.stdout, "")
        assert.match(result.stderr, /--list/)
    }
    writeFileSync(file, "{")
    const bad = run("--list")
    assert.equal(bad.status, 1)
    assert.equal(bad.stdout, "")
    assert.ok(bad.stderr.trim())
})
