# Security Specification — Advika Boys PG

## 1. Data Invariants
1. Every document lives strictly under `/owners/{ownerId}` or its direct subcollections.
2. Only the authenticated, email-verified user matching `ownerId` (`request.auth.uid == ownerId && request.auth.token.email_verified == true`) can read, list, create, update, or delete their workspace data.
3. No blanket reads (`isSignedIn()`), no cross-tenant access, no public document exposure.
4. `ownerId` and `createdAt` are immutable on update; `updatedAt` must equal `request.time`.
5. Every string field is bounded by `.size()` and numeric amounts are non-negative and bounded.
6. All document IDs match `^[a-zA-Z0-9_\-]+$` with max length 128.
7. Payments and SalaryPayments are append-only receipts (only the owner can delete if correcting an error, no silent tampering).

## 2. The "Dirty Dozen" Attack Payloads
1. **Cross-tenant read**: User B attempts `GET /owners/userA/tenants/t1` -> `PERMISSION_DENIED`.
2. **Unverified email spoof**: User A with `email_verified: false` attempts `CREATE /owners/userA` -> `PERMISSION_DENIED`.
3. **Owner ID spoofing**: User A creates building with `ownerId: "userB"` -> `PERMISSION_DENIED`.
4. **Shadow field injection**: User A creates room with extra key `isAdmin: true` -> `PERMISSION_DENIED`.
5. **Path ID poisoning**: User A creates bed with 500-char ID or invalid chars `bed$1` -> `PERMISSION_DENIED`.
6. **Negative rent/payment**: User A creates payment with `amount: -5000` -> `PERMISSION_DENIED`.
7. **Unbounded string DoS**: User A sets tenant `notes` to 100KB string -> `PERMISSION_DENIED`.
8. **Immutable field overwrite**: User A updates building changing `createdAt` or `ownerId` -> `PERMISSION_DENIED`.
9. **Client timestamp forgery**: User A creates expense with forged past `createdAt` instead of `request.time` -> `PERMISSION_DENIED`.
10. **Invalid enum state**: User A sets room `sharingType: "Dormitory"` -> `PERMISSION_DENIED`.
11. **Array bomb**: User A sets workspace `facilities` with 100 items -> `PERMISSION_DENIED`.
12. **Blanket list query**: User B attempts `LIST /owners/userA/documents` -> `PERMISSION_DENIED`.
