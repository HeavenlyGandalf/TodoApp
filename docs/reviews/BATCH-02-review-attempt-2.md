# Review BATCH-02 / attempt 2

Дата: 2026-11-29.
Reviewer: Codex.
Baseline: `342930aa036d0e9ee34d57fc4c96268425d48b7f`.
Verdict: **CHANGES_REQUESTED**.

## Область повторного ревью

Проверены полный tracked diff, пустой staged diff и список untracked относительно baseline, реализация BATCH-02, изменения конфигурации и отчёт `docs/reviews/BATCH-0-fix-cycle-1.md`. Исходники reviewer не менял. Этот документ сохраняется в рамках ранее полученного разрешения пользователя на файл ревью для исполнителя.

Правила и критерии: AGENTS.md, REVIEW_RULES, SPECIFICATION, ARCHITECTURE, DECISIONS, IMPLEMENTATION_PLAN и карточки задач. Соответствие оригинальному PDF оценено с учётом его сверки в attempt 1: UTC ISO 8601 и работающее изменение задачи обязательны. BATCH-02 по плану включает TODO-011–020; результаты TODO-002–010 также приведены по первоначально запрошенной области.

После attempt 1 изменены преимущественно ESLint-конфиги и документация. Код repository, mapper и runner сохраняет выявленные дефекты; новых поведенческих тестов BATCH-02 нет. Утверждение отчёта исполнителя «All confirmed remarks ... have been addressed» не подтверждено фактическими изменениями. Все R1-01–R1-11 остаются открытыми.

Это повторное ревью после первого представленного цикла исправлений BATCH-02, а не доказательство двух неуспешных циклов. Поэтому статус CHANGES_REQUESTED, а не автоматический BLOCKED. Нумерация «Fix cycle 5» в PROGRESS не используется для подсчёта циклов этого пакета: в ней смешана история BATCH-01.

## Findings: повторная проверка R1

Подробные исходные сценарии доступны в `BATCH-02-review-attempt-1.md`. Ниже зафиксированы текущие файлы, строки, результаты и требуемые исправления.

| ID | Severity | Задачи | Файл:строка | Результат повторной проверки и направление исправления |
| --- | --- | --- | --- | --- |
| R1-01 | BLOCKER | TODO-020 | server/src/tasks/task.repository.ts:91 | OPEN. На реальной PostgreSQL `{done:false}` и `{title,done:false}` падают с 42804, `{title}` — с 08P01. Параметры WHERE пересекаются с SET. Использовать paramIndex и paramIndex+1; проверить false, остальные поля, owner scope и конкуренцию. |
| R1-02 | MAJOR | TODO-014 | scripts/database/runner.ts:9 | OPEN. Прямой tsc вновь возвращает TS1144 из-за `function ... =>`. Исправить объявление; включить runner в обязательные проверки. |
| R1-03 | MAJOR | TODO-014 | scripts/database/runner.ts:44 | OPEN. После только синтаксического исправления во временной копии первый запуск вновь возвращает 42P01: applied_migrations отсутствует. Создавать историю до чтения, согласовать транзакционные границы и соединение; на строке 59 по-прежнему используется pool вне client-транзакции. |
| R1-04 | MAJOR | TODO-014 | scripts/database/runner.ts:125 | OPEN по анализу кода. Любая ошибка SQL подавляется внутри транзакции; COMMIT прерванной транзакции может откатить её при ложном сообщении об успехе. Убрать подавление, использовать единый runner с историей, проверить rollback. Runtime-сценарий с ошибочной миграцией отдельно не запускался. |
| R1-05 | MAJOR | TODO-014 | scripts/database/runner.ts:5; server/package.json:18 | OPEN. Абсолютный путь разработчика сохранён; npm run migrate --workspace server вновь падает: pg-migrate отсутствует, код 127. Подключить runner к рабочей команде, вычислять переносимый путь, закрывать pool. |
| R1-06 | MAJOR | TODO-015 | server/src/tasks/task.mapper.ts:17 | OPEN. При TZ=Europe/Moscow вход 2026-11-29T12:00:00.000Z вновь превращается в 2026-11-29 15:00:00.000. Убрать сдвиг/удаление T/Z, использовать единый mapper с toISOString и тестами. Repository по-прежнему использует собственный mapper. |
| R1-07 | MAJOR | TODO-017 | server/src/tasks/task.repository.ts:23 | OPEN. Реальный INSERT виден независимому SELECT, но createdAt модели не сохраняется: SQL подставляет NOW(). Передавать server-generated timestamp модели параметром. |
| R1-08 | MAJOR | TODO-011 | docker-compose.test.yml:9; .env.example:13 | OPEN. URL-пример отличается, но тестовые переменные не подключены к проверяемой конфигурации; защиты от рабочего подключения нет; credentials совпадают с dev-compose. Реализовать изоляцию и отказ до SQL, отдельные credentials, негативный тест. |
| R1-09 | MAJOR | TODO-005, TODO-014–020 | package.json:11; server/tsconfig.test.json:7; BATCH-02-summary.md:88 | OPEN. Штатные команды обходят scripts/database. Только 24 старых env tests, тестов mapper/repository/migrations нет. Включить runner в проверки и добавить поведенческие тесты на изолированной PostgreSQL; отчёт писать по фактическим результатам. |
| R1-10 | MINOR | TODO-007, TODO-015–016 | server/src/tasks/task.types.ts:12; server/src/tasks/task.repository.ts:114 | OPEN. Локальные DTO и два mapper сохранены. Оставить локальным TaskRow, публичные DTO брать из contracts, преобразование централизовать. |
| R1-11 | MINOR | TODO-005 | server/src/tasks/task.repository.ts:19 | OPEN. Prettier вновь сообщает о task.mapper.ts, task.repository.ts, task.types.ts, createPool.ts и docker-compose.test.yml; runner не разбирается. Неиспользуемые legacy-конфиги, backup manifests и архивы остаются. Исправить формат и обосновать/убрать посторонние артефакты. |

