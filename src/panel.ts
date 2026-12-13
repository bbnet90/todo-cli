import type { Task } from "./task.js"

export const panelMetadata = { title: "Yapılacaklar", open: ["todo"] } as const

const rank = { high: 0, medium: 1, low: 2 }
const listPending = 40
const listDone = 10
const listTitle = 120

function cleanTitle(value: string) {
    return Array.from(value.replace(/[\x00-\x20\x7f-\x9f\u2028\u2029]+/gu, " ").trim())
}

function taskLine(task: Task) {
    const prefix = `${task.priority === "high" ? "!" : "•"} #${task.id} `
    const date = String(task.dueDate)
    const due = task.dueDate === null ? "" : ` · ${date.slice(6, 8)}.${date.slice(4, 6)}`
    const title = Array.from(task.title.replace(/[\x00-\x20\x7f-\x9f\u2028\u2029]+/gu, " ").trim())
    const space = 44 - prefix.length - due.length
    const text = title.length <= space ? title.join("") : title.slice(0, space - 1).join("") + "…"
    return prefix + text + due
}

export function buildPanel(tasks: readonly Task[], options: { today: number; limit?: number }) {
    const limit = Math.max(1, Math.min(20, Math.trunc(options.limit ?? 5))) || 5
    const pending = tasks.filter(task => !task.completed)
    const lines: string[] = []
    if (!tasks.length) {
        lines.push("Görev yok.", 'Eklemek için: todo add "Başlık"')
    } else {
        lines.push(`${pending.length} açık · ${tasks.length - pending.length} tamamlandı`)
        if (!pending.length) lines.push("Hepsi tamam.")
        const overdue = pending.filter(task => task.dueDate !== null && task.dueDate < options.today).length
        if (overdue) lines.push(`Gecikmiş: ${overdue}`)
        pending.sort((a, b) => (a.dueDate ?? Infinity) - (b.dueDate ?? Infinity)
            || rank[a.priority] - rank[b.priority] || a.id - b.id)
        lines.push(...pending.slice(0, limit).map(taskLine))
        if (pending.length > limit) lines.push(`+${pending.length - limit} daha`)
    }
    return { title: panelMetadata.title, lines, open: [...panelMetadata.open] }
}

/** Rows for the Command Center list contract: open tasks first (due date, priority, id), then recent completed ones. */
export function buildList(tasks: readonly Task[], options: { today: number }) {
    const pending = tasks.filter(task => !task.completed)
    pending.sort((a, b) => (a.dueDate ?? Infinity) - (b.dueDate ?? Infinity)
        || rank[a.priority] - rank[b.priority] || a.id - b.id)
    const completed = tasks.filter(task => task.completed).sort((a, b) => b.id - a.id)
    const row = (task: Task) => {
        const title = cleanTitle(task.title)
        const text = `${task.priority === "high" && !task.completed ? "! " : ""}#${task.id} `
            + (title.length <= listTitle ? title.join("") : title.slice(0, listTitle - 1).join("") + "…")
        if (task.dueDate === null) return { text: text.trimEnd(), done: task.completed }
        const date = String(task.dueDate)
        const value = `${date.slice(6, 8)}.${date.slice(4, 6)}`
            + (!task.completed && task.dueDate < options.today ? " gecikti" : "")
        return { text: text.trimEnd(), value, done: task.completed }
    }
    return { rows: [...pending.slice(0, listPending), ...completed.slice(0, listDone)].map(row) }
}
