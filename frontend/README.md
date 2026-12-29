# MarketHub Frontend

React + TypeScript + Vite storefront and RBAC admin dashboard for MarketHub.

## Clean Architecture: Pages vs Components vs Hooks vs Services

The frontend keeps every layer separated so each file has one clear job:

```text
src/
├── App.tsx                  # Router, route-level lazy loading, global providers & shell
├── main.tsx                 # React root & PWA service worker registration
├── types/index.ts           # Shared TypeScript domain interfaces (Product, Order, User, etc.)
│
├── Page/                    # Route-level pages (layout composition + hooks only)
│   ├── HomePage.tsx         # Category tiles, deals, featured products, recently viewed
│   ├── ProductsPage.tsx     # Catalog search, filters, grid, pagination
│   ├── ProductDetailPage.tsx
│   ├── CartPage.tsx
│   ├── CheckoutPage.tsx
│   ├── OrdersPage.tsx
│   ├── OrderDetailPage.tsx
│   ├── ContactPage.tsx
│   └── ...
│
├── components/              # Reusable, single-purpose UI components grouped by domain
│   ├── auth/                # Register form, OTP step, success step
│   ├── cart/                # CartDrawer, CartItem, CartEmptyState, OrderSummary
│   ├── checkout/            # Contact, address + Shippo rates, payment + coupons + wallet
│   ├── common/              # ConfirmModal, ErrorBoundary, PaginationBar, Toast, UpdatePrompt
│   ├── home/                # DealsSection, RecentlyViewedSection
│   ├── layout/              # Header, Footer, SideBar, Searchbar, LocationPicker, CartLinkBadge
│   ├── orders/              # OrdersListTab, OrderHeaderCard, OrderTimelineCard, ReturnRequestModal
│   ├── products/            # ProductCard, ProductGallery, ProductImage, ProductReviews, SubscribeBox
│   ├── profile/             # ProfileDetailsCard, AddressBookCard, LoyaltyWalletCard, ChangePasswordCard
│   └── support/             # ContactDetailsCard, ContactInquiryForm
│
├── Admin/admin/             # Lazy-loaded RBAC Admin Dashboard
│   ├── AdminPage.tsx        # Tab shell with lazy-loaded Overview, Products, Orders, Analytics, Operations, Staff
│   ├── AdminOperations.jsx  # Coupons, Returns, Warehouses, Subscriptions, Support Inbox, Review Moderation
│   ├── AdminSupportPanel.tsx
│   ├── AdminReviewsPanel.tsx
│   ├── useAdminDashboard.ts # Dashboard state, Socket.IO admin stream, image upload progress
│   └── adminPermissions.js  # Role & granular permission checks
│
├── hooks/                   # Reusable React hooks for business logic & side effects
│   ├── useCatalogQuery.ts   # URL-synced catalog search/filters/pagination
│   ├── useCheckoutFlow.ts   # Checkout orchestration, tax preview, Razorpay/PhonePe/COD
│   ├── useFocusTrap.ts      # Accessible Tab focus trapping & restore for modals/drawers
│   ├── useOrderDetail.ts    # Single order fetch + Socket.IO live status updates
│   └── useProduct.ts        # TTL-cached product loading
│
├── context/                 # Global React Context providers (Auth, Cart + Drawer, Wishlist, Toast)
├── services/                # Typed REST & Socket.IO API clients (authApi, productApi, orderApi, adminApi, supportApi)
└── utils/                   # Pure helpers (formatting, cart merge, catalog filter, reorder, Cloudinary, cache)
```

## How Data Flows

1. **Services (`src/services/*`)** perform HTTP requests via `apiClient.ts` (attaching JWT tokens and normalizing errors).
2. **Contexts (`src/context/*`) & Hooks (`src/hooks/*`)** manage state, caching, and WebSocket subscriptions.
3. **Pages (`src/Page/*`)** connect hooks/contexts and arrange page layout.
4. **Components (`src/components/*`)** render pure, accessible UI from props.

## Scripts

```bash
npm run dev       # Start Vite dev server
npm run lint      # Run ESLint across JS/JSX/TS/TSX
npm test          # Run Node unit/SSR tests + Vitest DOM integration tests
npm run build     # Run TypeScript typecheck (tsc -b) + Vite production build + precache manifest
```
