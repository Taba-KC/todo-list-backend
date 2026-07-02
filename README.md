# Todo List — Backend API

A REST API for a small team's Todo List, built with **Node.js** and **Express**. It exposes CRUD endpoints for todo items, validates incoming data, and persists everything to a **SQLite** database so tasks survive server restarts.

This repository is the backend only. The React frontend lives in a separate repository and talks to this API over HTTP.

## Tech stack

| Choice | Why |
| --- | --- |
| **Express 5** | Minimal, well-understood routing for a small REST API — no framework overhead we wouldn't use. |
| **SQLite** (via `better-sqlite3`) | Real persistence with zero setup. See [Data storage](#data-storage) for the full reasoning. |
| **Yup** | Declarative schema validation, so the rules live in one place instead of scattered `if` checks. |
| **Jest + Supertest** | Integration tests that exercise the real endpoints against a real (in-memory) database. See [Testing](#testing). |
| **CORS** | The frontend runs on a different origin (port 5173) from the API (port 5000), so cross-origin requests are allowed explicitly. |

## Prerequisites

- **Node.js 20 or newer** (developed on Node 24)
- **npm**

## Setup and running

```bash
# 1. Install dependencies
npm install

# 2. Start the server
npm start

# ...or start with auto-reload during development
npm run dev
```

The server starts on **http://localhost:5000**. The SQLite database file (`db/todos.db`) is created automatically on first run — there is no separate migration or setup step.

To confirm it's up, open http://localhost:5000/ and you should see `{ "message": "Backend is running!" }`.

> **Note on the native module:** `better-sqlite3` ships a prebuilt binary that `npm install` downloads automatically. If your npm version blocks install scripts, approve it once with `npm approve-scripts better-sqlite3` or run `npm rebuild better-sqlite3`.

## Data storage

The application stores todos in a **SQLite** database (`db/todos.db`), accessed through the `better-sqlite3` driver.

SQLite was chosen deliberately over the other permitted options:

- **In-memory / JSON file** would have been simpler, but an in-memory array loses everything on restart (the exact problem this needs to avoid), and a hand-rolled JSON file gives no querying, no constraints, and no concurrency safety.
- **MySQL / PostgreSQL** are excellent for production but require the reviewer to install and run a database server before the app will start — friction for an assessment that should "run locally" with minimal effort.

SQLite sits in the middle: a real, file-based relational database with proper types and constraints, but no server and no configuration — the file is created on first run and travels with the repo. `better-sqlite3` was chosen specifically because its **synchronous** API keeps the route handlers simple and readable, and the database runs in **WAL mode** for better durability and concurrency.

The database file is intentionally **not committed** — it is generated at runtime and listed in `.gitignore`.

### Data model

| Field | Type | Required | Notes |
| --- | --- | --- | --- |
| `id` | TEXT (UUID) | Yes | Primary key, generated with `crypto.randomUUID()`. |
| `title` | TEXT | Yes | The task title. Cannot be empty. |
| `description` | TEXT | No | Defaults to an empty string. |
| `completed` | INTEGER (0/1) | Yes | Stored as 0/1 (SQLite has no native boolean) with a `CHECK` constraint; converted to a real `true`/`false` in every API response. |
| `dueDate` | TEXT (ISO date) | No | Optional, nullable. See [Assumptions](#assumptions-and-decisions). |
| `createdAt` | TEXT (ISO timestamp) | Yes | Set by the server when the todo is created. |

**Why UUID string ids instead of auto-incrementing integers:** UUIDs are unique without the database coordinating a counter, they don't reveal how many records exist, and the client gets a stable id immediately. The spec allows `id` to be a string or a number, so this is a valid choice.

## API reference

Base URL: `http://localhost:5000/api/todos`

| Method | Endpoint | Description | Success response |
| --- | --- | --- | --- |
| `GET` | `/api/todos` | Retrieve all todos | `200` — array of todos |
| `GET` | `/api/todos/:id` | Retrieve one todo | `200` — the todo, or `404` if not found |
| `POST` | `/api/todos` | Create a todo | `201` — the created todo |
| `PUT` | `/api/todos/:id` | Update a todo | `200` — the updated todo, or `404` if not found |
| `DELETE` | `/api/todos/:id` | Delete a todo | `200` — success message, or `404` if not found |

### Example — create a todo

```bash
curl -X POST http://localhost:5000/api/todos \
  -H "Content-Type: application/json" \
  -d '{ "title": "Buy groceries", "description": "Milk and bread" }'
```

```json
{
  "id": "b1091dc0-9a1c-4f35-b01b-1b7e6d465263",
  "title": "Buy groceries",
  "description": "Milk and bread",
  "completed": false,
  "dueDate": null,
  "createdAt": "2026-07-01T10:31:04.791Z"
}
```

## Validation and error handling

**Validation (Yup):** Requests to create or update a todo pass through validation middleware before reaching the controller.

- Creating a todo **requires a non-empty `title`** (whitespace-only titles are rejected). `description`, `completed`, and `dueDate` are optional.
- Updating a todo allows any subset of fields, but a supplied `title` still cannot be empty.
- Validation failures return **`400`** with a JSON `errors` array, so the frontend can show a useful message.

**Errors:** Two safety nets sit at the end of the middleware chain:

- Unknown routes return a clean **`404`** JSON response rather than Express's default HTML page.
- A central error handler returns **`400`** for malformed JSON bodies and a generic **`500`** for anything unexpected — the full error is logged server-side, but internal details are never sent to the client.

## Testing

Testing is a first-class part of this project. The suite uses **Jest** and **Supertest** to fire real HTTP requests at the Express app and assert on status codes and response bodies.

```bash
npm test
```

**15 tests** cover the full API surface:

- listing todos (empty and populated)
- creating todos, including field defaults
- rejecting empty and missing titles (`400`)
- fetching, updating, completing, and deleting by id
- `404`s for ids that don't exist
- the `404` unknown-route and `400` malformed-JSON error paths

Each test runs against an **isolated in-memory SQLite database** (`DB_PATH=':memory:'`) and starts from a clean table, so the suite is fast, repeatable, and never touches your real `todos.db`. This is why the app is split into `app.js` (the Express app) and `server.js` (the process that listens) — Supertest can drive the app in-process without binding a port.

## Project structure

```
backend/
├── app.js                     # Express app: middleware + routes (exported for tests)
├── server.js                  # Entry point: starts the HTTP server
├── controllers/
│   └── todoController.js       # Request/response handling per endpoint
├── routes/
│   └── todoRoutes.js           # Maps HTTP routes to controllers + validation
├── middleware/
│   ├── validateTodo.js         # Yup schemas for create/update
│   └── errorHandler.js         # 404 fallback + central error handler
├── db/
│   ├── db.js                   # Opens SQLite, creates the todos table
│   └── todoModel.js            # All SQL queries (the data-access layer)
└── tests/
    └── todos.test.js           # Jest + Supertest integration tests
```

The layers are kept separate on purpose: routes decide *where* a request goes, controllers decide *what* the response is, and the model is the only place that knows SQL. That keeps each file small and makes the data layer swappable — moving from SQLite to Postgres later would only touch `db/`.

## Assumptions and decisions

- **`dueDate` is an optional extra.** The assessment's data model lists id, title, description, completed, and createdAt. We added `dueDate` to support the "due dates" bonus feature. It is fully optional — a todo can be created with just a title — so it never gets in the way of the core requirements.
- **`PUT` is used for partial updates.** The spec allows "PUT or PATCH." `PUT /api/todos/:id` accepts a subset of fields (for example, the frontend's complete/incomplete toggle sends only `completed`). This is closer to PATCH semantics, chosen so the frontend has a single, simple update endpoint.
- **The server runs on port 5000** (overridable via the `PORT` environment variable) and **CORS is open**, because the frontend is served from a different origin during development.
- **Ids are server-generated.** Clients never supply an id; the server assigns one on creation to guarantee uniqueness.