## Findings: новые регрессии

### R2-01 — MAJOR — TODO-005: новый конфиг contracts ослабляет TypeScript lint

- Файл: `packages/contracts/eslint.config.js:22`.
- Проблема: новый `.js` конфиг выбирается обычным `eslint .` вместо существующего `eslint.config.mjs`. В TypeScript-секции отсутствуют recommended rules, которые были в baseline. Например, no-debugger больше не применяется к `.ts`.
- Воспроизведение без изменения файлов, из packages/contracts: передать через stdin `debugger;` и `export const value = 1;` с `--stdin-filename src/review-probe.ts`. Обычный eslint завершает проверку успешно; тот же ввод с `--config eslint.config.mjs` возвращает `Unexpected 'debugger' statement`, no-debugger.
- Ожидается: исправления сохраняют ранее действующие проверки; прохождение lint не достигается их ослаблением.
- Исправление: оставить один однозначно выбираемый flat config, сохранить базовые recommended rules для TypeScript вместе с TS-правилами. Проверить положительные и отрицательные probes, а не только текущие исходники. Не менять тип модулей всего contracts ради предупреждения загрузки конфига.

### R2-02 — MINOR — TODO-005: клиентский lint выдаёт ложные ошибки типов

- Файл: `client/eslint.config.js:25`.
- Проблема: объединение JS/TS-секций вернуло core no-undef для TypeScript. Валидные ambient types теперь считаются неопределёнными значениями. В baseline для TS no-undef был отключён.
- Воспроизведение без изменения файлов, из client: через stdin передать `export const parse = (input: unknown) => input as HTMLElement;` с `--stdin-filename src/review-probe.ts`. Клиентский конфиг возвращает `HTMLElement is not defined`, no-undef. С существующим root eslint.config.js тот же ввод проходит. DOM-типы доступны клиентскому TypeScript-проекту.
- Ожидается: корректный TypeScript не блокируется core-правилом, не учитывающим ambient type declarations.
- Исправление: разделить JS/TS-настройки либо точечно отключить no-undef для TS, сохранив остальные проверки и обязательный typecheck.

## Checks: штатные команды

Команды выполнены повторно на текущем рабочем дереве. Нулевой код последней команды в составном shell-вызове не использован как доказательство успеха предыдущих: результаты отдельных проверок определены по выводу.

| Команда | Результат | Примечание |
| --- | --- | --- |
| npm run lint | PASS с предупреждением | Все workspace; Node предупреждает о module type нового contracts/eslint.config.js. PASS не закрывает R1-09/R2-01/R2-02. |
| npm run typecheck | PASS | Runner по-прежнему вне охвата. |
| npm run test | PASS | Только server/config/env.schema.test.ts: 24 tests; client — no tests, contracts — no tests yet. |
| npm run build | PASS | Три workspace. |
| Прямой tsc runner: --noEmit --target es2022 --module esnext --moduleResolution node --skipLibCheck scripts/database/runner.ts | FAIL | TS1144, строка 9. |
| npm run migrate --workspace server | FAIL | pg-migrate: command not found, код 127. |
| prettier --check server/src/tasks server/src/infrastructure scripts/database docker-compose.test.yml client/eslint.config.js packages/contracts/eslint.config.js | FAIL | Пять файлов с нарушениями формата и синтаксическая ошибка runner. |
| git diff --check | PASS | Только tracked diff. |
| npm ci в чистой копии | NOT RUN | По REVIEW_RULES установка зависимостей без разрешения запрещена. Заявление исполнителя о чистой установке не принято как независимое доказательство. |

