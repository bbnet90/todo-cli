import assert from "node:assert/strict"
import fs from "node:fs"
import { syncBuiltinESMExports } from "node:module"
import { tmpdir } from "node:os"
import { join } from "node:path"
import test from "node:test"
import { replaceFile, withFileLock } from "./file-lock.js"

for (const persistent of [false, true]) {
    test(persistent ? "persistent lock open denial times out" : "transient lock open errors are retried", t => {
        const dir = fs.mkdtempSync(join(tmpdir(), "todo-lock-"))
        const file = join(dir, "tasks.json")
        const codes = ["EPERM", "EACCES", "EBUSY"]
        const open = fs.openSync
        let attempts = 0
        t.mock.method(fs, "openSync", (...args: Parameters<typeof open>) => {
            if (args[0] === file + ".lock" && args[1] === "wx") {
                const code = codes[attempts++ % codes.length]
                if (persistent || attempts <= codes.length) throw Object.assign(new Error(code), { code })
            }
            return open(...args)
        })
        syncBuiltinESMExports()
        t.after(() => {
            t.mock.restoreAll()
            syncBuiltinESMExports()
            fs.rmSync(dir, { recursive: true, force: true })
        })
        if (persistent) {
            assert.throws(() => withFileLock(file, () => assert.fail("unexpected acquisition")),
                { message: "Timed out waiting for task file lock: " + file + ".lock" })
            assert.ok(attempts > 1)
        } else {
            assert.equal(withFileLock(file, () => "acquired"), "acquired")
            assert.equal(attempts, 4)
        }
        assert.deepEqual(fs.readdirSync(dir), [])
    })
}

for (const [name, platform, failures, expected] of [
    ["Windows replace is retried while the file is open elsewhere", "win32", 3, 4],
    ["Windows replace gives up when the file stays open", "win32", Infinity, null],
    ["permission errors on other systems are not retried", "linux", Infinity, 1]
] as const) {
    test(name, t => {
        const dir = fs.mkdtempSync(join(tmpdir(), "todo-replace-"))
        const from = join(dir, "new")
        const to = join(dir, "tasks.json")
        fs.writeFileSync(from, "new")
        fs.writeFileSync(to, "old")
        const codes = ["EPERM", "EACCES", "EBUSY"]
        const rename = fs.renameSync
        let attempts = 0
        t.mock.method(fs, "renameSync", (...args: Parameters<typeof rename>) => {
            const code = codes[attempts++ % codes.length]
            if (attempts <= failures) throw Object.assign(new Error(code), { code })
            return rename(...args)
        })
        syncBuiltinESMExports()
        t.after(() => {
            t.mock.restoreAll()
            syncBuiltinESMExports()
            fs.rmSync(dir, { recursive: true, force: true })
        })
        if (failures === Infinity) {
            assert.throws(() => replaceFile(from, to, platform), /EPERM|EACCES|EBUSY/)
            assert.equal(fs.readFileSync(to, "utf8"), "old")
        } else {
            replaceFile(from, to, platform)
            assert.equal(fs.readFileSync(to, "utf8"), "new")
        }
        if (expected === null) assert.ok(attempts > 1)
        else assert.equal(attempts, expected)
    })
}
