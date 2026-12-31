# Todo CLI

A small, local-first task manager that runs directly from the terminal.

I built Todo CLI as a practical TypeScript project to manage tasks without relying on a web interface, external service, or database server. The goal was to keep the application simple while still supporting the features I actually need from a command-line task manager.

The application can be used interactively or entirely through CLI commands.

![Task list with priorities, due dates and tags](docs/images/list.png)

![Task details](docs/images/details.png)

The tasks in the pictures are made up.

## Features

* Interactive terminal UI
* Add, edit, complete, and delete tasks
* Task priorities: `low`, `medium`, `high`
* Due dates
* Multiple tags per task
* Filter tasks by priority, tag, or completion status
* Sort tasks by due date, priority, creation time, or ID
* Persistent local JSON storage
* Global `todo` command
* Works independently without an internet connection

## Tech Stack

* **TypeScript**
* **Node.js**
* **npm**
* **JSON** for local persistence
* **Git / GitHub**
* Terminal-based user interface

## Project Structure

```text
todo-cli/
├── src/
│   ├── cli.ts
│   ├── panel.ts
│   ├── panel-command.ts
│   ├── storage.ts
│   └── task.ts
├── data/
│   └── tasks.json
├── package.json
├── package-lock.json
├── tsconfig.json
├── .gitignore
└── README.md
```

### `src/cli.ts`

Contains the command-line interface and interactive terminal UI.

It handles:

* CLI command parsing
* Task creation
* Task editing
* Task completion
* Task deletion
* Filtering
* Sorting
* Interactive navigation
* Task detail views
* Keyboard input

Running `todo` without a command opens the interactive interface.

### `src/storage.ts`

Responsible for reading and writing task data.

