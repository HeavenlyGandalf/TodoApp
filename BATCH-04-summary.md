# BATCH-04 — READY_FOR_REVIEW

Дата: 2026-11-30. Исполнитель: Codex по прямому поручению пользователя. Это отчёт самопроверки, не независимое ревью.

## Baseline и область ревью

- Репозиторий: `/Users/parfenova-e/study/TodoApp` (в исходном cwd WebServer нет запрошенного плана).
- Исходный и текущий HEAD: `342930aa036d0e9ee34d57fc4c96268425d48b7f`.
- Исходное dirty-дерево: `/private/tmp/todoapp-batch04-baseline/tree`; status/diff/cached/HEAD сохранены рядом.
- Delta только BATCH-04: `/private/tmp/todoapp-batch04-delta.diff`; список файлов: `/private/tmp/todoapp-batch04-files.txt`. Git diff к HEAD включает предыдущие незакоммиченные пакеты; прежние файлы вне согласованного scope сохранены побайтово.
- Пользователь ранее разрешил переход к BATCH-04 без отдельного коммита BATCH-03, затем явно разрешил устранение уязвимостей Vitest и продолжение пакета. Commit/push не разрешены и не выполнялись. BATCH-05 не начат.

## Задачи и критерии

Все карточки изучены до реализации, предусловия проверены. После каждой задачи выполнены саморевью, локальные tests, server typecheck/lint и обновление PROGRESS. Статус каждой — SELF_CHECKED.

| Задача | Основные файлы | Изменения и доказательства |
| --- | --- | --- |
| TODO-031 | server/src/author/author.service.ts, author.controller.ts, author.test.ts | Identity только из DI/config, body игнорируется, возвращаемый объект независим; 1 test |
| TODO-032 | server/src/author/author.routes.ts, author.routes.test.ts | Публичный GET /login/ text/plain 200 без токена, trailing slash, query injection и неверный метод; 2 дополнительных HTTP tests |
| TODO-033 | server/src/tasks/task.controller.ts, task.controller.test.ts | Strict Zod create/list, trim, 201/200, только service без SQL; 9 tests |
| TODO-034 | те же controller файлы | UUID get/patch/delete, done=false, 200/204 без тела, ошибки без ложного успеха; 10 дополнительных tests |
| TODO-035 | server/src/tasks/task.routes.ts, task.routes.test.ts | Все обязательные маршруты; this сохраняется arrow handlers; 2 параметризованных HTTP scenarios со слешем/без, включая 204 и неверные методы |
| TODO-036 | server/src/shared/middleware/error.middleware.ts и test | 400/401/404/413/503/500 JSON, безопасные фиксированные сообщения, Zod/parser/DB availability, SQL defect → 500, headersSent → next; 12 tests |
| TODO-037 | server/src/shared/middleware/request.middleware.ts и test | Сгенерированный request id, whitelist route shapes, метод/статус, без headers/body/query/произвольных путей; security headers, no-store; 4 HTTP tests |
| TODO-038 | server/src/app.ts, app.test.ts | Factory без env/pool/listen; logger → security → login → /api auth → JSON 16kb → routes → 404 → error; 8 Supertest tests |
| TODO-039 | server/src/bootstrap.ts, bootstrap.test.ts | Ручной DI в одной точке, один pool, настроенные owner/author/auth/logger; 1 wiring test |
| TODO-040 | server/src/index.ts, index.test.ts, server/package.json start | CLI listen, SIGTERM/SIGINT, idempotent shutdown, прекращение приёма и drain HTTP до закрытия pool, общий deadline 10s и exit 1 при неуспехе; 8 lifecycle tests плюс smoke отдельных собранных процессов |

App/router/bootstrap tests используют fake service или pool только для проверки HTTP wiring. Они не объявляются PostgreSQL integration. Реальные 6 DB regression tests запускаются отдельно в том же полном suite против одноразовой БД. Задачи HTTP/SQL integration следующего пакета не реализовывались.

## Снятие блокера безопасности и зависимости

Изначально сетевой audit выявил 6 уязвимых пакетов в существующем Vitest 2.1.9 toolchain; реализация была остановлена. После ответа пользователя «да»:

