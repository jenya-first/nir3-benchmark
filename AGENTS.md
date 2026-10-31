# Repository instructions

## Documentation

- Reader documentation consists of `README.md` (setup, shared commands and repository structure), `docs/PROJECT.md` (research idea, experiments, dataset and limitations) and `docs/frameworks/<app>.md` (one document per implementation).
- Documents describe the current state of the project. Do not record task histories, decision rationales, superseded variants or acceptance reports; report completed work and checks in the conversation.
- Specifications in `.local/docs/` are the owner's working material, not a normative reference. Temporary notes go in `.local/docs/`; generated logs, measurements and test evidence go in `artifacts/`.
- Update the affected documents when setup, structure or experiment conditions change.
- Keep source tests, visual references, API contracts and reproducible infrastructure versioned. Do not treat them as disposable documentation.

## Changes and verification

- Ask the user about discrepancies between the task and the repository, important architecture changes and product decisions. User instructions take precedence over these rules.
- Preserve the shared dataset, styles, assets and framework-independent logic across implementations. Framework-specific environment adapters belong in their applications.
- Do not update visual references, fixture versions or hashes merely to make checks pass. Explain the cause and obtain approval for intentional baseline changes.
- For dependency maintenance, prefer compatible updates. If an update requires application changes, a major framework migration or different experiment conditions, stop and ask.
- Run checks relevant to the changed behavior and report failures or remaining limitations. Do not claim that an uncommitted worktree is an immutable reference.
- After dependency updates, verify that `astro check` actually reports diagnostics and that Docker builds succeed. npm hoisting can separate Astro from its checker or remove workspace `node_modules` directories expected by the existing Dockerfiles; a successful exit code alone is insufficient.
- Create commits, reference tags and rewrite Git history only when the user authorizes those actions.
