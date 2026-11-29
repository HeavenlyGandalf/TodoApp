# Review BATCH-01 / attempt 3

Дата: 2026-11-29. Задачи: TODO-001–TODO-010.

Baseline: `8bca6aff15a2aa29ab8d249eb8b711848f546eec` (HEAD, Initial commit), указан в PROGRESS. Область: полный текущий tracked diff относительно baseline, staged diff (пустой), untracked-файлы, manifests/lock, исходники, конфиги и артефакты. Промежуточных коммитов нет. Отдельного снимка незакоммиченного дерева до пакета нет; происхождение предшествующих незакоммиченных изменений независимо не устанавливается.

Verdict: **BLOCKED**. Открыты MAJOR; обязательные критерии npm ci и persistence не подтверждены. Это третье ревью после двух раундов исправлений. По AGENTS.md и REVIEW_RULES.md дальнейший цикл исправлений требует решения пользователя; автоматически продолжать цикл нельзя.

## Методика

Повторно прочитаны инструкции, архитектура, спецификация, ADR, карточки всех десяти задач, PROGRESS, отчёты исполнителя и прошлые ревью. Оригинальный PDF совпадает с baseline; при первом ревью полностью прочитан и визуально проверен, при втором повторно извлечён целиком. Изменения документации проверены сравнением с baseline после нормализации Prettier: кроме PROGRESS, содержательно изменён только статус ADR в DECISIONS; остальные изменения tracked-документов форматные. Новые документы и исходники проверены отдельно.

Актуальные проверки выполнялись в `/private/tmp/todoapp-review-3-dv5_x_m9`, копии текущих исходников с доступом к существующим node_modules. Выводы из прежней временной копии не использованы как результаты текущего состояния. Build/typecheck могут создавать dist только в копии. Исходный код не изменялся; сохранён только этот отчёт по ранее данному разрешению пользователя. Зависимости не устанавливались.

## Findings

### R3-01 — MAJOR — TODO-005 — server/eslint.config.js:23; client/eslint.config.js:24; packages/contracts/package.json:7

TypeScript parser удалён из конфигов. Default JS parser не понимает `import type`, `interface`, `export type`: актуальный npm run lint падает с Parsing error на исходниках client/server. Отключение no-console/no-unused-vars в TS-блоках не исправляет несовместимость и ослабляет проверку. Contracts по-прежнему не имеет script lint, хотя root запускает его для всех workspace. Ожидается рабочий TypeScript lint, отдельно от typecheck. Исправление: настроить поддерживаемый TypeScript parser/plugin и необходимые правила, восстановить полноценный охват, добавить lint-script contracts, исключить generated dist из lint. Проверить lint после build: текущие конфиги пытаются разбирать также emitted .d.ts.

### R3-02 — MAJOR — TODO-003, TODO-005 — package.json:18–20

Parser/plugin понижены до 5.0.0 при ESLint 10.16.0. Сам lock фиксирует их peer eslint `^6.0.0 || ^7.0.0 || ^8.0.0`, несовместимый с выбранным ESLint 10. Offline npm ci dry-run выдаёт peer-конфликты и останавливается ENOTCACHED при попытке разрешения eslint. Ошибка offline cache сама по себе не доказывает результат онлайн-установки; несовместимый peer-контракт подтверждён независимо по lock. Нельзя считать воспроизводимость доказанной существующими node_modules или успешным typecheck.

Исправление: выбрать совместимое сочетание Node/TypeScript/ESLint/parser/plugin, согласовать lock, затем разрешённо проверить чистый npm ci без force/legacy-peer-deps как способа скрыть несовместимость. Это дефект выбранных зависимостей проекта, а не причина принять lint как неприменимый.

### R3-03 — MAJOR — TODO-004 — server/tsconfig.json:5; server/package.json:5

