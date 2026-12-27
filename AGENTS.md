# TraversAble development rules

These rules are permanent for this repository and apply to every future change.

## Git checkpoints and branch safety

- Keep `main` stable, functional, and deployable.
- Start each major feature on a separate branch from the latest stable `main`.
- Before risky modifications, preserve the current state with a non-destructive snapshot branch and a named commit.
- Checkpoints are only complete when their relevant tests and production build pass.
- Use the checkpoint IDs and tags exactly: `CP-00` through `CP-07`.
- Record every checkpoint's commit, tag, implemented scope, test/build evidence, known issues, and recovery steps in [CHECKPOINTS.md](./CHECKPOINTS.md).
- Never use destructive resets, branch deletion, force pushes, or moving/deleting tags without explicit user permission.
- Keep failed experiments in their branches; recover by merging or branching from the last verified checkpoint.

## Engineering priorities

- Preserve a functional end-to-end MVP over experimental features or redesign.
- Audit existing implementations before rewriting them.
- Keep routing, accessibility validation, agent orchestration, backend adapters, and 3D rendering modular and replaceable.
- Use feature flags for experimental capabilities, especially 3D visualization and server-backed agent behavior.
- Do not add unrelated features while a checkpoint is in progress.

## Accessibility and agent integrity

- Routing and accessibility checks remain deterministic and evidence-based.
- Never claim a route is safe or verified when accessibility data is unverified.
- Agent activity logs must represent actual tool calls and returned outcomes, not fabricated reasoning.
- The agent must ask clarification questions when required inputs are missing or ambiguous.
- Any deterministic/non-LLM fallback must be visibly labeled in the product and API response.

## Secrets and dependencies

- Keep API credentials server-side only.
- Commit `.env.example` with placeholders, never real credentials.
- Inspect dependency vulnerabilities and distinguish runtime risks from development-only risks.
- Do not run forced or destructive dependency upgrades without explicit permission.
