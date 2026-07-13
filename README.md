# Whisper Web

Frontend for the Whisper platform. Built with Next.js (App Router) and TypeScript.

## Prerequisites

- Node.js 20+
- npm

## Setup

```bash
cp .env.example .env.local
npm install
```

## Required Environment Variables

| Variable | Description | Example |
|---|---|---|
| `BACKEND_URL` | Backend API base URL (server-side only, used by Next.js rewrites) | `http://localhost:8080` |

All API requests from the browser use relative URLs (`/api/...`) and are proxied through Next.js rewrites to `BACKEND_URL`. This means only port 3000 needs to be exposed — the backend port is never accessed directly by the browser.

## Development

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

### Dev Identity

In development, set identity headers via:

- Query params: `?dev_user_id=<uuid>&dev_creator_id=<uuid>`
- localStorage: `whisper_dev_user_id`, `whisper_dev_creator_id`

A yellow banner appears at the bottom when dev identity is active.

## Build

```bash
npm run build
```

## Lint

```bash
npm run lint
```

