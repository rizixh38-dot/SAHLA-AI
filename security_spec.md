# SAHLA AI Security Specification

## Data Invariants
1. Every document under `/users/{userId}` belongs strictly to `userId` (`request.auth.uid == userId`).
2. `ownerId` and `createdAt` are immutable after document creation.
3. Users can only hold `plan: "free"` via client writes (plan upgrades are server-controlled).
4. Document IDs must match `^[a-zA-Z0-9_\-]+$` and be at most 128 characters.
5. `dateKey` for daily usage documents must match `^[0-9]{4}-[0-9]{2}-[0-9]{2}$` and `count` cannot exceed `limit` (`<= 30` on free plan) or decrease via client manipulation.
6. Every string field is bounded in length; message content is capped at 32,000 characters.
7. Every `create`/`update` requires `email_verified == true` and strict `hasAll`/`hasOnly` or `affectedKeys().hasOnly()`.
8. Every `list` rule evaluates ownership (`resource.data.ownerId == request.auth.uid`).

## Dirty Dozen Rejection Vectors
1. Unauthenticated read of `/users/alice/conversations` -> `PERMISSION_DENIED`.
2. User `bob` reading `/users/alice` -> `PERMISSION_DENIED`.
3. User `bob` creating conversation under `/users/alice/conversations/c1` -> `PERMISSION_DENIED`.
4. Shadow field injection (`isAdmin: true`) on user profile create -> `PERMISSION_DENIED`.
5. Plan escalation (`plan: "pro"`) on user profile update -> `PERMISSION_DENIED`.
6. Modifying immutable `ownerId` on conversation update -> `PERMISSION_DENIED`.
7. Spoofed timestamp (`createdAt` != `request.time`) on message create -> `PERMISSION_DENIED`.
8. Unverified email user writing a conversation -> `PERMISSION_DENIED`.
9. Oversized message content (32,001+ chars) -> `PERMISSION_DENIED`.
10. Invalid document ID (`bad id/with$chars` or >128 chars) -> `PERMISSION_DENIED`.
11. Message creation referencing a mismatched or non-existent parent `conversationId` -> `PERMISSION_DENIED`.
12. Usage counter reset (`count` lowered below existing `count`) or `limit` inflated above `30` -> `PERMISSION_DENIED`.
