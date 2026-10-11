# Repository instructions

## Documentation

- Keep reader documentation in `README.md` (setup, commands and repository structure) and `docs/PROJECT.md` (research idea, experiment design, dataset and limitations).
- Do not create reports, acceptance documents, ADRs, migration logs, audits or handoff files unless the user explicitly requests them. Report completed work, checks and problems in the conversation.
- Store temporary task specifications and working notes only in the gitignored `.local/docs/` directory. Store generated logs, measurements and test evidence in the gitignored `artifacts/` directory.
- Update public documentation when setup, project structure or experiment conditions change. Describe the current project with factual language; omit task histories and assistant conclusions.
- Keep source tests, visual references, API contracts and reproducible infrastructure versioned. Do not treat them as disposable documentation.

## Changes and verification

- Ask the user about discrepancies between the task and the repository, important architecture changes and product decisions. User instructions take precedence over these rules.
- Preserve the shared dataset, styles, assets and framework-independent logic across implementations. Framework-specific environment adapters belong in their applications.
- Do not update visual references, fixture versions or hashes merely to make checks pass. Explain the cause and obtain approval for intentional baseline changes.
- For dependency maintenance, prefer compatible updates. If an update requires application changes, a major framework migration or different experiment conditions, stop and ask.
- Run checks relevant to the changed behavior and report failures or remaining limitations. Do not claim that an uncommitted worktree is an immutable reference.
- After dependency updates, verify that `astro check` actually reports diagnostics and that Docker builds succeed. npm hoisting can separate Astro from its checker or remove workspace `node_modules` directories expected by the existing Dockerfiles; a successful exit code alone is insufficient.
- Create commits, reference tags and rewrite Git history only when the user authorizes those actions.
