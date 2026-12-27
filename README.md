# TraversAble

> The route changes. Your destination doesn't.

TraversAble is the TwoBrainCells entry for AI Agent Hackathon 2026: an autonomous accessibility agent that plans, verifies, and dynamically replans indoor journeys when a barrier appears.

## MVP status

The working MVP includes a fictional two-floor Mercy General hospital, wheelchair and crutch profiles, natural-language request parsing, deterministic accessibility-aware routing, primary and independent backup routes, route resilience classification, barrier reporting with replanning, a 3D map, and a tool-backed activity timeline. The backend supports genuine server-side function calling through Groq's OpenAI-compatible Responses API. All building data is clearly simulated. Accessibility is not asserted as safe when it has not been verified.

## Architecture

- `src/data/building.ts` — simulated nodes, edges, floor plan, accessibility metadata.
- `src/lib/routing.ts` — deterministic Dijkstra-style graph search with profile constraints and block lists.
- `src/lib/agent.ts` — named agent-tool orchestration: parse request, check accessibility, plan, calculate backup, verify resilience.
- `src/components/Map3D.tsx` — React Three Fiber map with primary and backup path overlays.
- `backend/main.py` — FastAPI entry point for the server-side agent.
- `backend/agent.py` — OpenAI Responses API tool-call loop, actual tool event capture, clarification handling, and explicitly labeled deterministic fallback.
- `backend/tools.py` / `backend/routing.py` — deterministic tool implementations and graph routing used by both LLM-selected and fallback workflows.

## Run locally

```bash
npm install
npm run dev
```

Optional API:

```bash
python -m venv .venv && source .venv/bin/activate
pip install -r backend/requirements.txt
uvicorn backend.main:app --reload --port 8000
```

For free-tier server-backed tool calling, copy `.env.example` to `.env` and set `GROQ_API_KEY` server-side. The browser never receives this value. The default model is `openai/gpt-oss-20b` through `https://api.groq.com/openai/v1`. Groq rate limits and provider failures return `mode: deterministic-fallback` with a visible reason; they never claim that simulated accessibility is verified. Paid OpenAI usage is opt-in only via `LLM_PROVIDER=openai`.

`npm run build` produces the production client bundle. `npm test` runs the routing tests.

## Limitations and next steps

This is a simulated building and does not provide authentication, computer vision, real-time positioning, multiple buildings, or live lift telemetry. The provider loop is implemented, but production deployment still needs a signed building-data service, live evidence sources, rate limiting, and an explicit provider error/observability policy. Unverified lift/corridor state must remain visible to users until sensor or staff evidence is available.

## Three-minute demo script

1. **0:00–0:25 — Context.** “TraversAble handles the moment an accessible journey stops being predictable. The building is fictional and simulated, but the agent contract is real: no route is called verified without a tool result.”
2. **0:25–1:05 — Initial request.** Enter: “I use a wheelchair. Take me from reception to cardiology.” Show the primary lift route, the independent backup route, and the activity timeline. Point out the two options and the resilience label.
3. **1:05–1:45 — Profile adaptation.** Switch to crutches or ask for radiology. Show that profile constraints are applied to the graph and the route changes without hand-written reasoning.
4. **1:45–2:25 — Unexpected barrier.** Click “Report broken lift / corridor.” The environment changes, `report_barrier` triggers replanning, the primary route changes, and the timeline records the actual tool events. If no accessible route remains, the UI says so plainly.
5. **2:25–3:00 — Close.** “The destination did not change. The route did. TraversAble makes that change explicit, traceable, and accessibility-aware.”