Tasks are stored in a per-user JSON file. See [Data location](#data-location).

### `src/task.ts`

Defines the TypeScript task model and priority type.

The current task structure is:

```ts
export type Priority = "low" | "medium" | "high"

export interface Task {
    id: number
    title: string
    completed: boolean
    priority: Priority
    dueDate: number | null
    tags: string[]
    createdAt: string
}
```

## Installation

Use Node.js 20 or newer with npm. Install the prebuilt tarball for a published
release. For example, once v1.1.0 is published:

```bash
npm install -g https://github.com/bbnet90/todo-cli/releases/download/v1.2.1/todo-cli-1.2.1.tgz
```

To verify the downloaded bytes before installing, run these commands in an
empty directory with Git Bash or a Linux shell:

```bash
version=1.2.1
base="https://github.com/bbnet90/todo-cli/releases/download/v$version"
archive="todo-cli-$version.tgz"
curl -fLO "$base/$archive" &&
  curl -fLO "$base/SHA256SUMS" &&
  sha256sum -c SHA256SUMS &&
  npm install -g "./$archive"
```

Installing from a `git+https` URL is unsupported. It runs the TypeScript build
on the user's machine, where the compiler or Node type definitions may be
missing. The release tarball includes the compiled JavaScript.

Verify the installed command without reading your own tasks:

```bash
work=$(mktemp -d)
TODO_CLI_DATA_FILE="$work/tasks.json" todo panel --json
test ! -e "$work/tasks.json"
rmdir "$work"
```

The output matches the empty-panel JSON example below.

The prepare script compiles the TypeScript source during `npm ci`. For a
development checkout, use `npm link` after `npm ci` to put the same `todo`
executable on your PATH. Rebuild after editing with `npm run build`.

## Interactive Mode

Running:

```bash
todo
```

opens the interactive interface.

Example:

```text
TODO LIST
────────────────────────────────

❯ [ ] #1 [HIGH] C ödevi  2026-09-25  (university, c)
  [ ] #2 [MEDIUM] Git çalış
  [✓] #3 [LOW] README yaz

↑ ↓ Navigate   Enter Open   q Quit
```

The interface can be navigated with the arrow keys.

Press `Enter` to open a task or select `+ Add Note`.

Inside a task:

```text
TASK DETAILS
────────────────────────────────

❯ Title: C ödevi
  Priority: HIGH
  Due Date: 2026-09-25
  Tags: university, c
  Status: Pending
  Done
  Delete
  Back

↑ ↓ Navigate   Enter Select   Esc Back
```

## CLI Usage

### Start interactive mode

```bash
todo
```

### Add a task

```bash
todo add "C ödevi"
```

### Add a task with priority

```bash
todo add "C ödevi" --priority high
```

Available priorities:

```text
low
medium
high
```

### Add a due date

Due dates use the `YYYYMMDD` format:

```bash
todo add "C ödevi" --due 20260925
```

The date is displayed as:

```text
2026-09-25
```

### Add tags

Multiple tags can be assigned to a task:

```bash
todo add "C ödevi" --tag university --tag c
```

### Combine options

```bash
todo add "C ödevi" \
  --priority high \
  --due 20260925 \
  --tag university \
  --tag c
```

### List tasks

```bash
todo list
```

### Filter by priority

```bash
todo list --priority high
```

### Filter by tag

```bash
todo list --tag university
```

### Show pending tasks

```bash
todo list --pending
```

### Show completed tasks

```bash
todo list --completed
```

Filters can also be combined:

```bash
todo list --tag university --priority high --pending
```

### Sort tasks

Sort by due date:

```bash
todo list --sort due
```

Sort by priority:

```bash
todo list --sort priority
```

Sort by creation time:

```bash
todo list --sort created
```

Sort by ID:

```bash
todo list --sort id
```

### Complete a task

```bash
todo done 1
```

### Edit a task

```bash
todo edit 1 "C ödevini teslim et"
```

Options can also be changed while editing:

```bash
todo edit 1 "C ödevini teslim et" \
  --priority high \
  --due 20260928 \
  --tag university \
  --tag programming
```

### Delete a task

```bash
todo delete 1
```

### Delete all tasks

```bash
todo clear
```

### Show help

```bash
todo help
```

`todo add`, `list`, `done`, `edit`, `delete`, and `clear` each support
`-h` and `--help` before accessing storage. For example, `todo clear --help`
prints usage and leaves the task file untouched. Unknown options exit with
status 1 and a diagnostic on stderr.

## Data Storage

Todo CLI currently uses a local JSON file instead of a database.

Example:

```json
[
  {
    "id": 1,
    "uid": "9bb3af07-a130-421c-b66d-22ca2d99ddd3",
    "title": "C ödevi",
    "completed": false,
    "priority": "high",
    "dueDate": 20260925,
    "tags": [
      "university",
      "c"
    ],
    "createdAt": "2026-09-21T18:30:00.000Z"
  }
]
```

This keeps the project easy to inspect and removes the need for a database server or external service.

### Data location

- Windows uses `%APPDATA%\todo-cli\tasks.json`, falling back to
  `AppData\Roaming\todo-cli\tasks.json` under your home directory when APPDATA is unset.
- Linux and other systems use `$XDG_DATA_HOME/todo-cli/tasks.json` when
  XDG_DATA_HOME is absolute, otherwise `~/.local/share/todo-cli/tasks.json`.
- Set `TODO_CLI_DATA_FILE` to override either default. A relative override
  resolves against the current working directory. An empty or unset value
  selects the platform default. An override never imports package-local tasks.

The new default survives npm updates and uninstall/reinstall. If only the old
package-local `data/tasks.json` exists, viewing tasks reads that file in place.
The first successful change imports its tasks into the user file and leaves the
original untouched. When both files exist, the user file wins, even if empty.

**Upgrading from 1.0.0:** Back up the old package's `data/tasks.json` before
replacing or uninstalling that package. npm may delete it before 1.1.0 gets a
chance to migrate it. If that happens, restore your backup to the new data path
before adding tasks.

Task numbers follow list order and close up after a deletion. Each stored task
also has a permanent UUID (`uid`). An open editor uses this identity if another
terminal renumbers the list. When its task disappears, the editor returns to
the list with a warning. In a user file or explicit override, the first ordinary read or mutation
assigns missing UIDs under the write lock. When displaying a package-local
fallback, missing identities stay in memory until the first change. Panel commands leave the file alone.

Each mutation exclusively creates `<data-file>.lock`, reads the current tasks,
and renames a flushed sibling temporary file over the original. Writers retry
for up to five seconds. Short-lived PID/UUID claim files coordinate lock
creation and stale-lock cleanup. A dead owner's lock can be reclaimed, as can
an incomplete owner record older than 30 seconds. A live PID keeps its lock
regardless of age. Use a local filesystem and the same OS PID namespace for
all writers. Network shares and other programs editing the JSON do not
participate in these guarantees.

## Git Ignore Policy

The repository does not track generated or machine-specific files.

Ignored files include:

```text
node_modules/
data/tasks.json

src/*.js
src/*.js.map
src/*.d.ts
src/*.d.ts.map
```

The repository therefore contains the TypeScript source rather than generated build artifacts or personal task data.

After cloning the repository, dependencies and generated files can be recreated locally with:

```bash
npm ci
npm test
```

## Design Decisions

### Local-first

Todo CLI does not require:

* An account
* An internet connection
* A web server
* A remote database
* A third-party API

Tasks remain on the local machine.

### TypeScript source

The application is written in TypeScript to provide:

* Static typing
* Explicit task models
* Safer command handling
* Easier maintenance as the project grows

### JSON persistence

JSON was chosen deliberately for the current version.

For a small personal task manager, a JSON file is enough to provide persistent storage without adding database complexity.

The storage layer is separated from the CLI, so the persistence implementation can be changed independently in the future if needed.

## Project Status

Todo CLI is a complete standalone project.

It is usable both as a normal command-line application and as an interactive terminal application.

The project was also built as a practical exercise in:

* TypeScript
* Node.js CLI development
* File-based persistence
* Terminal input handling
* Argument parsing
* Data modeling
* Git workflow
* Global CLI installation

## Read-only task panel

`todo panel` prints a Turkish summary to stdout. Use `--json` for a single
line of JSON. For example, a missing task file produces:

```json
{"title":"Yapılacaklar","lines":["Görev yok.","Eklemek için: todo add \"Başlık\""],"open":["todo"]}
```

Pending tasks are ordered by earliest due date, then priority and ID. The
default limit is 5 tasks. Pass `--limit N` (1–20) to change it. Overdue counts
use today's local date unless you pass a calendar date with `--today YYYYMMDD`.
An unreadable or corrupt file yields an error on stderr and exit code 1.

### Task list for Command Center

`todo panel --list` prints one line of JSON in the Command Center list format
(`{"rows":[...]}`) for the dashboard block: open tasks first (due date, then
priority, then ID; at most 40), followed by the 10 most recent completed tasks.
Each row has `text` (`#ID title`, with `! ` in front for high priority), `done`,
and a `value` with the due date as `DD.MM` (`DD.MM gecikti` for overdue open
tasks). It is read-only like the panel, accepts only `--today YYYYMMDD`, and
prints `{"rows":[]}` when there are no tasks.

## Command Center integration

`todo panel --describe` prints the **format 1** registration contract as one UTF-8 JSON line. Run it on its own during installation. It leaves the task file untouched, even when the file is missing or corrupt.

```json
{"format":1,"id":"todo","title":"Yapılacaklar","kind":"command","panel":["todo","panel","--json"],"list":["todo","panel","--list"],"open":["todo"],"version":"1.2.1"}
```

| Field | Meaning |
| --- | --- |
| `format` | Registration contract version. |
| `id` | Stable panel identifier. |
| `title` | Display name shared with the task summary. |
| `kind` | `command` identifies a panel supplied by a CLI. |
| `panel` | Executable and arguments to fetch the current summary. |
| `list` | Executable and arguments to fetch the task list rows (`todo panel --list`). |
| `open` | Executable and arguments to launch the interactive task manager. |
| `version` | Installed Todo CLI version from its `package.json`. |

For command-center 0.2 or newer **with command-panel support**, add this to its
`config.toml`. Make sure the dashboard's PATH includes the installed `todo`
executable.

```toml
[[command_panel]]
id = "todo"
title = "Yapılacaklar"
panel = ["todo", "panel", "--json"]
list = ["todo", "panel", "--list"]
open = ["todo"]
```

Panels must stay read-only and fast. Displaying this panel reads the task file
without creating directories, saving data, or opening the interactive UI.
Opening it explicitly launches the normal interactive task manager.

## License

MIT. See [LICENSE](LICENSE).
