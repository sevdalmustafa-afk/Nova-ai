# NOVA AI — Next Generation Intelligence

NOVA is an independent, modular AI platform designed mobile-first.

## First milestone: NOVA 0.1
- Mobile-first chat interface
- NOVA's initial identity and German-first communication
- Server-side model adapter (OpenAI-compatible Chat Completions API)
- No API keys in the browser
- Clear demo mode when no model provider is configured

## Run locally / on a Node.js host
1. Install Node.js 20 or newer.
2. Copy `.env.example` to `.env` and configure a model provider.
3. Run `npm start`.
4. Open `http://localhost:3000`.

## Environment
- `PORT`: server port (default 3000)
- `AI_BASE_URL`: OpenAI-compatible API base URL
- `AI_API_KEY`: secret API key; server-side only
- `AI_MODEL`: model identifier

Never commit real API keys, passwords, or private user data.

## Architecture
`public/` is the mobile UI. `server.js` is the API and orchestration boundary. Future modules will separate memory, agents, creative generation, evaluation, and permissions.

NOVA's "learning" is initially explicit memory and feedback, not uncontrolled self-modification. High-impact actions require user approval.
