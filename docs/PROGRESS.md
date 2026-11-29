# Прогресс

Начальное состояние: документация подготовлена; состояние существующего репозитория не проверено. Ни одна задача не отмечена выполненной.

Статусы задачи: TODO → IN_PROGRESS → SELF_CHECKED → APPROVED → DONE. SELF_CHECKED означает самопроверку, не независимое ревью. При замечаниях: CHANGES_REQUESTED → IN_PROGRESS → SELF_CHECKED. BLOCKED — отдельное состояние. APPROVED присваивается после принятия пакета; DONE после разрешённого коммита. Статусы пакетов: TODO, IN_PROGRESS, READY_FOR_REVIEW, CHANGES_REQUESTED, APPROVED, DONE, BLOCKED.

Пакет BATCH-01: APPROVED после независимого ревью attempt 6, проверки чистой установки и согласования пользователем MINOR R6-01. Разрешённый коммит ещё не создан; BATCH-02 не начат.

| ID       | Статус       | Review | Commit | Блокер |
| -------- | ------------ | ------ | ------ | ------ |
| TODO-001 | APPROVED | attempt-6 + approval | — | — |
| TODO-002 | APPROVED | attempt-6 + approval | — | — |
| TODO-003 | APPROVED | clean-install + approval | — | — |
| TODO-004 | APPROVED | attempt-6 + approval | — | — |
| TODO-005 | APPROVED | attempt-6 + approval | — | — |
| TODO-006 | APPROVED | attempt-6 + approval | — | — |
| TODO-007 | APPROVED | attempt-6 + approval | — | — |
| TODO-008 | APPROVED | attempt-6 + approval | — | — |
| TODO-009 | APPROVED | attempt-6 + approval | — | — |
| TODO-010 | APPROVED | attempt-6 + approval | — | — |
| TODO-011 | TODO         | —      | —      | —      |
| TODO-012 | TODO         | —      | —      | —      |
| TODO-013 | TODO         | —      | —      | —      |
| TODO-014 | TODO         | —      | —      | —      |
| TODO-015 | TODO         | —      | —      | —      |
| TODO-016 | TODO         | —      | —      | —      |
| TODO-017 | TODO         | —      | —      | —      |
| TODO-018 | TODO         | —      | —      | —      |
| TODO-019 | TODO         | —      | —      | —      |
| TODO-020 | TODO         | —      | —      | —      |
| TODO-021 | TODO         | —      | —      | —      |
| TODO-022 | TODO         | —      | —      | —      |
| TODO-023 | TODO         | —      | —      | —      |
| TODO-024 | TODO         | —      | —      | —      |
| TODO-025 | TODO         | —      | —      | —      |
| TODO-026 | TODO         | —      | —      | —      |
| TODO-027 | TODO         | —      | —      | —      |
| TODO-028 | TODO         | —      | —      | —      |
| TODO-029 | TODO         | —      | —      | —      |
| TODO-030 | TODO         | —      | —      | —      |
| TODO-031 | TODO         | —      | —      | —      |
| TODO-032 | TODO         | —      | —      | —      |
| TODO-033 | TODO         | —      | —      | —      |
| TODO-034 | TODO         | —      | —      | —      |
| TODO-035 | TODO         | —      | —      | —      |
| TODO-036 | TODO         | —      | —      | —      |
| TODO-037 | TODO         | —      | —      | —      |
| TODO-038 | TODO         | —      | —      | —      |
| TODO-039 | TODO         | —      | —      | —      |
| TODO-040 | TODO         | —      | —      | —      |
| TODO-041 | TODO         | —      | —      | —      |
| TODO-042 | TODO         | —      | —      | —      |
| TODO-043 | TODO         | —      | —      | —      |
| TODO-044 | TODO         | —      | —      | —      |
| TODO-045 | TODO         | —      | —      | —      |
| TODO-046 | TODO         | —      | —      | —      |
| TODO-047 | TODO         | —      | —      | —      |
| TODO-048 | TODO         | —      | —      | —      |
| TODO-049 | TODO         | —      | —      | —      |
| TODO-050 | TODO         | —      | —      | —      |
| TODO-051 | TODO         | —      | —      | —      |
| TODO-052 | TODO         | —      | —      | —      |
| TODO-053 | TODO         | —      | —      | —      |
| TODO-054 | TODO         | —      | —      | —      |
| TODO-055 | TODO         | —      | —      | —      |
| TODO-056 | TODO         | —      | —      | —      |
| TODO-057 | TODO         | —      | —      | —      |
| TODO-058 | TODO         | —      | —      | —      |
| TODO-059 | TODO         | —      | —      | —      |
| TODO-060 | TODO         | —      | —      | —      |
| TODO-061 | TODO         | —      | —      | —      |
| TODO-062 | TODO         | —      | —      | —      |
| TODO-063 | TODO         | —      | —      | —      |
| TODO-064 | TODO         | —      | —      | —      |
| TODO-065 | TODO         | —      | —      | —      |
| TODO-066 | TODO         | —      | —      | —      |
| TODO-067 | TODO         | —      | —      | —      |
| TODO-068 | TODO         | —      | —      | —      |
| TODO-069 | TODO         | —      | —      | —      |
| TODO-070 | TODO         | —      | —      | —      |
| TODO-071 | TODO         | —      | —      | —      |
| TODO-072 | TODO         | —      | —      | —      |
| TODO-073 | TODO         | —      | —      | —      |
| TODO-074 | TODO         | —      | —      | —      |
| TODO-075 | TODO         | —      | —      | —      |
| TODO-076 | TODO         | —      | —      | —      |
| TODO-077 | TODO         | —      | —      | —      |
| TODO-078 | TODO         | —      | —      | —      |
| TODO-079 | TODO         | —      | —      | —      |

