# TraversAble checkpoint ledger

This ledger is the source of truth for the project's Git safety process. A checkpoint is only marked **COMPLETE** after its stated tests and build pass. A preserved snapshot is not a release checkpoint.

## Current safety state

- CP-03 is verified on `feature/cp03-e2e-mvp` at commit `12d3c13` and tag `CP-03`.
- CP-06 is verified on `release/cp06-deployment` at commit `703716b0b4377ea9a3b612b9876c42610dad5ead` and tag `CP-06`.
- The stable recovery point before CP-04 is `CP-03`; no architectural redesign has started.
- The working tree was clean when the CP-06 tag was created.
- No destructive Git operation, tag move, branch deletion, or force push has been performed.

## Checkpoint ledger

| ID | Name | Commit | Tag | Status | Required evidence | Known issues |
| --- | --- | --- | --- | --- | --- | --- |
| CP-00 | Project foundation | `3f55338` | `CP-00` | COMPLETE | `npm test` passed: 3/3; `npm run build` passed on feature branch and stable `main` | Vite reports a large bundle warning; npm reports 6 audit vulnerabilities |
| CP-01 | Routing engine | `9833d15` | `CP-01` | COMPLETE | Exact commit checkout: `npm test` passed 7/7; `npm run build` passed | Vite reports a large bundle warning; routing metadata is simulated/unverified by design |
| CP-02 | AI agent and tool calling | `7d20c35` + `8166cc0` | `CP-02` | COMPLETE | Backend: 6 unittest cases + Python compile passed; frontend: 9 Vitest tests + production build passed | Superseded provider smoke coverage is recorded by CP-03; fallbacks remain labeled |
| CP-03 | Functional end-to-end MVP | `12d3c13` | `CP-03` | COMPLETE | Exact commit validation: 8 backend unittest cases, 11 frontend Vitest tests, TypeScript check, production build, live Groq Responses tool-calling smoke, browser/API integration, barrier replan, blocked-route, clarification, unverified-data and fallback checks passed | Groq free-tier rate limits can trigger labeled deterministic fallback; accessibility data remains simulated and unverified; Vite reports a large bundle warning |
| CP-04 | Interactive 3D environment | pending | pending | NOT STARTED | client build + map interaction smoke test | Controlled by `VITE_ENABLE_3D` |
| CP-05 | UI/UX polish | pending | pending | NOT STARTED | client build + visual/manual smoke test | Preserve accessibility warnings |
| CP-06 | Deployment-ready release | `703716b0b4377ea9a3b612b9876c42610dad5ead` | `CP-06` | COMPLETE | Exact tagged commit: 9 backend unittest cases, 11 frontend Vitest tests, TypeScript check, production build, public Render health, exact-origin CORS, live Groq tool calling, public browser integration, and Lift B autonomous reroute to Lift A passed | Groq free-tier rate limits can trigger labeled deterministic fallback; simulated accessibility remains unverified; CP-04/CP-05 remain deferred; Vite reports a large bundle warning |
| CP-07 | Submission-ready release | pending | pending | NOT STARTED | full test/build/demo checklist | Must be promoted only from stable main |

## Branch policy

- `main` is the only stable/deployable branch.
- Major work uses a named branch: `feature/routing-engine`, `feature/agent-tools`, `feature/e2e-mvp`, `feature/3d-environment`, `feature/ui-polish`, `feature/deployment`, or `feature/submission`.
- Before a risky change, create a non-destructive safety branch such as `snapshot/pre-<short-description>-<date>` and record its starting commit here.
- Failed experiments stay in their feature or experiment branch. Never delete or reset branches to recover.
- A completed checkpoint is merged to `main` only after its tests and build pass, then tagged with the exact checkpoint ID (`CP-00`, etc.).

## Recovery instructions

1. Recover the verified baseline with `git switch feature/cp03-e2e-mvp` and `git checkout CP-03` only for inspection; never reset or delete branches.
2. Run the backend with the server-side `.env` and the frontend with `npm run dev`.
3. If CP-04 fails, preserve the experiment on its feature branch and return to `CP-03` for the functional MVP.
4. Re-run `python3 -m unittest discover -s backend -p 'test_*.py'`, `npm test`, and `npm run build` before any later checkpoint tag.
5. Public recovery URLs: `https://travers-able.vercel.app/` and `https://traversable-agent.onrender.com/health`.

## Security and modularity rules

- Never commit `.env`, credentials, API keys, or provider secrets.
- Keep deterministic routing, agent orchestration, backend adapters, and the 3D renderer replaceable modules.
- Use feature flags for experimental capabilities; disabling 3D must not break route planning or the non-3D UI.
