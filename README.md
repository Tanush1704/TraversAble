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

## Free deployment

The verified free deployment is a Vercel static frontend plus a Render free web service for FastAPI:

- Frontend: https://travers-able.vercel.app/
- Backend: https://traversable-agent.onrender.com
- Health check: https://traversable-agent.onrender.com/health
- API docs: https://traversable-agent.onrender.com/docs

`render.yaml` pins Python 3.12.11 and configures the backend without embedding a secret. The only production secret is `GROQ_API_KEY`, entered in Render's service Environment settings as a protected variable. Do not add it to Vercel: Vercel only needs `VITE_AGENT_API_URL=https://traversable-agent.onrender.com`. Production CORS is restricted to `https://travers-able.vercel.app`; the backend also ignores stale wildcard entries in the Render environment. The browser receives only the backend URL, never the Groq key.

Deployment checklist:

1. Create a public GitHub repository and push the verified release branch.
2. Create the Render service from `render.yaml`, choose the free plan, and enter `GROQ_API_KEY` manually in Render's Environment settings.
3. Import the repository into Vercel, set `VITE_AGENT_API_URL=https://traversable-agent.onrender.com`, and deploy on the free tier.
4. Verify `/health`, a live request reporting `llm-tool-calling`, and a broken-lift replan whose activity timeline records `report_barrier` and route tools.

If the Groq free tier is rate-limited, the API deliberately returns a visible deterministic fallback. That fallback is not a live-provider success and must be disclosed in a demo.

## Limitations and next steps

This is a simulated building and does not provide authentication, computer vision, real-time positioning, multiple buildings, or live lift telemetry. The provider loop is implemented, but production deployment still needs a signed building-data service, live evidence sources, rate limiting, and an explicit provider error/observability policy. Unverified lift/corridor state must remain visible to users until sensor or staff evidence is available.

## Design and development provenance

The product direction was informed by the requested Ground Control level of spatial polish and by the accessibility-navigation problem statement; no Ground Control code or assets were copied. The actual hackathon implementation was built by TwoBrainCells from scratch: a deterministic graph engine and simulated two-floor hospital came first, followed by server-side tool orchestration, Groq-compatible live function calling, frontend/backend integration, and checkpointed validation. CP-04 and CP-05 architectural redesign work was intentionally deferred for this submission build.

## Three-minute demo script

1. **0:00–0:25 — Context.** “TraversAble handles the moment an accessible journey stops being predictable. The building is fictional and simulated, but the agent contract is real: no route is called verified without a tool result.”
2. **0:25–1:05 — Initial request.** Enter: “I use a wheelchair. Take me from reception to cardiology.” Show the primary lift route, the independent backup route, and the activity timeline. Point out the two options and the resilience label.
3. **1:05–1:45 — Profile adaptation.** Switch to crutches or ask for radiology. Show that profile constraints are applied to the graph and the route changes without hand-written reasoning.
4. **1:45–2:25 — Unexpected barrier.** Click “Report broken lift / corridor.” The environment changes, `report_barrier` triggers replanning, the primary route changes, and the timeline records the actual tool events. If no accessible route remains, the UI says so plainly.
5. **2:25–3:00 — Close.** “The destination did not change. The route did. TraversAble makes that change explicit, traceable, and accessibility-aware.”

Submission links: [live frontend](https://travers-able.vercel.app/), [backend health](https://traversable-agent.onrender.com/health), [API docs](https://traversable-agent.onrender.com/docs), and [public source repository](https://github.com/Tanush1704/TraversAble).
