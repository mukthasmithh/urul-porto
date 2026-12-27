# Security Specification — Lanyard Portfolio Cloud Sync

## 1. Data Invariants
1. **Strict Owner Isolation**: Every document under `/users/{userId}`, `/users/{userId}/portfolios/{portfolioId}`, and `/users/{userId}/portfolios/{portfolioId}/media/{mediaId}` can only be read, listed, created, updated, or deleted by the authenticated, email-verified user whose `request.auth.uid == userId`.
2. **Master Gate Relational Sync**: Access to any `media` document requires verifying via `get()` that the parent portfolio document `/users/{userId}/portfolios/{portfolioId}` exists and belongs to `request.auth.uid`.
3. **No PII Exposure**: `UserProfile` stores only `ownerId`, optional `displayName`, and timestamps—no email, phone, or address fields.
4. **Immutable Ownership & Timestamps**: `ownerId`, `portfolioId`, `mediaId`, and `createdAt` cannot be modified after creation. `createdAt` and `updatedAt` must strictly equal `request.time`.
5. **Bounded Media Assets**: Every `media` document validates `mimeType` against an explicit image allowlist and caps `dataUrl.size()` at `800000` bytes with prefix `data:image/`.
6. **Strict Keys & Action-Based Updates**: Every create validates both `hasAll` and `hasOnly`, and every update enforces `affectedKeys().hasOnly(...)` inside the `isValid[Entity]()` wrapper.

## 2. The "Dirty Dozen" Attack Payloads (All Must Return `PERMISSION_DENIED`)
1. Unauthenticated read of `/users/u1/portfolios/main`.
2. Authenticated user `u2` reading `/users/u1/portfolios/main`.
3. Authenticated user `u1` with `email_verified: false` creating `/users/u1/portfolios/main`.
4. Shadow field injection on create: `{ ownerId: "u1", version: 1, mediaCount: 0, content: {...}, createdAt: request.time, updatedAt: request.time, isAdmin: true }`.
5. Identity spoofing on create: `{ ownerId: "u2", ... }` written to `/users/u1/portfolios/main`.
6. Oversized/invalid path ID: creating `/users/u1/portfolios/bad$id!with/junk`.
7. Client-forged timestamp on create: `createdAt: "2020-01-01T00:00:00Z"` instead of `request.time`.
8. Immutable field tampering on update: changing `ownerId` or `createdAt` on `/users/u1/portfolios/main`.
9. Non-image MIME injection on `media`: `{ mimeType: "text/html", dataUrl: "data:text/html,<script>alert(1)</script>" }`.
10. Oversized media payload: `dataUrl` exceeding `800000` characters.
11. Orphaned media creation: creating `/users/u1/portfolios/nonexistent/media/m_1` before parent portfolio exists.
12. Cross-user list query scraping: `u2` listing `/users/u1/portfolios/main/media`.