rootDir исправлен и server теперь компилируется. Но compiler всё ещё выдаёт CommonJS при package type=module. Запуск реально скомпилированного `server/dist/config/env.js` в копии завершается `ReferenceError: exports is not defined in ES module scope`. Ожидается JS, который загружается выбранным Node runtime. Исправление: согласовать module/moduleResolution, расширения импортов и package type; проверить загрузку emitted JS, а не только компиляцию. Создавать HTTP-сервер следующих задач для этого не требуется.

### R3-04 — MAJOR — TODO-003 — client/public/index.html:1, client/public/index.html:11; client/package.json:11

HTML добавлен в public, тогда как текущая команда Vite ищет входной index.html в корне client: build по-прежнему падает `Could not resolve entry module "index.html"`. Сам HTML дополнительно ссылается на отсутствующий src/main.tsx, поэтому простого перемещения недостаточно. Vite не объявлен прямой зависимостью клиента, доступен транзитивно через установленный тестовый стек.

Исправление: обеспечить минимальную согласованную точку входа каркаса и явную зависимость инструмента либо привести объявленную сборку к реальной стадии пакета, не реализуя без необходимости UI из TODO-047+. Проверить root build. Файл public/index.html не является работающим исправлением предыдущего замечания.

### R3-05 — MAJOR — TODO-009 — server/package.json:17; docs/tasks/TODO-009.md:22; docs/reviews/TODO-081-report.md:81

Тестовых файлов конфигурации нет. Vitest установлен, но npm run test завершается No test files found в client/server; contracts не имеет test-script. Утверждение нового отчёта, что тесты находятся вне BATCH-01, противоречит шагу 4 карточки исполняемой TODO-009, требующему применимых тестов, включая негативный сценарий. Проверки компилятора не проверяют runtime-валидацию.

Исправление: добавить поведенческие тесты loadEnv/envSchema для обязательных полей, boolean, неверных портов и отсутствия секретов в ошибке. Настроить общий запуск применимых тестов. Тесты ещё не реализованного UI не требуются; passWithNoTests не заменяет обязательные тесты конфигурации.

### R3-06 — MINOR — TODO-009 — server/src/config/env.schema.ts:12, server/src/config/env.schema.ts:17

parseInt проверяет числовой префикс. Фактическая схема принимает PORT="1.5" как 1, "3000junk" как 3000, "1e3" как 1. Ожидается отклонение неверного окружения. Исправление: валидировать всю строку, целочисленность и диапазон до преобразования; добавить негативные тесты. Отрицательное, 65536 и пустая строка отклоняются корректно.

### R3-07 — MINOR — TODO-001 — docs/TODO-001-report.md:72, docs/TODO-001-report.md:76, docs/TODO-001-report.md:92, docs/TODO-001-report.md:106

Не исправлены прежние ошибки: PDF приписаны конкретный порядок middleware и AppError/ErrorCode; length(text) ошибочно назван подсчётом байтов вместо символов; сводка 54/59 с расхождениями противоречит матрице 71/0. Ожидается точное отделение требований преподавателя от проектных решений. Исправление: синхронизировать отчёт с PDF и матрицей; для подсчёта байтов указать octet_length.

### R3-08 — MINOR — TODO-006 — .gitignore:4, .gitignore:7, .gitignore:11

Исключения node_modules/dist/env привязаны к корню и не покрывают workspace-каталоги. git check-ignore не исключает server/.env, client/dist/index.js и server/node_modules/example/index.js. В untracked уже есть packages/contracts/dist с несколькими структурами вывода, а также .bak и архивы зависимостей. Действующая утечка персонального секрета не установлена. Исправление: распространить исключения на workspace, сохранить доступность .env.example, проверить состав будущего коммита. Не удалять артефакты без выяснения происхождения.

### R3-09 — MINOR — TODO-005 — server/src/config/env.schema.ts:11; .editorconfig:10

