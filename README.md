# RepoDiff Auditor

RepoDiff Auditor is a local-first Next.js application for comparing repository working trees or Git refs. It computes byte hashes and line diffs, parses TypeScript/JavaScript imports with the TypeScript AST, detects manifest versions, scans license boundaries, answers evidence-based questions, and exports Markdown, JSON, and HTML reports.

Source code stays on the local machine. An external LLM is not required for the deterministic analysis workflow.

## Start locally

```bash
pnpm install
copy .env.example .env
pnpm prisma generate
pnpm prisma migrate deploy
pnpm dev
```

Open [http://localhost:3000](http://localhost:3000). Use **Load sample** for the bundled comparison or enter two local absolute paths. `WORKTREE` compares current files; a branch, tag, or commit reads tracked files directly from that Git object.

## Commands

```bash
pnpm dev
pnpm build
pnpm test
pnpm lint
```

## Connectors and tokens

- GitHub: create a fine-grained personal access token with read-only repository contents and metadata. Set `GITHUB_TOKEN` in `.env`; never paste tokens into repository URLs.
- Azure DevOps: create a PAT with `Code (Read)` scope and set `AZURE_DEVOPS_TOKEN`.
- OpenAI-compatible provider: set `OPENAI_BASE_URL`, `OPENAI_API_KEY`, and `OPENAI_MODEL`. The current deterministic engine does not send code externally.

Tokens are never returned by an API route or rendered in the UI. Keep `.env` out of version control.

## Security model

- Git is invoked through `execFile` with argument arrays, never interpolated shell commands.
- Git refs and local paths are validated.
- Repository contents are treated as untrusted data and are never executed.
- Generated output, dependencies, and common build directories are ignored by default.
- Configure `REPODIFF_ALLOWED_ROOTS` using the platform path separator to restrict readable folders.

## Docker

```bash
docker compose up --build
```

Set `REPOSITORY_ROOT` to a host folder that should be mounted read-only at `/repositories`.

## Current connector scope

The complete working path is local directories and local Git repositories, including branches, tags, and commits. The settings surface and credential model reserve GitHub and Azure DevOps tokens, while remote clone/API selector workflows are the next connector layer. Reports are technical analysis, not legal advice.
