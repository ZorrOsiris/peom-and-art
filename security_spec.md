# Security Specification - Poetic Archive

## 1. Data Invariants
- Each work must have at least one image.
- Document IDs must match standard patterns.
- Only the specific owner email (`zhoutao20@gmail.com`) is allowed to perform any write operations.
- Critical fields like `createdAt` are immutable after creation.
- List queries are allowed for everyone, but writes are strictly restricted.

## 2. The Dirty Dozen Payloads
1. **Identity Spoofing**: Attempt to create a poem with an unauthorized UID. (Expected: DENIED)
2. **Anonymous Write**: Attempt to update about page without being logged in. (Expected: DENIED)
3. **Invalid ID**: Attempt to create a document with a 2MB string as ID. (Expected: DENIED)
4. **Shadow Update**: Attempt to update a craft adding `isAdmin: true` field. (Expected: DENIED)
5. **Timestamp Forge**: Attempt to set `createdAt` to a past date manually. (Expected: DENIED)
6. **Malicious Content**: Attempt to save a 2MB text block in `notes`. (Expected: DENIED)
7. **Type Mismatch**: Sending a boolean for `title`. (Expected: DENIED)
8. **Unauthorized Email**: Logged in with different email, trying to edit. (Expected: DENIED)
9. **Email Spoofing**: Signed in with `zhoutao20@gmail.com` but `email_verified` is false. (Expected: DENIED)
10. **Array Poisoning**: Sending an incredibly long array of image URLs to drain resources. (Expected: DENIED)
11. **State Lock Bypass**: Attempt to change `createdAt` on an existing document. (Expected: DENIED)
12. **Collection Sweep**: Attempt to read private admin settings collections (if any) without being an admin. (Expected: DENIED)

## 3. Implementation Strategy
- Use `request.auth.token.email == "zhoutao20@gmail.com"` and `request.auth.token.email_verified == true`.
- Validation helpers for `Work` and `About` entities.
- Strict `affectedKeys().hasOnly()` gates for updates.
