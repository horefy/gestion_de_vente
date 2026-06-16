# Task: Backend API Routes Creation

## Summary
Created 6 API route files covering 3 feature areas: Client Coupon Messages, Seller Reviews, and Review Helpful Votes.

## Files Created

### 1. Client Coupon Messages API
- **`/src/app/api/coupon-messages/route.ts`**
  - `GET` - Auth required. Returns authenticated client's coupon messages with coupon relation, sorted by createdAt desc.
  - `POST` - Auth required (SELLER/ADMIN). Sends a coupon message to a client. Validates motif against allowed values (WELCOME, LOYALTY, BIRTHDAY, SPECIAL_OFFER, RE_ENGAGEMENT, CUSTOM). Creates ClientCouponMessage + Notification (type: PROMO).

- **`/src/app/api/coupon-messages/[id]/route.ts`**
  - `PUT` - Auth required. Marks message as read (`isRead: true`) or claimed (`isClaimed: true, claimedAt: new Date()`). Only the message owner can perform this action. Validates action is 'read' or 'claim'.

- **`/src/app/api/coupon-messages/send-bulk/route.ts`**
  - `POST` - Auth required (SELLER/ADMIN). Sends coupon messages to multiple users. Validates all userIds exist. Creates ClientCouponMessage + Notification for each user.

### 2. Seller Reviews API
- **`/src/app/api/seller-reviews/route.ts`**
  - `GET` - Public. Requires `sellerId` query param. Returns reviews + stats (averageRating, total, distribution by rating). Includes user relation (id, name, image).
  - `POST` - Auth required (CLIENT only). Creates a review for a seller. Enforces unique constraint on sellerId+userId. After creation, updates seller's `rating` field to the average of all reviews.

- **`/src/app/api/seller-reviews/[id]/helpful/route.ts`**
  - `PUT` - Auth required. Votes helpful on a seller review. Body: `{ vote: 'yes' | 'no' }`. Increments `helpfulYes` or `helpfulNo` counter.

### 3. Review Helpful Vote API
- **`/src/app/api/reviews/[id]/helpful/route.ts`**
  - `PUT` - Auth required. Votes helpful on a product review. Body: `{ vote: 'yes' | 'no' }`. Increments `helpfulYes` or `helpfulNo` counter on the Review model.

## Design Decisions
- All routes follow the existing project patterns (NextResponse, success/error format, auth helper usage)
- Consistent error handling with proper HTTP status codes (401, 403, 404, 400, 500, 201)
- Bulk notification creation uses `db.notification.createMany` for efficiency instead of individual `createNotification` calls
- Motif validation ensures only valid enum values are accepted
- CUSTOM motif requires customMotif text
- Already-claimed coupon messages cannot be claimed again
