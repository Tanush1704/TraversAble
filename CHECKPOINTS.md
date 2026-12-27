# TraversAble checkpoint ledger

This ledger is the source of truth for the project's Git safety process. A checkpoint is only marked **COMPLETE** after its stated tests and build pass. A preserved snapshot is not a release checkpoint.

## Current safety state

- Existing implementation: preserved as an **UNVERIFIED SNAPSHOT** in the working tree.
- Git status: **AVAILABLE** — Git, Node, npm, and Python are available after the environment repair.
- No commit, tag, branch, or checkpoint hash is being fabricated.
- No destructive Git operation has been performed.
- Recovery once Git is repaired: run `git init -b main`, commit this workspace as `snapshot: preserve pre-checkpoint workspace (unverified)`, then create the feature branches and checkpoint commits below.

## Checkpoint ledger

| ID | Name | Commit | Tag | Status | Required evidence | Known issues |
| --- | --- | --- | --- | --- | --- | --- |
| CP-00 | Project foundation | `3f55338` | `CP-00` | COMPLETE | `npm test` passed: 3/3; `npm run build` passed on feature branch and stable `main` | Vite reports a large bundle warning; npm reports 6 audit vulnerabilities |
| CP-01 | Routing engine | `9833d15` (complete code) | `CP-01` currently points to `2e99951` and needs explicit retarget permission | BLOCKED FOR TAG REPAIR | `npm test` passed: 7/7; `npm run build` passed on feature branch and stable `main` | Tag was created one commit before the required `RouteResult.verified` type; no CP-02 work starts until corrected |
| CP-02 | AI agent and tool calling | pending | pending | NOT STARTED | agent/tool integration tests + client/backend checks | Provider adapter must remain server-side |
| CP-03 | Functional end-to-end MVP | pending | pending | NOT STARTED | end-to-end smoke test + client build | No route may be presented as verified without evidence |
| CP-04 | Interactive 3D environment | pending | pending | NOT STARTED | client build + map interaction smoke test | Controlled by `VITE_ENABLE_3D` |
| CP-05 | UI/UX polish | pending | pending | NOT STARTED | client build + visual/manual smoke test | Preserve accessibility warnings |
| CP-06 | Deployment-ready release | pending | pending | NOT STARTED | production build + backend health check | No secrets in client or repository |
| CP-07 | Submission-ready release | pending | pending | NOT STARTED | full test/build/demo checklist | Must be promoted only from stable main |

## Branch policy

- `main` is the only stable/deployable branch.
- Major work uses a named branch: `feature/routing-engine`, `feature/agent-tools`, `feature/e2e-mvp`, `feature/3d-environment`, `feature/ui-polish`, `feature/deployment`, or `feature/submission`.
- Before a risky change, create a non-destructive safety branch such as `snapshot/pre-<short-description>-<date>` and record its starting commit here.
- Failed experiments stay in their feature or experiment branch. Never delete or reset branches to recover.
- A completed checkpoint is merged to `main` only after its tests and build pass, then tagged with the exact checkpoint ID (`CP-00`, etc.).

## Recovery instructions

1. Repair or install the host Git/Developer Tools, then confirm `git --version` works.
2. Run `git init -b main` if `.git` is absent.
3. Preserve this workspace: `git add -A && git commit -m "snapshot: preserve pre-checkpoint workspace (unverified)"`.
4. Create `snapshot/pre-cp00-2026-12-27` at that commit; do not tag it as complete.
5. Run `npm install`, `npm test`, and `npm run build`.
6. If all pass, create CP-00 on a feature branch, merge it to `main`, tag `CP-00`, and fill in the resulting hash/test output above.

## Security and modularity rules

- Never commit `.env`, credentials, API keys, or provider secrets.
- Keep deterministic routing, agent orchestration, backend adapters, and the 3D renderer replaceable modules.
- Use feature flags for experimental capabilities; disabling 3D must not break route planning or the non-3D UI.