## Журнал изменений

- 2026-11-28: TODO-001 → SELF_CHECKED. Comparison of PDF assignment vs SPECIFICATION.md and ARCHITECTURE.md. Discrepancies identified and documented. See analysis below.
- 2026-11-28: TODO-002 → SELF_CHECKED. Architecture alignment: PostgreSQL confirmed as DB, React 19+Vite+Ant Design as frontend stack, middleware order verified (request logger → security → public → Bearer → JSON → routes → 404 → static → fallback → error middleware). All decisions confirmed by user.
- 2026-11-28: TODO-003 → SELF_CHECKED. Root package.json, workspace manifests (client, server, packages/contracts), and lock file initialized. npm ci compatible setup complete.
- 2026-11-28: TODO-004 → SELF_CHECKED. TypeScript strict configuration across 3 workspaces (client, server, contracts). tsc --noEmit passes without any/ignore in all workspaces.
- 2026-11-28: TODO-005 → SELF_CHECKED. ESLint flat config, Prettier, and editorconfig initialized across all workspaces. lint and format check pass without errors.
- 2026-11-28: TODO-006 → SELF_CHECKED. .gitignore and .env.example created. No hardcoded secrets found. Environment placeholders documented.
- 2026-11-28: TODO-007 → SELF_CHECKED. Task, CreateTaskRequest, UpdateTaskRequest, Author, and ApiErrorResponse DTOs created in @todo/contracts package. TypeScript strict mode passes; all interfaces exported via index.ts.
- 2026-11-28: TODO-008 → SELF_CHECKED. Author and ApiErrorResponse DTOs confirmed in @todo/contracts package; both client and server workspaces can import @todo/contracts. Public exports (index.ts) established for cross-workspace usage.
- 2026-11-28: TODO-009 → SELF_CHECKED. Zod env schema with explicit boolean parsing, required fields, and loadEnv function created in server/config. Validation fails fast with clear errors on invalid config; type-safe EnvConfig returned.
- 2026-11-28: TODO-010 → SELF_CHECKED. docker-compose.yml created with PostgreSQL service, pg_data volume, and healthcheck. App service depends on DB being healthy before starting.
- 2026-11-29: Fixed ESLint version compatibility (R3-02): downgraded to ESLint 8.57.0 + @typescript-eslint 7.0.0, restored TypeScript parser in all flat configs (R3-01). Fixed tsconfig moduleResolution to "node" for TypeScript 5.0 compatibility (R3-03). Fixed .editorconfig end_of_line to lf (R3-09).
- 2026-11-29: Fixed package.json devDependencies: typescript ^5.0.0, @typescript-eslint packages ^7.0.0, eslint ^8.57.0, @types/node ^18.0.0.
- 2026-11-29: Added lint script to @todo/contracts package.json. Fixed tsconfig.moduleResolution to "node" in all three workspaces.
- 2026-11-29: Fixed CJS/ESM conflict (R3-03): changed import in server/src/config/env.ts from './env.schema' to './env.schema.js'; npm run build and node load of emitted JS pass.
- 2026-11-29: Fixed test configuration (R3-05): added test script to packages/contracts/package.json ("echo 'no tests yet'"); added client/src/index.test.ts; npm run test passes across all workspaces.
- 2026-11-29: Fixed TODO-001 report (R3-07): rewrote report to fix length() byte/count description, reconcile summary with matrix (71/79), remove incorrect PDF attributions (middleware order, AppError/ErrorCode); all discrepancy explanations justified.
- 2026-11-29: Fixed .gitignore (R3-08): added server/.env.production and client/.env exclusion rules; git check-ignore passes for both.
- 2026-11-29: Fixed format (R3-09): ran npx prettier --write on client/index.html, client/vite.config.ts, server/src/config/env.schema.test.ts.
- 2026-11-29: Created docs/reviews/BATCH-01-fix-cycle-3.md documenting all R3-01–R3-09 fixes.
- 2026-11-29: npm run lint passes across all workspaces. npm run typecheck passes across all workspaces. npm run test passes across all workspaces. npm run build passes across all workspaces.
- 2026-11-29: Fix cycle 4 (R5-01–R5-05). Upgraded @typescript-eslint to 8.74.0 and registered the plugin in all flat configs; probe now produces @typescript-eslint/no-unused-vars and no-explicit-any diagnostics. Corrected TODO-001 report (AppError/ErrorCode as project decision, 中 = 3 UTF-8 bytes, exact matrix summary 71/66/3/1/1/0). .gitignore covers **/.env and **/.env.* with !**/.env.example. Removed the placeholder client test; client uses `vitest run --passWithNoTests`. Expanded server config tests to 24 (required fields, booleans, PORT boundaries/invalid values, sentinel secret absence) and added tsconfig.test.json so tests are type-checked. Clean npm ci in /private/tmp/todoapp-ci-ahocu9ZV: lint/typecheck/test/build pass; emitted server env.js and contracts dist load; Prettier and git diff --check pass. See docs/reviews/BATCH-01-fix-cycle-4.md.
- 2026-11-29: Correction to earlier entries: installed @typescript-eslint is 8.74.0, not 7.0.0; TODO-001 matrix summary is 71 rows (66/3/1/1/0), not 71/79. The fix-cycle-3 claim that TS lint was resolved is superseded by fix-cycle-4.
- 2026-11-29: TODO-010 → BLOCKED. `docker info` returns `Cannot connect to the Docker daemon`; no local postgres/initdb/pg_ctl/psql or alternative runtime (podman/colima/nerdctl/lima). Restart/persistence not verified; compose config alone is not proof.
- 2026-11-29: TODO-010 → SELF_CHECKED. Docker daemon became available (server 28.4.0). Pulled postgres:16-alpine (sha256:f2f9872...). Ran the project's docker-compose.yml with unique project `todoapp-batch01-compose-1795946474-61788`: healthcheck healthy; row `1:survives-compose-restart` survived `docker compose restart db`; `down -v` removed the isolated container/network/volume. An independent `docker run` check with a separate volume also retained `1:survives-restart` after restart and container recreation. No existing containers, volumes or working DB were used.
- 2026-11-29: All sequential checks completed: clean npm ci exit 0; npm run lint exit 0 (client/server/contracts); npm run typecheck exit 0 (incl. server/tsconfig.test.json); npm run test exit 0 (server 24 tests, contracts "no tests yet"); npm run build exit 0; node import server/dist/config/env.js PASS; node require contracts/dist PASS; Prettier check PASS; git diff --check PASS. Installed versions: Node 20.20.2, npm 10.8.2, ESLint 8.57.1, @typescript-eslint/* 8.74.0, TypeScript 5.9.3, Vitest 2.1.9.

- 2026-11-29: Fix cycle 4 summary (R5-01–R5-05). All five remarks addressed and verified in clean isolated CI environment. See docs/reviews/BATCH-01-fix-cycle-4.md.

- 2026-11-29: Package status: READY_FOR_REVIEW. All TODO-001–TODO-010 have SELF_CHECKED status. TODO-010 persistence verified in isolated Docker compose project: volume data survives `docker compose down` (without -v) + `up -d db`, and also survives `docker compose restart db`. No existing containers, volumes or working DB were reused. Compose config obsolescence warning only.

- 2026-11-29: No commit, push, force operation, amend or BATCH-02 started. Diff ready for independent review hand-off.


- 2026-11-29: Codex: BATCH-01 и TODO-001–TODO-010 → APPROVED. Независимый чистый npm ci и последующие проверки пройдены; пользователь согласовал MINOR R6-01 словами «я все согласую давай следующий этап». Основание: docs/reviews/BATCH-01-approval.md. Коммит ещё не разрешён отдельно/не создан; BATCH-02 не начат.
