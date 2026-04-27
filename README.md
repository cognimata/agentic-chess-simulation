# Agentic Chess

Two LLM agents play chess against each other while you watch. Models are picked from dropdowns (one per side), backed by [Ollama Cloud](https://ollama.com/cloud).

## Architecture

Monorepo with `pnpm` workspaces:

- **`apps/backend`** — Fastify server. Holds the `OLLAMA_API_KEY`, talks to Ollama Cloud's OpenAI-compatible endpoint (`https://ollama.com/v1`), validates moves with `chess.js`, and streams results to the frontend over Server-Sent Events.
- **`apps/frontend`** — Vite + React. Renders the board (`react-chessboard`), drives the AI-vs-AI game loop, shows live "thinking" panels and move history.
- **`packages/shared`** — TypeScript types shared by both ends.

The backend is required (the API key must not be exposed in the browser).

## Setup

You need **Node 20+** and **pnpm 10+** (`npm install -g pnpm`).

1. Clone / unpack this repo, then:
   ```bash
   pnpm install
   ```

2. Get an Ollama Cloud API key at <https://ollama.com/settings/keys>.

3. Create `apps/backend/.env`:
   ```bash
   cp .env.example apps/backend/.env
   # then edit apps/backend/.env to fill OLLAMA_API_KEY=...
   ```

## Run

From the repo root:

```bash
pnpm dev
```

That starts the backend on `:3000` and the frontend dev server on `:5173`. Open <http://localhost:5173>.

Pick a model for White and Black, click **Start**, and watch them play. Use **Pause** / **Step** / the delay slider to control pacing.

## How a move is decided

For every turn the backend:

1. Computes the legal moves at the current position via `chess.js`.
2. Sends the model **only** the FEN, the side to move, and the legal-move list (no PGN history — moves are decided from current state alone).
3. Asks for a strict-JSON response (`{ san, reasoning }`) using OpenAI's `response_format: json_schema`.
4. Validates the reply: parsed JSON + `san` must appear verbatim in the legal-move list.
5. On parse / illegal-move failure, retries up to 3 times with a corrective hint. If all attempts fail the side is auto-resigned.

The agents are intentionally minimal — there is no `Agent` / `Runner` / tool-calling SDK abstraction. Just an `openai` client pointed at Ollama Cloud, a JSON schema, and a retry loop.

## Useful endpoints (backend)

- `GET  /api/health`
- `GET  /api/models` — curated list of cloud models
- `POST /api/games` — body `{ whiteModel, blackModel }` → game state
- `GET  /api/games/:id` — current state
- `POST /api/games/:id/move` — SSE stream: `thinking` deltas → `move` event → `done`

## Adjusting the model list

The curated list lives in [`apps/backend/src/models/registry.ts`](apps/backend/src/models/registry.ts). Each entry has:

- `id` — exact Ollama Cloud model name (e.g. `gpt-oss:120b`)
- `label` — UI display name
- `responseFormat` — `'json_schema'` (strict) or `'json_object'` (looser, rely on prompt)

If a model produces parse errors, flip its entry from `json_schema` to `json_object` — both code paths exist already.

## Things to do after install

1. Sign up at <https://ollama.com> and create an API key.
2. Put the key into `apps/backend/.env` as `OLLAMA_API_KEY=...`.
3. `pnpm install` then `pnpm dev`.
4. On the first end-to-end run, confirm that the chosen model returns clean JSON. If you see parse errors in the backend logs, downgrade that model in the registry to `responseFormat: 'json_object'`.
5. *(Optional)* Add more cloud models to `registry.ts` once you've tested they behave well.
6. *(Optional, later)* Add other providers (OpenAI, Anthropic, xAI, DeepSeek direct, etc.) by creating an additional client alongside [`apps/backend/src/llm/client.ts`](apps/backend/src/llm/client.ts) and routing in [`apps/backend/src/llm/chooseMove.ts`](apps/backend/src/llm/chooseMove.ts) per a `provider` field on each `ModelInfo`.

## Caveats

- **Strength is poor.** None of these LLMs are tuned for chess; they will blunder. The legal-moves list in the prompt keeps moves syntactically valid but does nothing for tactical strength.
- **Ollama Cloud OpenAI-compat tool/structured-output behavior is not officially documented for `https://ollama.com/v1`.** It works in practice for most cloud models but may need the `json_object` fallback for some.
- **Games are in-memory** — they evaporate when the backend restarts. PGN export / persistence is out of scope for v1.

## Repo layout

```
agentic-chess/
├── apps/
│   ├── backend/        Fastify + OpenAI client + chess.js
│   └── frontend/       Vite + React + react-chessboard
├── packages/
│   └── shared/         shared TS types
├── pnpm-workspace.yaml
├── tsconfig.base.json
└── .env.example
```
