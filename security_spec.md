# Firestore Security Specification — Trusted Shop

## 1. Data Invariants
1. **Admin Identity**: Only verified admin (`request.auth.token.email_verified == true` and either `request.auth.token.email == 'trustedstore882@gmail.com'` or `/admins/{uid}` exists) may mutate `/config`, `/products`, `/productImages`, or read/update/delete `/orders`.
2. **Public Catalog Isolation**: Storefront visitors may `get` known `/config/{configId}` documents (`settings`, `categories`, `subCategories`, `vouchers`, `variantPresets`) and read/list `/products` and `/productImages` strictly when `resource.data.isPublic == true`.
3. **PII Protection on Orders**: `/orders/{orderId}` stores customer PII (`customerName`, `phone`, `address`). Public storefront checkout may only `create` valid new orders in initial status `'নতুন'` with `createdAt == request.time`. Only the admin can `get`, `list`, `update`, or `delete` orders.
4. **1MB Document Safety**: Every uploaded image is stored as its own `/productImages/{imageId}` document bounded to `dataUrl.size() <= 420000` chars (`< 200 KB` source binary), and referenced via `fbimg://<imageId>` inside `/products` and `/config/settings`.
5. **Strict Schemas & Temporal Integrity**: Every `create` enforces `hasAll` + `hasOnly` and `request.time` timestamps; every `update` wraps `isValid[Entity](incoming())` with `affectedKeys().hasOnly(...)` and preserves immutable keys (`id`, `imageId`, `orderId`, `createdAt`, `uploadedBy`).

## 2. Dirty Dozen Payloads (Must Fail with PERMISSION_DENIED)
1. Unauthenticated write to `/products/101` (`create` or `update`).
2. Unverified email admin token (`email_verified: false`) writing to `/config/settings`.
3. Non-admin signed-in user attempting to create `/admins/{uid}` to escalate privilege.
4. Public guest or non-admin signed-in user attempting `get` or `list` on `/orders`.
5. Shadow-field injection on `/products/101` (`{ ..., isVerified: true }`).
6. Oversized image payload (>420,000 chars) written to `/productImages/img_bad`.
7. Malformed document ID (`../../etc/passwd` or >128 chars) on `/products/{id}` or `/orders/{id}`.
8. Client-spoofed `createdAt` timestamp (not equal to `request.time`) on `/orders/{orderId}` or `/productImages/{imageId}`.
9. Public order creation with spoofed non-initial status (`status: 'ডেলিভারি সম্পন্ন'`).
10. Modifying immutable `uploadedBy` or `createdAt` during `/productImages/{imageId}` update.
11. Unbounded `images` array (>20 entries) on `/products/{productId}`.
12. Modifying `/config/unknown_doc` outside allowlisted configuration document IDs.