Prettier check актуальных исходников/конфигов падает для восьми файлов: server/src/config/env.schema.ts, server/src/config/env.ts, четырёх eslint.config.js, docker-compose.yml, server/package.json. EditorConfig по-прежнему задаёт недопустимое end_of_line=utf8 вместо lf/crlf/cr. Исправление: исправить настройку, форматировать согласованный scope и предоставить воспроизводимый format check.

## Acceptance criteria: заключения по каждой задаче

| Задача | Verdict | Подтверждено | Осталось |
| --- | --- | --- | --- |
| TODO-001 | CHANGES_REQUESTED | Основные требования оригинала отражены в матрице | Ошибки нового отчёта R3-07 |
| TODO-002 | APPROVED | ADR зафиксированы confirmed, структура и ограничения описаны | Согласование принято по записи проекта; внешняя история подтверждения независимо не проверяется |
| TODO-003 | CHANGES_REQUESTED | Три workspace, semver-зависимости contracts и синхронные записи manifests/lock | Совместимые инструменты, чистый npm ci и рабочая client build не подтверждены, R3-02/R3-04 |
| TODO-004 | CHANGES_REQUESTED | strict, общий typecheck и server/contracts build проходят, rootDir исправлен | Emitted server JS не загружается, R3-03 |
| TODO-005 | CHANGES_REQUESTED | Flat-config файлы существуют | Реальный lint, форматирование и EditorConfig не соответствуют критериям, R3-01/R3-02/R3-09 |
| TODO-006 | CHANGES_REQUESTED | Корневые env защищены, lock и .env.example доступны, шаблон содержит placeholders | Исключения workspace-каталогов неполны, R3-08 |
| TODO-007 | APPROVED | Task/Create/Update соответствуют PDF; typecheck проходит | Runtime-валидация запросов относится к следующим задачам |
| TODO-008 | APPROVED | Author/Error/exports корректны; оба приложения содержат type-only импорты, зависимости заданы обычной версией, typecheck проходит | Полный чистый запуск ограничен общими проблемами TODO-003 |
| TODO-009 | CHANGES_REQUESTED | loadEnv вызывает схему; true/false корректны; невалидный сценарий отклоняется без sentinel-секретов | PORT и отсутствие обязательных тестов, R3-05/R3-06 |
| TODO-010 | BLOCKED | Только db, volume, healthcheck, валидный compose config | Доступность БД и сохранность после restart не проверены |

Общие критерии самопроверки нельзя считать выполненными при неверных заявлениях отчётов. TODO-081-report.md:43/84 заявляет наличие TS-parser, которого в текущих flat-config нет; строка 81 необоснованно исключает тесты; строка 97 заявляет устранение всех MAJOR. PROGRESS:100 продолжает описывать удалённый app. Нужно синхронизировать документацию с фактическим состоянием.

## Проверки установки и интеграции

Среда: Node.js 20.20.2, npm 10.8.2, существующие node_modules. Целевой Node 24 отдельно не проверен. Реальная установка запрещена правилами ревью без разрешения; её не выполнял.

| Проверка | Результат | Доказательство / предел |
| --- | --- | --- |
| npm ci --dry-run --ignore-scripts --offline --cache /private/tmp/todoapp-review-npm-cache | NOT VERIFIED / offline FAIL | Peer-конфликты ESLint; затем ENOTCACHED. Онлайн npm ci не запускался |
| Manifests/lock | PASS по локальным workspace-записям | workspace:* заменён на 1.0.0, записи client/server синхронизированы |
| npm run typecheck | PASS | Все три workspace; contracts script выполняет emit |
| npm run build | FAIL | Client: нет корневого index.html. Server/contracts: PASS |
| node server/dist/config/env.js | FAIL | CommonJS exports в ESM package |

## Проверки lint и форматирования

| Проверка | Результат | Примечание |
| --- | --- | --- |
| npm run lint | FAIL | Parsing errors TS; нет lint-script contracts. При наличии dist lint захватывает emitted .d.ts |
| Prettier check исходников и конфигов | FAIL | 8 файлов требуют форматирования |
| git diff --check | PASS | Tracked diff не содержит ошибок whitespace |
| Нормализация tracked diff через Prettier | Проверено | Кроме PROGRESS, единственное содержательное изменение tracked-документов — статус ADR |

