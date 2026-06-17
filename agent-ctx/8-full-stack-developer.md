# Task ID 8 — Admin Analytics Dashboard

## Work Log

- Read `worklog.md` and existing `AdminDashboard.tsx` (1,269 lines) to understand patterns: existing tabs `overview | users | sellers | orders | products | notifications`, blue-600/blue-700 + slate neutrals, emerald for positive, Ariary currency format via `formatCurrency`, `getStatusColor` helper, recharts already imported for overview.
- Confirmed `src/lib/auth.ts` exposes `getAuthUserFromRequest` (NOT `getUserFromToken` as the task brief stated — used the actual exported function). Existing `/api/admin/stats/route.ts` shows the canonical pattern.
- Created **`src/app/api/admin/analytics/route.ts`** (NEW):
  - Auth: `getAuthUserFromRequest` + `role !== 'ADMIN'` → 403.
  - Query param `?days=` validated against `[7, 14, 30, 90]`, default 30.
  - **summary**: `totalRevenue` (excludes CANCELLED/REFUNDED), `ordersCount`, `newUsersCount`, `newSellersCount`, `avgOrderValue`, `pendingApprovals`, `activeProducts`.
  - **comparisons**: fetches orders for both current and previous period (same length, immediately before), then `prevTotalRevenue`, `prevOrdersCount`, `prevNewUsersCount` + `revenueChange`, `ordersChange`, `usersChange` (with edge-case for prev=0 → 100% growth, both 0 → 0%).
  - **revenueByDay**: builds full date range `[periodStart..today]` (UTC, 1-day steps), buckets `currentRevenueOrders` by ISO date, fills 0 for empty days. Returns `{date, revenue, orders}[]`.
  - **topSellers**: aggregates `OrderItem.totalPrice` for current-period orders → groups by seller → top 5 by revenue. Returns `{sellerId, shopName, shopLogo, ordersCount, revenue, rating}`.
  - **topProducts**: aggregates `OrderItem.quantity` and `totalPrice` for current-period orders → groups by product → top 5 by quantity sold. Returns `{productId, name, images[], quantitySold, revenue, shopName}`.
  - **recentOrders**: last 10 orders with userName joined.
  - **ordersByStatus**: `{status, count}[]` for all 7 statuses (PENDING/CONFIRMED/PROCESSING/SHIPPED/DELIVERED/CANCELLED/REFUNDED), zero-filled.
  - Date math uses `new Date(Date.now() - days * MS_PER_DAY)` + JS bucketing (SQLite-safe).
- Verified backend via curl with admin token (`admin@marketplace.com`):
  - 30d: totalRevenue 25,307,004 Ar, 5 orders, 13 new users, 5 new sellers, avgOrder 5,061,401 Ar; 31 revenueByDay entries; topSellers [TechZone 23.1M, FashionHub 2.2M]; topProducts [Nike Air Max 270 (4 sold), Sony WH-1000XM5 (3 sold), iPhone 15 Pro Max (2 sold), HP Spectre (2 sold), Yoga Mat (1 sold)]; 7 statuses.
  - 7d/14d/30d/90d all return correct revenueByDay counts (8/15/31/91).
  - Invalid `?days=365` falls back to default 30 (returns 31 entries).
  - Client token → HTTP 403 (forbidden).
  - No auth → HTTP 401.
