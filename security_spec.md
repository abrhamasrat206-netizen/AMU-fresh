# Security Specification & Dirty Dozen Invariant Verification

## 1. Data Invariants
1. **Owner-Only Academic Vault**: Every document under `/users/{userId}` and its subcollections (`private`, `folders`, `materials`, `submissions`, `notifications`) strictly requires `request.auth != null`, `request.auth.token.email_verified == true`, and `request.auth.uid == userId` (or verified admin).
2. **PII Isolation**: Email, phone number, and device recovery identifiers are stored exclusively in `/users/{userId}/private/verification` and are never accessible to non-owners or list queries.
3. **Referential Integrity**: Subcollection records (`folders`, `materials`, `submissions`, `notifications`) require the parent `/users/{userId}` document to exist on creation, and `materials` verify that their referenced `folderId` exists under `/users/{userId}/folders/{folderId}`.
4. **Temporal & Identity Immutability**: `uid` and `createdAt` cannot change after creation, `createdAt == request.time` on creation, and `updatedAt == request.time` on updates.
5. **Terminal State Locking**: Once an `AssignmentSubmission` reaches `status == 'Graded'`, non-admin clients cannot mutate it.

## 2. The "Dirty Dozen" Payloads (Expected: `PERMISSION_DENIED`)
1. Unauthenticated write to `/users/u1`.
2. Unverified email (`email_verified: false`) attempting write to `/users/u1`.
3. Cross-user read (`auth.uid = 'u2'`) on `/users/u1/private/verification`.
4. Shadow field injection (`isAdmin: true`) during `StudentAccount` creation.
5. Oversized document ID (`> 128 chars` or special chars `../`) on `/users/u1/folders/{folderId}`.
6. Spoofed `uid` (`uid: 'u2'` while authenticated as `'u1'`) in `MaterialFolder` create.
7. Client-forged timestamp (`createdAt: 2020-01-01`) instead of `request.time`.
8. Orphaned `StudyMaterial` referencing a non-existent `folderId`.
9. Oversized `notes` string (`> 1000 chars`) in `StudyMaterial` update.
10. Direct modification of immutable `createdAt` during `StudentAccount` update.
11. Modifying a `Graded` `AssignmentSubmission` status back to `Submitted`.
12. Blanket list query on `/users` collection without owner isolation.