- Vitest обновлён до точного 4.1.12 в root и server; @types/node — ^20 (установлен 20.19.43), совместимо с текущим Node 20.20.2.
- Vite транзитивно обновлён 5.4.21 → 8.4.0; уязвимые старые tinypool/esbuild/vite-node удалены из lock.
- client/tsconfig.json переведён на esnext/bundler для разрешения ESM types Vite; strict сохранён, новых клиентских функций нет.
- server/vitest.config.ts включает все исходные TS tests из src/config/tests, чтобы не дублировать emitted dist JS при Vitest 4. Ни один исходный тест не отключён.
- Старый auth duplicate-header test адаптирован к типам Node 20: raw header array с Host; сценарий с двумя Authorization по-прежнему требует 401.
- Для ADR-004 и TODO-038 добавлены Express 5.3.0, @types/express 5.0.6, Supertest 7.3.2, @types/supertest 7.2.1. Новых ORM/DI/security/logging библиотек нет.
- Финальный сетевой audit: exit 0, **0 vulnerabilities**. Force/legacy-peer-deps не использовались.

Расширение scope ограничено необходимыми тестами, конфигурацией совместимости и согласованными зависимостями. Runtime auth, config, repository и TaskService прежних пакетов не изменялись.

## Проверка воспроизводимости

Чистая копия: `/private/tmp/todoapp-batch04-ci-l715t4k_`. Node 20.20.2, npm 10.8.2. `npm ci` PASS. Первая offline-попытка завершилась ENOTCACHED для zod; сетевой повтор PASS, audit 0. Проверки ниже выполнены после чистой установки.

## Lint

`npm run lint` — PASS для всех workspace. Прежнее предупреждение contracts MODULE_TYPELESS_PACKAGE_JSON сохранено. npm ci выводит deprecation warnings прежнего ESLint toolchain; сетевой аудит уязвимостей — 0.

## Typecheck

`npm run typecheck` — PASS для всех workspace, server tests и scripts/database. Первичный сбой client после обновления Vite исправлен настройкой esnext/bundler; повтор в чистой копии PASS. Type safety не ослаблялась.

## Tests

`DATABASE_URL_TEST=<одноразовая локальная БД> npm run test` — PASS: **201 server tests в 20 файлах**, из них 6 реальных PostgreSQL tests. Baseline содержал 144 tests; BATCH-04 добавил 57. Client: no test files, contracts: no tests yet; отсутствие тестов не считается покрытием.

Тестовая БД — новый контейнер PostgreSQL 16-alpine с уникальным именем, tmpfs, случайным loopback-портом и временным паролем; встроенный guard проверяет test target. Контейнер удалён после проверок; существующие БД/volumes/роли не использовались.

## Build и runtime smoke

`npm run build` — PASS всех workspace.

Собранный `server/dist/index.js` проверен в отдельных процессах с тестовым config: публичный /login/ и авторизованный list через реальный pool — PASS. SIGTERM и SIGINT — exit 0; тестовые пароль/токен отсутствуют в stdout/stderr. Невалидный config — exit 1 без раскрытия секрета. Import app/index не запускает listener сам по себе.

Unit lifecycle дополнительно проверяет ожидание активного HTTP-ответа до закрытия пула, прекращение приёма запросов, повторный shutdown, forced HTTP close по deadline, зависание/ошибку pool.end, EADDRINUSE и оба сигнала. Таймаут в production — 10 секунд; при неуспехе signal handler завершает процесс с кодом 1.

## Саморевью и остаточные ограничения

Фактические новые файлы и delta относительно исходного dirty-дерева просмотрены: контракт, строгая валидация, 204, async error propagation, порядок auth/parser, DI, один pool, границы SQL и отсутствие секретов в логах. Prettier изменённых TS/config файлов и git diff --check — PASS. Чужие исходные изменения вне согласованной области сохранены.

Независимое ревью ещё требуется: SELF_CHECKED не означает APPROVED. Production static serving/frontend/deployment и полный HTTP/SQL integration следующих задач не входят в этот пакет. HTTPS и реальные Moodle credentials не проверялись и не угадывались. Временные снимки/evidence не добавлять в Git. Commit, stage и push не выполнялись.
