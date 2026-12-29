# Rafiq AI — Firestore Security Specification

## 1. Data Invariants
1. **Strict Ownership**: Every document under `/users/{userId}`, `/users/{userId}/tasks/{taskId}`, and `/users/{userId}/notes/{noteId}` belongs strictly to `userId` and is unreadable and unwritable by any other user.
2. **Identity Integrity**: `ownerId` must match both the path variable `userId` and `request.auth.uid`, and can never change after creation.
3. **PII Isolation**: User email addresses and profile data live inside `/users/{userId}`, accessible only by `isOwner(userId)` (`allow list` is explicitly denied on `/users`).
4. **Master Gate**: Creating, updating, reading, or deleting tasks/notes requires `isOwner(userId)` and a valid parent document `exists(/databases/$(database)/documents/users/$(userId))` on create.
5. **No Shadow Fields**: Every `create` verifies `keys().hasAll(...) && keys().hasOnly(...)`; every `update` runs inside `isValid[Entity](incoming())` and uses `incoming().diff(existing()).affectedKeys().hasOnly(...)`.
6. **Temporal Integrity**: `createdAt == request.time` on create (immutable thereafter); `updatedAt == request.time` on create and update.
7. **Size & Type Bounds**: Every string field has explicit min/max length bounds; IDs match `^[a-zA-Z0-9_\-]+$` and length `<= 128`.

## 2. Dirty Dozen Payloads (Must Return `PERMISSION_DENIED`)
1. Unauthenticated `get` on `/users/u1/tasks/t1`.
2. User `u2` attempting `get` on `/users/u1` (PII leak attempt).
3. User `u2` attempting `list` on `/users/u1/tasks`.
4. User `u1` attempting `create` task with `ownerId: "u2"` (Identity spoofing).
5. User `u1` attempting `create` task with shadow field `isAdmin: true`.
6. User `u1` attempting `update` task changing `ownerId` or `createdAt` (Immutable field mutation).
7. User `u1` attempting `create` task with `title` length > 140 chars (Resource poisoning).
8. User `u1` attempting `create` task with invalid `priority: "urgent"` (Enum bypass).
9. User `u1` attempting `create` task with forged past `createdAt` timestamp (Temporal bypass).
10. User `u1` attempting `create` task with document ID containing spaces or > 128 chars (ID poisoning).
11. User `u1` attempting `update` note with `content` length > 3000 chars (Value poisoning).
12. Any user attempting `list` on `/users` (Blanket PII scraping).
