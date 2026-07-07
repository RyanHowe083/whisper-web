# Production Readiness Audit — whisper-web

## Route Coverage

### Confirmed Complete
- `/` landing page with privacy promise
- `/login`, `/register`, `/onboarding/creator`
- `/search` — creator search
- `/c/[creatorId]` — public creator profile with posts and stitches tabs
- `/c/[creatorId]/p/[postId]` — post detail
- `/c/[creatorId]/stitched` — public stitches
- `/creator` studio dashboard
- `/creator/inbox` — whisper list with filters, react / reply / stitch forms
- `/creator/posts`, `/creator/profile`, `/creator/clips`
- `/creator/circles`, `/creator/fans`, `/creator/stitched`, `/creator/live`
- `/host/clips`, `/host/assignments`
- `/inbox` — fan inbox
- `/circles` — fan circles
- `/clips`, `/clips/[clipId]`
- `/live/[sessionId]` — live stream viewer
- `/api-health` — dev diagnostics
- Dev identity panel and dev banner (hidden outside development)

### Missing Routes
- `/admin` and all sub-routes (`/admin/moderation`, `/admin/users`, `/admin/creators`, `/admin/content`, `/admin/entitlements`)
- `/notifications` or notification sidebar/overlay
- `/account` or `/settings` — fan account management, opt-out preferences
- `/home` (fan home redirect tested but may be incomplete)

## Components

### Confirmed Complete
- `AppHeader` — auth-aware, role-based nav links
- `DevIdentityPanel` / `DevBanner` / `DevTools` — dev-only, hidden in production
- `LoadingSpinner`, `ErrorBanner`, `EmptyState`, `StatusBadge`, `TimeDisplay`, `AvatarDisplay`
- `WhisperComposer`, `WhisperListItem`, `WhisperDetail`
- `ReplyForm`, `StitchForm`, `ReactionPicker`
- `CreatorHeader`, `StitchedItem`, `PostListItem`
- `PublicTopFansSection`, `TopFansWidget`
- `FanInboxItem`
- `StreamViewer`, `StreamBroadcaster` (stub implementations)
- `StudioSidebar`

### Missing Components
- Notification bell with unread count
- Notification list / overlay
- Upload progress indicator for images and videos
- Video processing state display (PROCESSING → READY)
- Live stream player (HLS/WebRTC embed)
- Admin moderation queue UI
- Admin user and content management UI
- Payment/checkout flow component
- Account / settings page with opt-out preferences

## API Client

### Confirmed Complete
- Fetch-based client with Bearer token auth
- Dev headers (`X-User-Id`, `X-Creator-Id`) injected only in development
- `GET`, `POST`, `PUT`, `PATCH`, `DELETE`, file upload methods
- `ApiError` class for structured error handling
- Full type coverage in `lib/types/api.ts`

### Missing
- WebSocket / STOMP client integration (library present in package.json but unused in sampled code)
- Notification polling or push subscription
- Pagination parameter support in list API calls
- Upload progress callback in file upload method
- Retry logic for transient errors

## Security and Privacy

### Confirmed Complete
- Dev headers excluded from production (`process.env.NODE_ENV !== 'production'`)
- Fan identity never displayed in stitch UI

### Defects
- Route protection is client-side only — there is no Next.js middleware enforcing auth. A user who manually navigates to `/creator/inbox` while unauthenticated will hit the API and receive a 401, but there is no server-side redirect.
- Admin routes do not exist yet; if they are added, they must be middleware-protected.

### Missing
- Next.js `middleware.ts` for auth redirect enforcement
- ADMIN role check before rendering admin routes

## Responsive and Accessibility

### Not Verified
- 390 px mobile, 768 px tablet, 1280 px and large desktop layouts not confirmed via Playwright
- Keyboard navigation and focus states not audited
- ARIA labels and accessible form labeling not audited
- Upload progress and error states not confirmed

## Recommended Corrections (Priority Order)

1. Add Next.js `middleware.ts` for server-side auth redirects on protected routes.
2. Add `/admin` route group with moderation queue, user and creator management, entitlement grant.
3. Add notification bell to `AppHeader` with unread count and notification list.
4. Add upload progress to image and video upload inputs.
5. Add video processing state component (shows PROCESSING until backend reports READY).
6. Add live stream player component for viewer and broadcaster.
7. Add `/account` route for fan settings including public Top Fan opt-out.
8. Audit responsive layout at 390 px and 768 px breakpoints.
9. Audit keyboard navigation and focus states.
10. Add error boundary components to prevent full-page crashes on component errors.

