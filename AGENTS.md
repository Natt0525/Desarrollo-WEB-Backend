# Project

- The repository contains documentation in `docs/`, reference material in `references/`, a React/Vite frontend in `frontend/`, and a NestJS backend in `backend/`.
- The confirmed functional and technical requirements are in `docs/requirements.md`.
- The frontend uses React, Vite, TypeScript, GSAP, and Three.js.
- The backend uses NestJS, TypeScript, TypeORM, `mysql2`, and Vitest.
- Database schema changes are stored as versioned SQL migrations under `backend/database/migrations/`.
- The frontend and backend use npm and have separate `package.json` and `package-lock.json` files.

# Working Rules

- Base implementation decisions on files present in the repository.
- Before resuming implementation, read `docs/progress.md` for the saved state and `docs/implementation-plan.md` for pending work. Update them when completing a task.
- Follow `docs/requirements.md` and the structure documented in `docs/code-structure.md` and `docs/project-map.md`.
- Interface text is written in Spanish and currently lives in TSX components and TypeScript content or data files; no internationalization layer is configured.
- Public catalog data currently lives in `datos*.ts` files. Administrative frontend data uses `frontend/src/features/admin/compartido/estadoTemporal.ts` until the corresponding API endpoints replace it.
- The frontend must access persistent data through the backend API, not directly through the database.
- Keep TypeORM `synchronize` disabled and apply schema changes through migrations.
- Preserve existing naming and module boundaries: business names are in Spanish, shared frontend code belongs in `features/shared/` or `features/admin/compartido/`, and administrative domains belong in `features/admin/modulos/`.
- Preserve existing assets and visual references unless a change is explicitly requested.
- Respect unrelated changes already present in the worktree.

# Validation

- Frontend, from `frontend/`: run `npm.cmd run dev`, `npm.cmd run build`, and `npm.cmd run lint` as applicable.
- Backend, from `backend/`: run `npm.cmd run start:dev`, `npm.cmd run build`, `npm.cmd run lint`, and `npm.cmd run test` as applicable.
- Use `GET /health/database` to verify the configured database connection.
- Confirm additional commands in the relevant `package.json` before running them.

# Safety

- Do not delete or overwrite existing assets without explicit authorization.
- Do not add credentials, secrets, or environment-specific values to tracked files.
- Keep local `.env` files untracked; use `.env.example` for placeholders.
- Do not enable automatic TypeORM schema synchronization.
- Do not expose private data such as IMEI values, supplier information, costs, or internal photographs in public views.
- Do not use destructive Git operations or discard existing changes without explicit authorization.
