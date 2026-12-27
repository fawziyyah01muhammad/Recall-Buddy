# Recall Buddy Security Specification

## 1. Data Invariants
1. Every contact document lives under `/users/{userId}/contacts/{contactId}` and is strictly accessible only to the verified owner whose `request.auth.uid == userId`.
2. Because contact records contain Personally Identifiable Information (`name`, `phone`), no other authenticated user or unauthenticated visitor may `get`, `list`, `create`, `update`, or `delete` them.
3. On `create`, `ownerId` must equal `request.auth.uid` and `userId`, and both `createdAt` and `updatedAt` must equal `request.time`.
4. On `update`, `ownerId` and `createdAt` are immutable, `updatedAt` must equal `request.time`, and only allowlisted editable fields (`name`, `phone`, `avatarKey`, `dateMet`, `whereMet`, `notes`, `updatedAt`) may change.
5. All string fields enforce exact `minLength`/`maxLength` boundaries matching `firebase-blueprint.json`; `avatarKey` is restricted to the allowed enum values; `dateMet` must match `^\d{4}-\d{2}-\d{2}$`; document IDs must match `^[a-zA-Z0-9_\-]+$` and stay within 128 characters.

## 2. The "Dirty Dozen" Payloads
1. **Unauthenticated read/list**: `{}` sent with `auth: null` -> `PERMISSION_DENIED`.
2. **Cross-user get/list**: User B reads `/users/userA/contacts/c1` -> `PERMISSION_DENIED`.
3. **Unverified email write**: User with `email_verified: false` creates contact -> `PERMISSION_DENIED`.
4. **Identity spoofing on create**: User A creates `/users/userA/contacts/c1` with `ownerId: "userB"` -> `PERMISSION_DENIED`.
5. **Shadow / ghost field injection on create**: Valid payload plus `isAdmin: true` -> `PERMISSION_DENIED`.
6. **Shadow / ghost field injection on update**: Update containing `verified: true` -> `PERMISSION_DENIED`.
7. **Owner mutation on update**: Update changing `ownerId` to `"userB"` -> `PERMISSION_DENIED`.
8. **Immortal timestamp mutation**: Update altering `createdAt` -> `PERMISSION_DENIED`.
9. **Client-forged timestamp**: Create or update passing a hardcoded timestamp instead of `serverTimestamp()` -> `PERMISSION_DENIED`.
10. **Invalid avatarKey enum**: `avatarKey: "javascript:alert(1)"` -> `PERMISSION_DENIED`.
11. **Malformed dateMet / oversized string**: `dateMet: "10/14/2026"` or `whereMet` with 500 chars -> `PERMISSION_DENIED`.
12. **Poisoned document ID**: Creating `/users/userA/contacts/bad$id!...` or >128 char ID -> `PERMISSION_DENIED`.
