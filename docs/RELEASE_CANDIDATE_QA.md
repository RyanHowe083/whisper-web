# Whisper Private Beta Release Candidate QA

Date: 2026-07-16

## Release decision

The build is suitable for a controlled private beta after the non-code prerequisites in this document are assigned. It is not ready for an unrestricted public launch. The release candidate keeps deferred product areas out of navigation and does not claim production-grade live distribution, media processing, email, or automated moderation.

## Verification environment

- Windows local runtime started with `start.ps1`
- Spring Boot backend at `http://localhost:8080`
- Next.js frontend at `http://localhost:3000`
- Google Chrome desktop through Playwright
- Google Chrome at a 390 × 844 mobile viewport through Playwright
- Microsoft Edge through the complete Playwright suite
- Seeded creator account plus newly registered fan and creator accounts
- Browser media permissions exercised with Playwright fake camera and microphone devices

These are browser-driven checks, not a signed human exploratory-QA session. Camera hardware, touch devices, assistive technologies, email delivery, and moderator operations still require the manual checks below.

## Browser and API checklist

| Area | Result | Evidence and notes |
| --- | --- | --- |
| Register, login, logout | Pass | Chrome desktop and mobile release-candidate journeys |
| Suspended account restrictions | Pass at API level | Backend integration coverage; no seeded suspended browser account |
| Home, For You, Following, Topics | Pass | Distinct feed reasons and controls exercised in the full Edge suite |
| Public and owner profiles | Pass | Chrome route and profile journeys |
| Followers and following dialogs | Pass | Open, content, close, and mobile layering exercised |
| Posts/Public Answers, Media, Clips, Saved, Bookmarks, Likes tabs | Pass | Owner tabs exercised; public profile feed, media, and clips exercised |
| Text, image, and video posts | Pass | Newly registered creator published all supported types |
| Media in feed, profile, and public detail | Pass | Image and video elements reached playable/rendered state |
| Failed media upload | Pass | Forced upload failure produced an error and a successful retry, without a false post |
| Public and creator-only replies | Pass with split coverage | Browser live/private response flow plus backend reply integration tests |
| Reply hide, restore, remove, block | Pass at API level | Backend moderation and reply integration coverage; manual creator UI sweep remains |
| Public Answer creation and detail | Pass with split coverage | Backend lifecycle coverage and browser detail/feedback route coverage |
| Nested public reply rejection | Pass at API level | Backend integration coverage |
| Like, bookmark, repost, undo, refresh durability | Pass | Browser state verified after reload |
| Share/copy link | Pass | Desktop copy fallback verified; native share cancellation now falls back safely |
| Clips list, fallback, and detail | Pass | Missing-thumbnail fallback and playable detail verified |
| Live setup, recording, summary, clip, save as post | Pass | Complete fake-device browser suite; no production SFU/HLS claim |
| Report post and duplicate prevention | Pass | Browser report receipt and idempotent duplicate behavior |
| Report reply, Public Answer, profile, clip, message | Pass with split coverage | Controls audited; backend report target integration coverage; manual UI sweep remains |
| Admin queue and enforcement | Pass at API level | Server-authoritative role, action, quarantine, and audit tests; no seeded browser admin |
| Child-safety and NCII quarantine | Pass at API level | Immediate quarantine and preview suppression integration coverage |
| Blocked reply/message and feed filtering | Pass at API level | Backend blocking and visibility integration coverage |
| Settings load, save, discard, uploads, sign out | Pass | Chrome desktop and mobile journeys |
| Compatibility routes | Pass | `/inbox`, `/creator/inbox`, `/creator/posts`, `/creator/stitched`, creator profile, post detail, and creator Public Answers redirect |
| Mobile modal navigation overlap | Pass after fix | Report dialog moved out of the post-menu stacking context |

## Full route notes

The linked primary routes resolve to complete loading, empty, success, or error states. No tested primary route returned a raw placeholder, missing-endpoint error, or framework error page. Compatibility routes redirect to the current product surfaces. Media failures use designed fallbacks rather than broken browser image icons.

The following direct routes are intentionally not linked and clearly state that the capability is unavailable:

- `/admin/content`
- `/admin/creators`
- `/admin/users`
- `/admin/entitlements`
- `/host/assignments`

## Hidden or deferred features

- Circles
- Promotions
- Entitlements
- Scheduled publishing
- Advanced Signal Score instrumentation
- Production SFU, HLS, and transcoding
- Full enterprise administration
- Team clip assignments
- Creator handle changes
- Any control whose backend contract or audit behavior is incomplete

Deferred administration and team-assignment routes are absent from navigation. Contextually disabled controls, such as an ineligible Public Answer or unavailable camera switch, include an explicit reason and cannot be mistaken for an enabled action.

## Manual beta acceptance checklist

Run this checklist against the staging release artifact, not a developer build.

- [ ] Pass/fail: Chrome desktop exploratory sweep with one fan, one creator, and one server-provisioned moderator.
- [ ] Pass/fail: Physical Android and iOS Chrome/Safari viewport, scrolling, keyboard, safe-area, and file-picker checks.
- [ ] Pass/fail: Real camera, microphone, camera switching, screen share, permission denial, and interrupted upload checks.
- [ ] Pass/fail: Screen-reader labels and focus order for navigation, menus, reports, profile dialogs, and moderation dialogs.
- [ ] Pass/fail: Keyboard-only Escape, Tab, Shift+Tab, Enter, and Space behavior across every modal and menu.
- [ ] Pass/fail: Real object-storage authorization, range requests, cache policy, and quarantined-media denial.
- [ ] Pass/fail: Production email verification and password-reset delivery without secret-bearing logs.
- [ ] Pass/fail: Moderator queue review for dismiss, hide, remove, quarantine, escalation notes, and audit retrieval.
- [ ] Pass/fail: Two-user block test for replies, messages, profile visibility, and feeds.
- [ ] Pass/fail: Staging database migration, backup, restore, and rollback rehearsal.
- [ ] Pass/fail: Registration kill switch and documented maintenance response.
- [ ] Pass/fail: Slow-network, offline, 401, 403, 404, 409, 413, 429, and 500-state exploratory sweep.

## Public-launch blockers requiring non-code work

- Select, contract, configure, and test production email delivery.
- Select and validate production media/object storage, malware scanning, retention, and deletion procedures.
- Complete legal review for Terms, Privacy, DMCA/copyright, child-safety reporting, NCII handling, law-enforcement requests, and data retention.
- Name trained moderation owners, an on-call escalation path, coverage hours, and severe-harm response contacts.
- Provision server-authoritative moderator accounts through an audited process.
- Define backup retention, restore targets, incident response, and rollback ownership.
- Complete capacity, rate-limit, abuse, penetration, dependency, and load testing in staging.
- Add production observability, alerting, log retention/redaction review, and service-level objectives.
- Validate accessibility on physical devices with assistive technology.
- Replace development live transport and browser-local recording assumptions before advertising production-scale live video.

