# Security Specification — Yasemin BALTA Portalı

## Data Invariants
1. Public visitors (students) may read only non-PII class records (`portalMeta`, `students` with masked surname initials, `homework`, `homeworkChecks`, `attendance`, `games`, `lessonPlans`, `resources`).
2. Private student fields (`lastName`, `teacherNote`) are isolated in `studentPrivate/{studentId}` and readable/writable only by verified admin.
3. All write operations (`create`, `update`, `delete`) require verified admin identity (`email_verified == true` and email matching `yaseminbalta2016@gmail.com` or UID present in `admins`).
4. Every document ID matches `^[a-zA-Z0-9_\-]+$` with length <= 128.
5. External URLs (`games.url`, `resources.url`, `lessonPlans.resourceUrl`) must start with `http://` or `https://` (or be empty for optional links).
6. Timestamps (`createdAt`, `updatedAt`) are strictly checked against `request.time`; `createdAt` and `authorId` are immutable on update.
7. Every create checks `hasAll` and `hasOnly`; every update checks `isValid[Entity]` first and `affectedKeys().hasOnly(...)`.

## Dirty Dozen Payloads (Must All Return PERMISSION_DENIED)
1. Unauthenticated write to `students/s1`.
2. Non-admin verified user write to `homework/hw1`.
3. Spoofed unverified email matching admin email writing to `games/g1`.
4. Shadow field (`isAdmin: true`) injected into `students/s1` create.
5. Oversized `title` (500 chars) on `homework/hw1`.
6. Malicious `javascript:alert(1)` URL on `games/g1`.
7. Malicious `data:text/html,...` URL on `resources/r1`.
8. Non-admin read of `studentPrivate/s1` (PII isolation breach).
9. Poisoned 200-char document ID with invalid symbols on `students/...`.
10. Client-forged `createdAt` timestamp not equal to `request.time`.
11. Mutating `authorId` or `createdAt` during an `update` on `homework/hw1`.
12. Invalid enum value `status: "hacked"` on `attendance/a1` or `homeworkChecks/c1`.