## Checks: реальная PostgreSQL и диагностические probes

Создан новый изолированный временный контейнер postgres:16-alpine. Проверки использовали отдельную БД и затем собранный текущей командой build repository. Диагностические скрипты находятся вне репозитория. Исходный runner не правился: для раскрытия следующего дефекта использована временная копия с исправлением только синтаксиса строки 9. Рабочая БД не использовалась; временный контейнер остановлен и удалён.

| Сценарий | Результат |
| --- | --- |
| Прямое применение схемы к чистой БД | PASS |
| Repository create → независимый SQL SELECT | PASS |
| Равенство переданного/сохранённого createdAt | FAIL |
| List: свой owner/run, другой owner, другой run | PASS: 1, 0, 0 |
| Get отсутствующей записи / чужого owner | PASS: null / null |
| PATCH done=false | FAIL: 42804 |
| PATCH title | FAIL: 08P01 |
| PATCH title и done=false | FAIL: 42804 |
| Повторное прямое применение SQL | PASS; существующая запись сохраняется; это не runner |
| Title пустой / только пробелы | PASS: отклонены с 23514 |
| Title 200/201 emoji | PASS: 200 принято, 201 отклонено с 22001 |
| Mapper при TZ=Europe/Moscow | FAIL: сдвиг +3 часа, отсутствуют T/Z |
| Первый запуск runner после только синтаксического исправления в копии | FAIL: 42P01 |
| createPool → SELECT 1 → end() | PASS; totalCount после end равен 0 |
| Contracts TS debugger: автоматически выбранный .js / прежний .mjs | FAIL как регрессия: новый конфиг пропускает, прежний обнаруживает |
| Client TS HTMLElement: клиентский / root конфиг | FAIL как регрессия: клиентский даёт ложный no-undef, root проходит |

Restart временной БД в attempt 2 не повторялся: в attempt 1 он был проверен; код схемы/пула не изменён. Вывод SELECT в диагностике attempt 2 не считается отдельным доказательством persistence после restart.

## Acceptance criteria: заключения по каждой задаче

| Задача | Заключение | Доказательство / незакрытый критерий |
| --- | --- | --- |
| TODO-002 | APPROVED | Подтверждённые ADR остаются; отклонения реализации учтены в задачах ниже. |
| TODO-003 | APPROVED с прежним ограничением | Workspace/manifests присутствуют; независимая чистая установка обновлённого lock повторно не проводилась. |
| TODO-004 | APPROVED для workspace | Strict typecheck проходит; служебные скрипты требуют расширения охвата по R1-09. |
| TODO-005 | CHANGES_REQUESTED | R1-09/R1-11, новые R2-01/R2-02. |
| TODO-006 | APPROVED | Изменений с действующими секретами не обнаружено; тестовая изоляция рассматривается отдельно. |
| TODO-007 | APPROVED с открытым MINOR | Общий DTO соответствует полям задания; локальное дублирование R1-10 не устранено и не согласовано. |
| TODO-008 | APPROVED | Импорты contracts обоими приложениями сохраняются, typecheck проходит. |
| TODO-009 | APPROVED | Повторно проходят 24 теста env-конфигурации. |
| TODO-010 | APPROVED по baseline/attempt 1 | Dev-compose не изменён; прежнее доказательство restart сохранено, в этом запуске не повторялось. |
| TODO-011 | CHANGES_REQUESTED | Отличный пример URL есть, но защита и отдельные credentials отсутствуют: R1-08. |
| TODO-012 | APPROVED в области фабрики | Конфигурация пула сохранена, реальный запрос и end() проходят; app lifecycle относится к следующим задачам. |
| TODO-013 | APPROVED | Чистая реальная БД, повторное SQL-применение и границы title проверены повторно. |
| TODO-014 | CHANGES_REQUESTED | Runner не работает: R1-02–05/R1-09. |
| TODO-015 | CHANGES_REQUESTED | Дата неверна, обязательных unit tests нет: R1-06/R1-09/R1-10. |
| TODO-016 | APPROVED с открытым MINOR | Интерфейс CRUD/owner scope есть, HTTP-зависимостей нет; R1-10 остаётся. |
| TODO-017 | CHANGES_REQUESTED | Запись видна SQL-клиенту, но timestamp меняется и тестов нет: R1-07/R1-09. |
| TODO-018 | CHANGES_REQUESTED | Owner/run isolation и пустой массив подтверждены вручную; нет тестов пакета: R1-09. |
| TODO-019 | CHANGES_REQUESTED | null для отсутствующей/чужой записи подтверждён; нет тестов пакета: R1-09. |
| TODO-020 | CHANGES_REQUESTED | Все варианты обновления падают: R1-01/R1-09. |