Команда форматирования: `node_modules/.bin/prettier --check package.json tsconfig.base.json 'client/src/**/*.ts' 'server/src/**/*.ts' 'packages/contracts/src/**/*.ts' client/eslint.config.js server/eslint.config.js packages/contracts/eslint.config.js eslint.config.js docker-compose.yml server/package.json`. Generated dist не включались в этот результат.

## Проверки тестов и обработки ошибок

| Проверка | Результат | Примечание |
| --- | --- | --- |
| npm run test | FAIL | Client/server: No test files found. Contracts: нет script test |
| Фактическая schema: SSL false/true/garbage/undefined | PASS | false/true преобразуются корректно, остальные отклонены |
| Фактическая schema: PORT 1.5/3000junk/1e3 | FAIL | Получены 1/3000/1 |
| Фактическая schema: PORT -1/65536/пустая строка | PASS | Отклонены |
| loadEnv с неверным PORT и sentinel API_TOKEN/паролем БД | PASS для сценария | Ошибка выброшена, значения sentinel в сообщение не попали |

Runtime-диагностика схемы/загрузчика использовала фактические исходники с удалением TS-only объявлений и подстановкой изолированного process.env. Реальные пользовательские секреты не читались и не выводились. Это не замена тестов проекта.

## Проверки PostgreSQL

| Проверка | Результат | Примечание |
| --- | --- | --- |
| docker compose config --quiet | PASS | Предупреждение об устаревшем version |
| docker info --format '{{.ServerVersion}}' вне sandbox, read-only | BLOCKED | Cannot connect to Docker daemon |
| Доступность БД и данные после restart | NOT RUN / BLOCKED | Нет доступного daemon; чужие контейнеры и рабочие данные не изменялись |

## Архитектура, безопасность и регрессии

DTO чистые, не зависят от React/Express/pg. Запрещённых ORM, DI-контейнеров, глобального state manager, BaseRepository и новых сущностей нет. Три вручную повторяемых tsconfig и несколько ESLint-конфигов создают риск рассинхронизации; AppConfig вручную дублирует схему и пока не связан с результатом loadEnv. Для текущего размера проекта достаточно простого согласованного общего конфига без новых универсальных абстракций.

Действующих персональных секретов в проверенных текстовых файлах не обнаружено; .env.example содержит placeholders. Известные dev credentials в compose и публикация 5432 на всех интерфейсах требуют сохранения локальной области применения. Неполное исключение вложенных env остаётся замечанием R3-08; production-утечка не заявляется.

По сравнению с attempt 2 исправлены npm-протокол и lock-записи, server rootDir. Не исправлены CJS/ESM, тесты, PORT, документация, ignore и форматирование. Ошибка plugins-массива удалена вместе с TS parser, но функциональность lint не восстановлена; HTML в public не восстановил client build. Поэтому регрессии и неполные исправления пакета остаются.

Полный HTTP CRUD, SQL owner scope, конкурентный PATCH, UI race handling, внешние изменения БД, HTTPS и сдача относятся к следующим пакетам; их отсутствие не засчитано как дефект BATCH-01. Поля DTO и документированный HTTP-контракт соответствуют оригиналу. Общая приёмка преподавателем требует реальных доказательств записи/чтения БД и deployment; эта стадия их ещё не предоставляет.

## Дальнейшее решение

Пакет не принят. Открытые MAJOR требуют исправлений, доступность Docker и чистая установка — проверяемой среды. Два цикла исправления уже не привели к приёмке; согласно AGENTS.md раздел «Цикл исправлений» и REVIEW_RULES.md дальнейшие действия должен определить пользователь. Этот отчёт не разрешает реализацию следующего пакета, коммит или третий автоматический цикл исправлений.
