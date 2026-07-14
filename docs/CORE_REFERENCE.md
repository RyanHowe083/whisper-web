# Core Reference (Frontend → Backend Contract)

This repository (whisper-web) is the frontend for the Whisper platform.

Backend repository: whisper-core

This file defines the non-negotiable behavioral contract between UI and API.

---

## Product Invariants

These rules must never be violated in the UI:

- Whispers are private to the creator.
- Stitches are public but must never expose fan identity.
- No public comment threads.
- No fan-to-fan visibility.
- No follower counts or popularity metrics.
- Creator controls what becomes public.

The UI must always clearly indicate:
- Whether content is private or public.
- Who can see it.

---

## Identity Model (Development Only)

Development headers used by backend:

- `X-User-Id` (fan identity)
- `X-Creator-Id` (creator identity)

Rules:

- These headers must only be attached when `NODE_ENV === "development"`.
- The UI must never auto-enable identity injection in production builds.
- The dev identity control must be clearly labeled as development-only.
- A real cookie session and development identity mode cannot be active at the same time.

---

## API Expectations (Current)

The UI consumes these endpoints:

Creator:
- `GET /api/creator/whispers`
- `GET /api/creator/signal-inbox`
- `PATCH /api/creator/signal-inbox/clusters/{clusterId}/status`
- `PATCH /api/creator/signal-inbox/clusters/status`
- `POST /api/creator/signal-inbox/clusters/{clusterId}/public-answers`
- `POST /api/creator/whispers/{id}/react`
- `POST /api/creator/whispers/{id}/reply`
- `POST /api/creator/whispers/{id}/stitch`
- `POST /api/creator/whispers/{id}/report`
- `POST /api/creator/whispers/{id}/block`
- `GET /api/creator/blocks`
- `POST /api/creator/live`
- `GET /api/creator/live/{sessionId}/whispers`
- `PATCH /api/creator/live/{sessionId}/whispers/{questionId}/status`
- `POST /api/creator/live/{sessionId}/whispers/{questionId}/response`

Signal Inbox responses contain exact persisted cluster membership counts, confidence, classifier version, review state, and identity-free representative Reply examples. The UI must label low-confidence deterministic groupings and must never imply that an AI provider was used when the backend reports `deterministic-v1`.

Cluster responses include `publicAnswerEligibleReplyCount` and `publicAnswerBlockReason`. The UI uses those server-derived fields to enable or disable Public Answer creation. Publishing requires a creator-authored `summarizedQuestion` and `answer`; successful Public Answers return `similarReplyCount` without returning a cluster ID, source Reply ID, or participant identity.

Fan:
- `GET /api/fan/inbox`

Public:
- `GET /api/stitches`
    - Optional filtering by `creatorId` if supported
- `POST /api/live/{sessionId}/whispers`
- `GET /api/live/{sessionId}/questions/{questionId}/status`

If the backend API changes, this document must be updated.

---

## Frontend Boundaries

The frontend must NOT:

- Modify backend logic.
- Assume new API fields without confirmation.
- Introduce new platform behaviors.
- Invent social features not defined in specs.

If a required field is missing from API:
- Request it from backend.
- Do not mock or fabricate it in production logic.

---

## UX Philosophy Reminder

The platform should feel:

- Calm
- Intentional
- Private-first
- Creator-controlled

Never dopamine-driven.
Never noisy.