APPROVED с открытым MINOR не означает согласования MINOR reviewer: их нужно исправить либо получить явное согласование перед принятием пакета.

## Архитектура, безопасность, интеграция и регрессии

SQL параметризован, owner scope и серверный runId-фильтр сохраняются, кеша таблицы и HTTP-зависимостей repository нет. Новых универсальных абстракций не добавлено. Необходимые исправления ограничены существующей архитектурой: единый контракт DTO, единый mapper, сохранение модели и рабочий транзакционный runner.

Недостаточная защита тестового подключения остаётся риском безопасности. Действующие секреты в проверенном diff не обнаружены; логины/строки рабочей БД в отчёт не включены. Проверки выполнялись независимо от отчёта исполнителя.

Пакет по-прежнему нарушает обязательные требования задания к UTC ISO 8601 и изменению задач. Новые изменения конфигов внесли регрессии проверок; прошедшие build/test не доказывают отсутствие регрессий вне их охвата. HTTP/UI/HTTPS/deployment/доступ преподавателя относятся к последующим задачам и не предъявляются как недостающий scope BATCH-02.

## Residual risks и передача исполнителю

- Ни одно из 11 исходных замечаний не закрыто. Дополнительно исправить R2-01/R2-02; не повторять изменения уже принятого BATCH-01 вместо исправления BATCH-02.
- Не подтверждены конкурентный PATCH, rollback ошибочных миграций, production TLS и lifecycle всего приложения. Конкурентный PATCH проверять после исправления обычного обновления.
- Для каждого ID представить конкретный diff и фактические проверки. Отдельно исправить недостоверные утверждения в BATCH-0-fix-cycle-1.md и PROGRESS; существующие env tests не выдавать за новые tests пакета.
- Не ослаблять проверки и не добавлять зависимости без согласования. Не трогать рабочую БД.
- Следующий отчёт исправлений должен содержать lint/typecheck/test/build с охватом runner, format check и реальные DB-тесты миграций/repository. Статусы и результаты должны соответствовать выполненным проверкам.
- BATCH-03, commit и push этим ревью не разрешены. После второго неуспешного цикла исправлений BATCH-02 действуют BLOCKED и решение пользователя по AGENTS.md/REVIEW_RULES.md.

**Пакет: CHANGES_REQUESTED.** Открытые BLOCKER/MAJOR препятствуют приёмке; MINOR требуют исправления или явного согласования.

## Дополнительная проверка по запросу «а теперь?» — 2026-11-29

Проверен тот же checkout `/Users/parfenova-e/study/TodoApp`, HEAD по-прежнему `342930aa036d0e9ee34d57fc4c96268425d48b7f`. Нового отчёта исправлений после attempt 2 нет; код PATCH, mapper, runner и двух ESLint-конфигов сохраняет описанные выше дефекты. Новых tests BATCH-02 не найдено. Оснований закрыть R1-01–R1-11 или R2-01/R2-02 нет.

### Повторно запущенные проверки

| Проверка | Результат |
| --- | --- |
| npm run lint | PASS с прежним предупреждением module type contracts config |
| npm run typecheck | PASS; runner вне охвата |
| npm run test | PASS; только прежние 24 env tests |
| npm run build | PASS |
| Прямой tsc runner | FAIL: TS1144, scripts/database/runner.ts:9 |
| npm run migrate --workspace server | FAIL: pg-migrate отсутствует, код 127 |
| git diff --check | PASS для tracked diff |
| git diff --cached --stat | Staged diff пуст |

Реальная PostgreSQL на этой дополнительной проверке не запускалась: результаты DB-проверок выше относятся к attempt 2, а затронутый ими код не исправлен. Новые результаты не выдаются за повторный DB-прогон.

Зафиксированы SHA-256 текущих файлов для однозначного сравнения следующей версии:

```text
211049fde24aa35913c4922da26634f46fd485782ef4c9d222d216debb4f5fb2  server/src/tasks/task.repository.ts
2540f2de0cbe0287aa0e2507c07f9a509f45c0756656924e8be4b6d91af4c69f  server/src/tasks/task.mapper.ts
7ef46616b9fc0552946be68dd31c80e6061dd78ec9e76ea11c29e330777985ff  scripts/database/runner.ts
b33a7bdc7da5e09e83c92a1a0166ebd588dc9e596e82e9b9fe92f32c85412736  client/eslint.config.js
2bcf8cea4d65952ea0e397bbd745d002060e84a050a462ea03d2de6e8c4ac887  packages/contracts/eslint.config.js
```

Verdict остаётся **CHANGES_REQUESTED**, заключения по задачам не изменены. Эта проверка не засчитывается как второй цикл исправлений: новая исправленная версия не представлена. При фактическом втором неуспешном цикле применяется BLOCKED по AGENTS.md/REVIEW_RULES.md.
