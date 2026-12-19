# Security Spec — RuangSablon Products & Admin

## 1. Data Invariants
1. Only verified admins (`email_verified == true` and either the bootstrapped owner email `agosst7@gmail.com` or an existing `/admins/{uid}` entry) may create, update, or delete `/products/{productId}`.
2. Public visitors may only `get` or `list` `/products/{productId}` where `active == true`; inactive/draft products are visible only to admins.
3. Every product document must satisfy strict key allowlists (`hasAll` + `hasOnly`), type checks, numeric bounds, string length bounds, and an `https://` image URL regex.
4. `ownerId` and `createdAt` are immutable on product updates; `createdAt` and `updatedAt` must strictly equal `request.time`.
5. No user may self-assign or elevate themselves into `/admins/{userId}`; only the bootstrapped verified admin can grant or revoke admin documents.
6. Unverified email tokens (`email_verified == false`) are rejected from all admin reads and writes even if the email string matches the admin email.
7. All other paths remain denied by default (`/{document=**}`).

## 2. "Dirty Dozen" Attack Payloads (Expected: PERMISSION_DENIED)
1. **Unauthenticated Create**: Anonymous caller tries `create /products/p1` with valid fields.
2. **Non-Admin Create**: Signed-in verified user `stranger@example.com` tries `create /products/p2`.
3. **Spoofed Email (Unverified)**: Caller with `email: "agosst7@gmail.com"` and `email_verified: false` tries `create /products/p3`.
4. **Shadow/Ghost Field on Create**: Admin creates `/products/p4` with extra field `isAdmin: true`.
5. **Invalid Image Scheme (XSS)**: Admin creates `/products/p5` with `image: "javascript:alert(1)"`.
6. **Negative / Non-Integer Price**: Admin creates `/products/p6` with `price: -5000` or `price: "79000"`.
7. **Oversized String (Resource Poisoning)**: Admin creates `/products/p7` with `name` of 500 characters (`> 100`).
8. **Malformed Document ID**: Admin creates `/products/bad id with spaces!` or 200-char ID.
9. **Spoofed `ownerId` on Create**: Admin creates `/products/p9` with `ownerId: "someone-else"`.
10. **Immutable Field Mutation on Update**: Admin updates `/products/p1` changing `ownerId` or `createdAt`.
11. **Client-Forged Timestamp**: Admin creates `/products/p11` with `createdAt: Timestamp(2020-01-01)` instead of `request.time`.
12. **Self-Assigned Admin Escalation**: Non-admin user tries `create /admins/{theirUid}` with `{ email: "...", role: "admin" }`.
13. **Inactive Product Scrape**: Public visitor tries `get /products/inactive_1` or unfiltered `list /products` returning inactive docs.
