---
Task ID: 2
Agent: notification-system-implementer
Task: Make notification system functional

Work Log:
- Explored project structure and found all API routes
- Discovered that the notification helper utility (`/src/lib/notifications.ts`) already existed with `createNotification`, `notifyRole`, and `notifyAdmins` functions
- Discovered that most API routes already had notification triggers:
  - `/api/orders/route.ts` - Already creates notifications for client and sellers on order placement
  - `/api/orders/[id]/status/route.ts` - Already creates notifications on order status changes
  - `/api/admin/sellers/[id]/approve/route.ts` - Already creates notifications for seller approval
  - `/api/seller/register/route.ts` - Already creates notifications for admins on new seller registration
  - `/api/seller/products/route.ts` - Already calls `notifyAdmins` on new product creation
  - `/api/promotions/route.ts` - Already calls `notifyAdmins` on new promotion creation
- Added welcome notification to `/api/auth/register/route.ts` using `createNotification` from the helper utility
- Updated seed file to remove duplicate simpler notification data and enhanced the comprehensive French notification section
- Added payment received notification for seller1 in seed data
- Added system warning alert for admin in seed data
- Fixed seed variable naming conflict (removed duplicate `notifNow` / `now` declarations)
- Updated summary line to use `allNotifs.length` instead of `notificationData.length`
- Ran `bun run db:seed` successfully - 27 notifications created
- Verified dev server is running and notification API is being called (GET /api/notifications returns 200)
- Ran lint check - only pre-existing error in ClientDashboard.tsx (not related to notification changes)

Stage Summary:
- Notification helper utility already existed with `createNotification`, `notifyRole`, `notifyAdmins`
- Added welcome notification to the register route (the only missing trigger)
- Enhanced seed data with 27 comprehensive demo notifications across all user types:
  - Client notifications: welcome, order status updates, promo alerts, review reminders
  - Seller notifications: shop approved, new orders, payment received, stock warnings, product added
  - Admin notifications: new seller registrations, new products, new orders, promotions, system alerts, weekly reports
- Both read and unread notifications present for badge display
- All notification types used: INFO, SUCCESS, WARNING, ERROR, ORDER, PROMO
- Key files modified:
  - `/src/app/api/auth/register/route.ts` - Added welcome notification
  - `/prisma/seed.ts` - Removed duplicate notification section, enhanced existing data
