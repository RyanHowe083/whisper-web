# Real Device QA

Status: **BLOCKED — no physical-device results have been recorded.** Do not call the build private-beta ready until every required row is `PASS` or has a named owner approve `ACCEPTED RISK`.

Allowed decision values: `PASS`, `FAIL`, `ACCEPTED RISK`, `BLOCKED`.

## Test setup

1. Deploy the exact release candidate to the protected staging URL.
2. Record the frontend and backend commit hashes, test date, tester, phone model, OS version, browser version, and network.
3. Use a new invited fan account and a new invited creator account. Do not use dev identity headers or production accounts.
4. Confirm the staging banner is visible and the dev identity switcher is absent.
5. Keep browser developer or remote-inspection logs when practical, but never capture passwords, cookies, private Whispers, or child-safety material.

## Device matrix

| Device | OS | Browser | Tester/date | Decision | Notes/evidence |
|---|---|---|---|---|---|
| Physical iPhone |  | Safari |  | BLOCKED | Not run |
| Physical iPhone |  | Chrome |  | BLOCKED | Not run |
| Physical Android phone |  | Chrome |  | BLOCKED | Not run |

## Exact execution steps

Repeat the checklist in each matrix browser. Use fresh media captured on that phone in addition to known fixtures.

| ID | Test and expected result | iPhone Safari | iPhone Chrome | Android Chrome | Notes/evidence |
|---|---|---|---|---|---|
| AUTH-1 | Register an invited fan, refresh, log out, log back in, then log out. The session survives refresh and protected pages redirect after logout. | BLOCKED | BLOCKED | BLOCKED | |
| AUTH-2 | Log in as the invited creator. Admin navigation is absent and direct `/admin/moderation` access shows the server-checked denial. | BLOCKED | BLOCKED | BLOCKED | |
| POST-1 | Create and publish a text-plus-image post. Confirm it appears once on profile and detail. | BLOCKED | BLOCKED | BLOCKED | |
| POST-2 | Create a carousel with at least three phone photos. Swipe, rotate the phone, open detail, and verify ordering and image rendering. | BLOCKED | BLOCKED | BLOCKED | |
| CLIP-1 | Record or select a 1–300 second MP4 or WebM, create a direct Clip, and verify the backend-returned duration and playback. | BLOCKED | BLOCKED | BLOCKED | |
| CLIP-2 | Attempt a MOV or renamed non-video file. The upload must fail with the backend format error and no Clip may appear. | BLOCKED | BLOCKED | BLOCKED | |
| CLIP-3 | Attempt media over the configured 50 MB Clip limit. The client or backend must reject it clearly and remain usable. | BLOCKED | BLOCKED | BLOCKED | |
| CLIP-4 | Play, pause, seek near the end, background/foreground the browser, rotate, and replay a Clip. No endless spinner or audio leak. | BLOCKED | BLOCKED | BLOCKED | |
| LIVE-1 | Allow camera and microphone, preview, start a Live session, and verify local controls. | BLOCKED | BLOCKED | BLOCKED | |
| LIVE-2 | Deny camera permission. The page explains the denial and remains navigable; retry after enabling permission in phone settings. | BLOCKED | BLOCKED | BLOCKED | |
| LIVE-3 | Deny microphone permission. The page explains the denial and remains navigable; retry after enabling permission. | BLOCKED | BLOCKED | BLOCKED | |
| LIVE-4 | End the session and save the replay as a post. Confirm processing, summary, post detail, and playback. | BLOCKED | BLOCKED | BLOCKED | |
| LIVE-5 | Create a 1–300 second Clip from the replay and confirm the time range and playback. | BLOCKED | BLOCKED | BLOCKED | |
| RANGE-1 | On the protected replay, seek to the middle and near the end. Inspect remotely when practical and verify byte-range playback returns partial content or a valid signed range response, without downloading from byte zero after every seek. | BLOCKED | BLOCKED | BLOCKED | |
| MEDIA-1 | Copy an active uploaded post-media URL, quarantine/remove the owning content with an authorized test moderator, then reload the copied URL as a normal user. It must fail. | BLOCKED | BLOCKED | BLOCKED | |
| NET-1 | Throttle or move between Wi-Fi and cellular during image/Clip upload. Verify a clear failure or recovery, retry without duplicate content, and cancel if the UI offers cancel. | BLOCKED | BLOCKED | BLOCKED | |
| NET-2 | Interrupt the network during replay finalization. Restore it and retry with no duplicate replay/post. | BLOCKED | BLOCKED | BLOCKED | |

For iPhone Chrome, record WebKit-specific behavior separately even though it uses the iOS browser engine. For Android Chrome, test the system file picker and camera-captured MP4 path.

## Beta decision

| Decision | Meaning | Selected | Owner/date | Rationale |
|---|---|---|---|---|
| PASS | All required physical-device checks passed. |  |  | |
| FAIL | A release-blocking defect was reproduced. |  |  | |
| ACCEPTED RISK | A specific failed or unrun check has explicit owner approval and mitigation. |  |  | |
| BLOCKED | Required devices, staging, accounts, or evidence are unavailable. | Yes | Unassigned | Physical-device QA has not been executed. |

Every `ACCEPTED RISK` entry must name the failed test ID, impact, mitigation, beta population limit, owner, and expiry date. Blank cells are not passes.
