# Fix Cycle 4 — R5-01 to R5-05

**Date:** 2026-11-29
**Scope:** TODO-001–TODO-010, fixes for `docs/reviews/BATCH-01-review-attempt-5.md`
**Baseline:** `8bca6aff15a2aa29ab8d249eb8b711848f546eec` (HEAD, Initial commit), full uncommitted working tree
**Verdict:** All R5-01–R5-05 remarks addressed. Clean `npm ci`, lint, typecheck, tests, build and emitted-JS load pass. TODO-010 persistence is also verified in an isolated compose project after the Docker daemon became available.

---

## R5-01 — MAJOR — TODO-005 — TypeScript ESLint rules

**Problem:** The TypeScript blocks contained only `no-console: off` and `no-unused-vars: off`. No TypeScript analysis rule was enabled, so a probe with an unused variable produced no diagnostics.

**Change:**
- `package.json` — upgraded `@typescript-eslint/eslint-plugin` and `@typescript-eslint/parser` from `^5.0.0` to `^8.74.0` (peer-compatible with ESLint 8.57.1 and TypeScript 5.9.3).
- `server/eslint.config.js`, `client/eslint.config.js`, `packages/contracts/eslint.config.mjs`, `eslint.config.js` — registered `@typescript-eslint` as an object in `plugins` and enabled:
  - `@typescript-eslint/no-unused-vars: error`
  - `@typescript-eslint/no-explicit-any: error`
  - JavaScript `no-undef`/`no-unused-vars` disabled only in the TypeScript block, where the TS equivalents apply.
- Added `dist/**`, `**/dist/**` and `coverage/**` to `ignores` so generated JavaScript is not linted.
- `package.json` — added `"type": "module"` at the root so `eslint.config.js` loads as ESM without `MODULE_TYPELESS_PACKAGE_JSON`.
- `packages/contracts/package.json` — removed `"type": "module"` because `tsconfig.contracts.json` emits CommonJS; the ESLint config was renamed to `packages/contracts/eslint.config.mjs` to remain ESM.

**Verification:**
```
$ cd server
$ printf 'const unusedValue: number = 1;\nconst bad: any = 2;\n' \
    | npx eslint --stdin --stdin-filename src/__probe__.ts
  1:7   error  'unusedValue' is assigned a value but never used  @typescript-eslint/no-unused-vars
  2:7   error  'bad' is assigned a value but never used          @typescript-eslint/no-unused-vars
  2:12  error  Unexpected any. Specify a different type          @typescript-eslint/no-explicit-any
✖ 3 problems (3 errors, 0 warnings)
```
`npm run lint` exits 0 for client, server and contracts. The probe proves the rules are active, not merely that the parser accepts syntax.

---

## R5-02 — MINOR — TODO-001 — report accuracy

**Problem:** The report still attributed `AppError`/`ErrorCode` to the PDF, used an invalid universal “6 bytes per ideograph” example, and claimed “71 of 79, 20 project decisions”, which did not match the requirements matrix.

**Change:** `docs/TODO-001-report.md`
- `AppError`/`ErrorCode` are explicitly marked as a project decision; the PDF column says only that the error body format is specified.
- Unicode example corrected: `中` (U+4E2D) is 1 character and 3 bytes in UTF-8; `char_length = 1`, `length = 1`, `octet_length = 3`. The false universal “6 bytes” claim is removed.
- Summary replaced with the exact matrix summary: 71 rows; 66 “Согласовано”, 3 “В рамках PDF”, 1 “Не применимо”, 1 “Уточнение”, 0 “Расхождение”.
- The “71 of 79” denominator is removed.

**Verification:** The TODO-001 report no longer asserts a universal “6 bytes per ideograph” rule or a 79-point denominator; the only remaining “6 байт” phrase is the explicit negation, and “79” appears only in this fix report’s description of the old defect. The matrix summary is copied from `docs/REQUIREMENTS_MATRIX.md` without invented denominators.

---

## R5-03 — MINOR — TODO-006 — env-family ignore rules

**Problem:** Only `server/.env.production` and `client/.env` were added. `server/.env.staging`, `client/.env.production` and other variants were still trackable.

**Change:** `.gitignore`
```gitignore
# Environment files in every workspace; keep example templates
**/.env
**/.env.*
!**/.env.example
```
The two previous one-off rules were removed.

**Verification:**
```
IGNORED      .env, .env.local, .env.staging,
             server/.env, server/.env.staging, server/.env.production,
             client/.env, client/.env.production,
             packages/contracts/.env.test
NOT-IGNORED  .env.example, server/.env.example,
             client/.env.example, packages/contracts/.env.example
```
Checked with `git check-ignore -q`.

---

## R5-04 — MINOR — TODO-003 / test runner — empty client workspace

**Problem:** `client/src/index.test.ts` contained only `expect(true).toBe(true)` and existed only to make Vitest exit 0.

**Change:**
- Deleted `client/src/index.test.ts`.
- `client/package.json` — test script is now `vitest run --passWithNoTests`, which explicitly defines the empty-workspace behaviour until frontend tests exist.
- No UI or client behaviour is claimed as tested; the only behavioural tests are the server configuration tests.