- Modified **`src/components/pages/AdminDashboard.tsx`** to add the new Analytics tab:
  - Added `'analytics'` to `AdminTab` union + 9 new TS interfaces (`AnalyticsPeriod`, `AnalyticsSummary`, `AnalyticsComparisons`, `RevenueByDay`, `TopSeller`, `TopProduct`, `AnalyticsRecentOrder`, `OrdersByStatusItem`, `AnalyticsData`).
  - Added new lucide icons: `ShoppingCart`, `TrendingDown`, `Calendar`, `Trophy`, `Crown`.
  - Added state: `analyticsData`, `analyticsLoading`, `analyticsPeriod` (default 30).
  - Added `fetchAnalytics(period)` callback + `useEffect` that fires only when `activeTab === 'analytics'` or period changes.
  - Added `'analytics'` nav item with `BarChart3` icon and bilingual label `Statistiques`/`Analytics`, placed right after Overview.
  - Added `case 'analytics': return renderAnalytics();` to `renderContent` switch.
  - Implemented `renderAnalytics()` plus 6 helper render functions: `renderChangeBadge`, `renderAnalyticsStatCard`, `renderRevenueChart` (CSS-based bar chart, no external lib), `renderTopSellers`, `renderTopProducts`, `renderOrdersByStatusBars`, `renderRecentOrdersTable`.
  - Period selector: 4 buttons (7j / 14j / 30j / 90j) in a segmented control; current selection highlighted with `bg-white text-blue-700 shadow-sm`.
  - 4 responsive stat cards (2x2 mobile, 4x1 desktop): Revenue (emerald icon + change badge), Orders (blue icon + change badge), New Users (purple icon + change badge), Avg Order Value (yellow icon).
  - Secondary info row: 4 mini-cards (New Sellers, Pending Approvals, Active Products, Prev Period Revenue).
  - Revenue bar chart: pure-CSS flex bars (height proportional to revenue/maxRevenue), blue-600 fill for bars with data, slate-100 for empty days, `title` attribute showing exact value + orders count on hover, X-axis labels with density-aware step (every 1/2/3/7/14 days based on range length), Max + Period indicators below.
  - Top 5 vendeurs card: rank pill (Crown for #1), shop logo or fallback Store icon, name, order count + rating stars, revenue in blue.
  - Top 5 produits card: rank pill (Trophy for #1), product image, name, shop name + qty sold, revenue in blue.
  - Orders by status card: per-status row with colored Badge + count + percentage + horizontal progress bar with status-specific colors (emerald for DELIVERED, rose for CANCELLED, orange for REFUNDED, yellow for PENDING, blue for CONFIRMED, purple for PROCESSING, teal for SHIPPED).
  - Recent orders card: compact Table with Order #, Customer, Amount, Status badge, Date columns (last 10).
  - Loading skeleton: `Loader2` spinner; empty state via `EmptyState` component.
  - Bilingual: all labels via inline `language === 'fr' ? 'Français' : 'English'` pattern.
- Verified end-to-end with `agent-browser`:
  - Logged in as admin via localStorage token injection → clicked "Panneau admin" → confirmed dashboard renders.
  - Clicked "Statistiques" tab → analytics view renders with all sections populated: 4 stat cards with `+100.0%` emerald change badges, secondary info row, revenue chart with date labels (18/05 ... 17/06) and Max: 22,990,000 Ar, Top 5 vendeurs showing TechZone (3 cmdes, 4.8★, 23,131,550 Ar) + FashionHub (3 cmdes, 4.6★, 2,175,255 Ar), Top 5 produits showing Nike Air Max 270 (FashionHub, 4 vendus, 2,175,160 Ar) + Sony WH-1000XM5 (TechZone), Recent orders table with columns N° Commande / Client / Montant / Statut / Date.
  - Clicked 7j button → period label updated to "Sur les 7 derniers jours" + "Période: 7 jours"; clicked 90j → "Période: 90 jours".
- `bun run lint` shows **zero errors and zero warnings** for both `AdminDashboard.tsx` and `analytics/route.ts` (filtered output is empty).
- Dev server compiled successfully; `/api/admin/analytics?days=N` returns 200 for admin, 403 for client, 401 for unauthenticated.

## Stage Summary

- New backend: `src/app/api/admin/analytics/route.ts` — comprehensive analytics endpoint with 7 data sections, ADMIN-only auth, period validation, period-over-period comparisons, and SQLite-safe JS-side date bucketing.
- Modified frontend: `src/components/pages/AdminDashboard.tsx` — new "Statistiques / Analytics" tab between Overview and Users, with period selector, 4 KPI cards with change badges, secondary info row, pure-CSS revenue bar chart with adaptive X-axis label density, Top 5 sellers/products ranking tables with medal pills, orders-by-status horizontal bar visualization, and recent orders compact table.
- Fully bilingual (FR/EN) via inline conditional strings.
- Theme compliance: blue-600/blue-700 primary, slate neutrals, emerald for positive %, rose for negative %, NO indigo, NO default blue-500/400 (uses Tailwind palette `bg-emerald-50/rose-50/blue-50/purple-50/yellow-50` for icon chips + status-specific colors for the bars).
- Currency formatted as `new Intl.NumberFormat('fr-FR').format(amount) + ' Ar'` via existing `formatCurrency` helper.
- Lint clean for both modified files; dev server compiles successfully; verified end-to-end via curl + agent-browser.
