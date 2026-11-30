# BATCH-03 — отчёт исполнителя для Codex

Дата: 2026-11-30. Статус пакета: **READY_FOR_REVIEW**.
Все TODO-021–030: **SELF_CHECKED**. Это самопроверка исполнителя, не независимое APPROVED.

## Baseline и разрешение

Репозиторий: `/Users/parfenova-e/study/TodoApp`.
Git HEAD до начала и после реализации: `342930aa036d0e9ee34d57fc4c96268425d48b7f`.
Исходный cwd WebServer не содержал запрошенных инструкций; целевой проект найден в соседнем разрешённом workspace TodoApp.
Пользователь подтвердил канонические TODO-021–030 и явно разрешил исключение из условия приёмки/коммита BATCH-02. Статус BATCH-02 этим разрешением не изменялся.

Рабочее дерево изначально dirty: исходники/tests/scripts BATCH-02 untracked, конфиги/manifests/lock/progress изменены. Поэтому общий diff HEAD содержит предыдущую работу, а не только BATCH-03. До изменений сохранены tracked binary diff, git status и снимок server/src в `/private/tmp/todoapp-batch03-baseline`. Сравнивать repository следует также с этим снимком. Предыдущие изменения не откатывались; в существующих файлах изменены только repository, дополнительный DB test и журнал прогресса. Карточки TODO-021–030 обновлены.

## Результат по задачам

| ID | Изменения | Самопроверка и критерий |
| --- | --- | --- |
| TODO-021 | task.repository.ts: DELETE owner/id, rowCount === 1; database.test.ts | Реальная SQL-проверка отсутствия строки, чужого owner, повторного/несуществующего удаления, сохранения соседней записи |
| TODO-022 | shared/errors/databaseError.ts, tests; private query repository | Сеть/availability SQLSTATE и известные pg errors без code очищаются; defects/constraints/protocol errors сохраняют identity; 19 + 5 unit tests и реальный ECONNREFUSED |
| TODO-023 | AppError.ts, ErrorCode.ts, tests | Шесть semantic codes без HTTP/Express; фиксированные безопасные сообщения |
| TODO-024 | task.schemas.ts, tests | Trim; Unicode code points 0/1/200/201, emoji; runId 0/1/64/65 и ASCII |
| TODO-025 | Те же схемы и tests | Strict create/update/params/query, UUID, scalar runId; запрет пустого PATCH, лишних полей, coercion; 36 schema tests суммарно |
| TODO-026 | task.service.ts, tests | UUID, UTC ISO, owner из DI, done=false, отсутствие подмены серверных полей; fake repository |
| TODO-027 | Service list/get | Owner scope, [] и NOT_FOUND при null; ошибки не подменяются |
| TODO-028 | Service update/delete | Атомарная передача PATCH, false, NOT_FOUND; без предварительного SELECT; 8 service tests суммарно |
| TODO-029 | auth/tokenValidator.ts, tests | Строгий Bearer; SHA-256 + timingSafeEqual для фиксированной длины; 24 tests |
| TODO-030 | auth/auth.middleware.ts, tests | JSON 401 до чтения тела, next при valid token; duplicate Authorization отклоняется; 8 HTTP tests |

Новые исходники/tests: `server/src/auth/*`, `server/src/shared/errors/*`, `server/src/tasks/task.schemas{,.test}.ts`, `task.service{,.test}.ts`, `task.repository.errors.test.ts`.
Изменены существующие `server/src/tasks/task.repository.ts`, `server/tests/database.test.ts`, `docs/PROGRESS.md`, `docs/tasks/TODO-021.md`–`TODO-030.md`; добавлен этот отчёт.
Расширение TODO-022 на repository необходимо для применения общей классификации ко всем запросам и объявлено до реализации. Новых зависимостей, конфигов и миграций нет.

## Проверки

| Команда / сценарий | Итог |
| --- | --- |
| npm run lint | PASS; прежнее предупреждение module type contracts config |
| npm run typecheck | PASS, включая tests и database runner |
| npm run build | PASS для трёх workspace |
| DATABASE_URL_TEST=<одноразовая локальная БД> npm run test | PASS: 138 server tests, 11 файлов; 6 реальных DB tests; client no tests, contracts no tests yet |
| prettier --check всех изменённых исходников/tests | PASS |
| git diff --check | PASS |
| Загрузка собранных service/schema/auth/repository | PASS |
| Собранный repository после остановки одноразовой БД | PASS: реальный отказ подключения преобразован в безопасный DatabaseUnavailableError |

Добавлено 107 tests к 31 исходному. После каждой задачи выполнены адресные tests и server typecheck, результаты записаны в PROGRESS. Полный набор выполнен на чистой схеме одноразового PostgreSQL 16 контейнера. Контейнер и его volume удалены; рабочая БД не использовалась. Для доступа к Docker/localhost использовано разрешённое повышение sandbox permissions. Первый DB test внутри sandbox получил EPERM; повтор с доступом к localhost прошёл.

Самопроверка выявила и исправила несовместимость Buffer typings (Uint8Array.from), no-redeclare TS type/value (AppErrorCode), обработку code-less pg availability errors и дублирующего Authorization. Правила lint и tests не ослаблялись. Проверены фактические новые файлы и отличие repository от снимка, SQL-параметры/owner scope, слои, сохранение false и исключение секретов из auth/availability ответов.

## Ограничения и передача reviewer

- Production Express app/router ещё нет; middleware принимает стандартные Node HTTP request/response, которые расширяет Express. Он предназначен для `app.use('/api', auth)` до JSON parser. Тесты используют реальный Node HTTP harness; это не Express/Supertest integration. Production mounting относится к TODO-035/038, не реализован вне scope.
- AppError NOT_FOUND и DatabaseUnavailableError пока не преобразуются production error middleware в 404/503: это TODO-036. SQL/неизвестные ошибки должны стать безопасным 500, без отправки их внутренних сообщений.
- BATCH-02 остаётся без независимого APPROVED; его предыдущие findings этим отчётом не объявляются закрытыми. Пройденные регрессионные tests не заменяют независимое ревью.
- Чистая переустановка зависимостей не выполнялась: manifests/lock не менялись. Работа проверена на имеющихся версиях проекта.
- Commit, stage, push и BATCH-04 не выполнялись. Следующий шаг — независимое пакетное ревью реальных изменений с учётом dirty baseline.


## Дополнение после ревью — 2026-11-30

По поручению пользователя исправлены ENOTFOUND/EAI_AGAIN в классификаторе ошибок БД и запрет NUL в общей схеме title для POST/PATCH. Добавлены 6 регрессионных тестов. Lint/typecheck/build/diff check PASS; полный test на одноразовой PostgreSQL PASS: 144/144 server tests, включая 6 DB tests. Исправления SELF_CHECKED; отдельное независимое ревью после них не проводилось. Пользователь явно разрешил переход к BATCH-04 / TODO-031–040 без ожидания отдельного повторного ревью и коммита BATCH-03. Разрешение и ограничения записаны в docs/PROGRESS.md. Commit/push и реализация BATCH-04 не выполнялись.