**Verification:** `npm run test` exits 0; client reports “No test files found, exiting with code 0”; server runs 24 tests; contracts prints “no tests yet”.

---

## R5-05 — MINOR — TODO-009 — regression coverage for configuration

**Problem:** Nine tests did not pin `PORT="1.5"`, `"3000junk"`, `"1e3"`, boundaries `1`/`65535`, or the absence of secrets in diagnostics.

**Change:** `server/config/env.schema.test.ts` rewritten as 24 behavioural tests:
- valid environment and `PORT`/`DATABASE_SSL` conversion;
- `NODE_ENV` default;
- both `DATABASE_SSL` spellings;
- optional `PUBLIC_URL`;
- each mandatory field (`MOODLE_LOGIN`, `MOODLE_FULL_NAME`, `API_TOKEN`, `DATABASE_URL`) rejected when missing;
- `PORT` boundaries `1` and `65535` accepted;
- invalid `PORT` values `0`, `65536`, `1.5`, `3000junk`, `1e3`, empty, leading space, `-1`, `abc` rejected;
- invalid `DATABASE_SSL` values rejected;
- sentinel `API_TOKEN` and database password are absent from the thrown error message, with assertions on both error type and message.

**Additional hardening:** `server/tsconfig.test.json` and the server `typecheck` script now type-check `src/**/*` plus `config/**/*`, so the test file is no longer outside `tsc`.

**Verification:** `npm run test` — 24 tests pass. `npm run typecheck` — passes, including `tsconfig.test.json`.

---

## Checks (executed sequentially)

A clean copy was created at `/private/tmp/todoapp-ci-ahocu9ZV` (without `node_modules`, `dist`, `.git` or local `.tgz` files).

| Step | Command | Result |
| --- | --- | --- |
| 1 | `npm ci --loglevel=error` | PASS, exit 0; 169 packages added, 173 audited |
| 2 | `npm run lint` | PASS, exit 0, all 3 workspaces |
| 2a | TypeScript lint probe | Expected 3 diagnostics, rules active |
| 3 | `npm run typecheck` | PASS, exit 0; includes `server/tsconfig.test.json` |
| 4 | `npm run test` | PASS, exit 0; client 0 tests, server 24 tests, contracts “no tests yet” |
| 5 | `npm run build` | PASS, exit 0; client Vite, server tsc, contracts tsc |
| 6a | `node -e "import('./server/dist/config/env.js')"` | PASS; exports `loadEnv` |
| 6b | `node -e "require('./packages/contracts/dist/index.js')"` | PASS; CommonJS output loads |
| 6c | Prettier check on manifests, configs, sources, tests, HTML and Vite config | PASS |
| 6d | `git diff --check` | PASS |

Installed versions in the clean copy: Node 20.20.2, npm 10.8.2, ESLint 8.57.1, `@typescript-eslint/*` 8.74.0, TypeScript 5.9.3, Vitest 2.1.9.

`npm ci` reported 6 audit vulnerabilities (3 moderate, 1 high, 2 critical) in the development toolchain. They are not addressed in this fix cycle.

---

## TODO-010 — PostgreSQL persistence

Docker became available during this fix cycle: `docker info` reports server `28.4.0`. The isolated test used the project's actual `docker-compose.yml` with a unique compose project name, so a new network and a new `pg_data` volume were created. No existing container, volume or database was reused.

| Check | Result |
| --- | --- |
| `docker pull postgres:16-alpine` | PASS; digest `sha256:f2f98726820d0342055351c6e9d36e705f5bfffb3dd53ff556325114b08afb6d` |
| `docker compose -p todoapp-batch01-compose-1795946474-61788 up -d db` | PASS; created isolated network, volume `..._pg_data` and container `todoapp-db` |
| Healthcheck | `healthy` |
| Create table and insert row | PASS; `CREATE TABLE`, `INSERT 0 1` |
| Read before restart | `1:survives-compose-restart` |
| `docker compose ... restart db` + read | `1:survives-compose-restart` — data survived the restart |
| `docker compose down` (volume kept) + `up -d db` + read | `1:survives-compose-down-up` — data survived full container/network removal with the volume preserved |
| `docker compose ... down -v` | Cleanup PASS; container, network and volume removed |
| Independent `docker run` check | PASS; a separate volume retained `1:survives-restart` after both `docker restart` and container recreation |

The compose file still emits a benign warning that `version` is obsolete. It does not affect the persistence result. The actual application schema and migrations are later tasks; this check proves PostgreSQL volume persistence, not the future CRUD implementation.

No working database, existing volume or other container was used.

---

## Remaining limitations

- TODO-010 persistence is verified at the PostgreSQL volume level; the application schema, migrations and CRUD integration belong to later tasks.
- The 6 `npm audit` findings in the development toolchain remain open.
- Untracked legacy files `.eslintrc.js`, `typescript-eslint-parser-7.0.0.tgz` and `vitest-4.1.12.tgz` were left untouched. They are not used by the flat-config lint run; removing them would touch pre-existing untracked work.
- No commit, push, force operation, amend or BATCH-02 work was performed.
- Statuses remain SELF_CHECKED; this report does not self-assign APPROVED.

**Status:** SELF_CHECKED — ready for independent review.
