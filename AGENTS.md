# Agent Instructions — whisper-web

This repository is the frontend for Whisper.

Frontend owns:

- UI screens
- components
- API client integration
- dev identity UI
- UX behavior

Do not edit `whisper-core`.

---

## Required Docs

Read these before frontend implementation:

- `docs/AGENT_IDENTITY.md`
- `docs/UI_SPEC.md`
- `docs/UI_WIREFRAME_NOTES.md`
- `docs/FRONTEND_STACK_DECISION.md`
- `docs/CORE_REFERENCE.md`

---

## Frontend Rules

- Next.js
- TypeScript
- no comments in code
- no heavy UI frameworks unless explicitly approved
- components must be small and separated
- no secrets
- do not invent backend fields
- do not modify backend API contracts
- dev identity UI only in development
- dev identity headers only in development

---

## Product Rules

The UI must reinforce:

- Whispers are private.
- Only the creator sees a Whisper.
- Stitches are public.
- Stitches never reveal fan identity.
- Fans never see other fans.

Do not introduce:

- public comments
- fan-to-fan visibility
- follower counts
- popularity metrics
- chat behavior

---

## Verification

Run:

npm run build

Use Playwright MCP to inspect the running UI when available.

Always provide a one-line commit message after implementation.

---

## Known Remaining Gaps

- **Public Stitch fan-identity guard (frontend)**: StitchForm already strips fan
  message before submit (uses `publicPrompt`), but UI copy could be more explicit that
  identity is never shown publicly.

