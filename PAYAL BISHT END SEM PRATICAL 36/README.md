# Soft Delete with ORM Hooks (Sequelize + SQLite + Express)

**Student:** Payal Bisht (`CU24250054`)  
**Course:** Full Stack End Semester Practical — Question 36

## Problem Statement

> Implement soft delete with `createdAt`, `updatedAt`, and `deletedAt` fields using ORM hooks or middleware (Sequelize or Mongoose), and exclude deleted records by default.

---

## Architecture & Implementation

This project implements reusable **Sequelize ORM soft-delete hooks** in [`src/plugins/softDeleteHooks.js`](src/plugins/softDeleteHooks.js) backed by SQLite, along with `User` and `Task` models and an Express REST API.

### Timestamp & Soft-Delete Columns

Every model (`User`, `Task`) is defined with:
- `createdAt` — managed automatically by Sequelize (`timestamps: true`)
- `updatedAt` — updated automatically on create, update, soft delete, and restore
- `deletedAt` — nullable `DATE` column (`null` for active records, timestamp when soft-deleted)

### ORM Hooks Lifecycle (`attachSoftDelete`)

1. **`beforeFind` & `beforeCount`**
   - Automatically injects `deletedAt: null` into `options.where` (safely merged with `[Op.and]` so existing `Op.or` / complex conditions are preserved).
   - Recursively filters included associations (`include`) so soft-deleted related records are also excluded by default.
   - Supports opt-in flags:
     - `{ includeDeleted: true }` — returns both active and soft-deleted records.
     - `{ onlyDeleted: true }` — returns only soft-deleted records.
2. **`beforeUpdate` & `beforeBulkUpdate`**
   - Blocks accidental updates to already soft-deleted instances unless restoring (`restore()`).
   - Excludes soft-deleted rows from bulk `Model.update(...)` calls by default.
3. **`beforeDestroy` / `afterDestroy` & `destroy()` Interception**
   - Calling `instance.destroy()` or `Model.destroy({ where })` triggers `beforeDestroy` / `beforeBulkDestroy`, sets `deletedAt = new Date()` (and updates `updatedAt`), and runs `afterDestroy` / `afterBulkDestroy` **without** removing the row from SQLite.
   - Passing `{ force: true }` performs a permanent SQL `DELETE`.
4. **`beforeRestore` / `afterRestore` & `restore()`**
   - Calling `instance.restore()` or `Model.restore({ where })` clears `deletedAt` back to `null` and updates `updatedAt`.

---

## Project Structure

```text
PAYAL BISHT END SEM PRATICAL 36/
├── src/
│   ├── config/database.js         # Sequelize + SQLite configuration
│   ├── plugins/softDeleteHooks.js # Reusable ORM hooks for soft delete & default exclusion
│   ├── models/
│   │   ├── User.js                # User model (createdAt, updatedAt, deletedAt)
│   │   ├── Task.js                # Task model (createdAt, updatedAt, deletedAt)
│   │   └── index.js               # Model initialization & associations
│   ├── app.js                     # Express REST API
│   ├── server.js                  # HTTP server entry point
│   └── demo.js                    # Interactive CLI demonstration script
└── tests/
    ├── softDelete.test.js         # Unit tests for Sequelize ORM hooks
    └── api.test.js                # Integration tests for Express endpoints
```

---

## Running Locally

```bash
npm install
```

### Run Automated Tests

```bash
npm test
```

### Run CLI Walkthrough Demo

```bash
npm run demo
```

### Start the REST API Server

```bash
npm start
```

---

## API Endpoints (`/api/tasks` and `/api/users`)

| Method | Endpoint | Behavior |
| --- | --- | --- |
| `POST` | `/api/tasks` | Create task (`createdAt`, `updatedAt` set; `deletedAt = null`) |
| `GET` | `/api/tasks` | List active tasks (deleted excluded by default; supports `?includeDeleted=true` and `?onlyDeleted=true`) |
| `GET` | `/api/tasks/trash` | List only soft-deleted tasks |
| `GET` | `/api/tasks/:id` | Get active task by ID (`404` if soft-deleted unless `?includeDeleted=true`) |
| `PATCH` | `/api/tasks/:id` | Update active task (updates `updatedAt`; `404` if soft-deleted) |
| `DELETE` | `/api/tasks/:id` | Soft delete task (`deletedAt` set; pass `?force=true` for permanent delete) |
| `POST` | `/api/tasks/:id/restore` | Restore soft-deleted task (`deletedAt` reset to `null`) |
