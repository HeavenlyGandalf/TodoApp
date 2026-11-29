# Review BATCH-01 / attempt 2

Дата: 2026-11-29. Задачи: TODO-001–TODO-010.

Baseline: `8bca6aff15a2aa29ab8d249eb8b711848f546eec` (HEAD, Initial commit), теперь указан в PROGRESS. Проверен весь доступный diff от baseline, а не только исправления: tracked, staged (пустой), untracked, локальные конфигурации и lock. Промежуточных коммитов нет. Отдельного снимка незакоммиченного дерева до начала пакета нет.

Verdict: **BLOCKED** — обязательный критерий TODO-010 не проверяется из-за недоступного Docker daemon. Кроме этого, открыты MAJOR-дефекты, требующие CHANGES_REQUESTED независимо от Docker.

Прочитаны AGENTS.md, REVIEW_RULES.md, ARCHITECTURE.md, SPECIFICATION.md, DECISIONS.md, IMPLEMENTATION_PLAN.md, карточки TODO-001–010, матрица требований, прошлое ревью и новый REVIEW_REPORT.md. PDF повторно прочитан полностью через извлечение текста; файл совпадает с baseline, обе страницы были визуально проверены в первом ревью. Исходники не менялись; отчёт сохраняется на основании ранее данного пользователем разрешения.

## Findings

### R2-01 — MAJOR — TODO-003, TODO-008 — client/package.json:7; server/package.json:10; package-lock.json (entries client/server)

Новые зависимости @todo/contracts используют `workspace:*`, который npm 10.8.2 отклоняет с EUNSUPPORTEDPROTOCOL. Это воспроизведено командой `npm ci --dry-run --ignore-scripts --offline`. Lock не отражает зависимости client/server: их записи содержат только version, хотя manifests теперь содержат dependencies, а server — ещё devDependencies. Чистая воспроизводимая установка не обеспечена; существующие node_modules и успешный typecheck этого не доказывают.

Ожидается npm workspaces с синхронными manifests/lock. Исправление: использовать поддерживаемый npm semver для локального workspace (например, версию 1.0.0), заново согласовать lock разрешённой установкой и проверить реальный npm ci в чистом окружении. Не обходить проблему сменой менеджера пакетов без согласования. Факт исключения lock из Git исправлен, но критерий TODO-003 остаётся невыполненным.

### R2-02 — MAJOR — TODO-005 — eslint.config.js:14; client/eslint.config.js:14; server/eslint.config.js:14; packages/contracts/eslint.config.js:14

`plugins: ['@typescript-eslint']` — формат eslintrc, недопустимый в flat config. Импортированный typescriptPlugin не зарегистрирован. Независимая проверка структуры через ESLint с заглушкой parser/plugin (без загрузки несовместимого TS-плагина) воспроизводит: `Key "plugins": This appears to be in eslintrc format (array of strings) rather than flat config format (object)`.

Ожидается объект plugins. Исправление: зарегистрировать импортированный plugin объектом; затем проверить реальный lint TypeScript во всех workspace. Ошибка конфигурации останется и после устранения несовместимости версий.

### R2-03 — MAJOR — TODO-003, TODO-005 — package.json:19–23; packages/contracts/package.json:7

Сочетание @typescript-eslint 8.74.0 и TypeScript 7.0.2 неработоспособно: npm run lint падает при импорте плагина с `typescript-eslint does not support TS 7.0`. Это проблема выбранных зависимостей проекта, а не основание считать проверку успешной. Кроме того, у contracts по-прежнему нет script lint, хотя root запускает его для каждого workspace.

Исправление: согласовать совместимые версии TypeScript/parser/plugin, обновить lock и обеспечить lint-script contracts. Подтвердить командой npm run lint без пропуска .ts. Установка новых зависимостей в рамках ревью не выполнялась.

### R2-04 — MAJOR — TODO-004 — server/tsconfig.json:4, server/tsconfig.json:9; server/package.json:5

npm run build для server падает с TS5011: требуется явный rootDir. Дополнительно `module: commonjs` конфликтует с `type: module`: после диагностической компиляции копии с rootDir=src запуск скомпилированного config/env.js под package.json сервера завершается `ReferenceError: exports is not defined in ES module scope`. Это независимый дефект, который останется после простого добавления rootDir.

Исправление: согласовать module/moduleResolution, расширения импортов, package type и расположение вывода для выбранного runtime; явно настроить rootDir. Проверить build и загрузку полученного JS в Node, а не только tsc --noEmit. Не обязательно создавать полноценный сервер следующих задач для проверки этого критерия.

### R2-05 — MAJOR — TODO-009 — server/package.json:17; REVIEW_REPORT.md:83–87

Тестов загрузчика и схемы по-прежнему нет. `npm run test` запускает Vitest, но client и server завершаются `No test files found`, contracts не имеет script test. Добавление devDependency в отчёте представлено как исправление F08, хотя обязательный негативный сценарий не появился.

Исправление: добавить поведенческие тесты фактически реализованной конфигурации: true/false, неизвестные boolean-строки, обязательные поля, PORT, диагностика без секретов. Настроить общий запуск для применимых тестов; не подменять отсутствие обязательных server-тестов флагом passWithNoTests. Frontend-тесты ещё не реализованного UI в этом пакете не требуются.

### R2-06 — MINOR — TODO-009 — server/src/config/env.schema.ts:12, server/src/config/env.schema.ts:17

parseInt принимает валидный префикс вместо проверки всей строки. Фактическая схема принимает PORT="1.5" как 1, "3000junk" как 3000 и "1e3" как 1. Исправление F09 неполное. Ожидается отклонение некорректного окружения. Исправление: проверить всю строку и целочисленность/диапазон до преобразования, добавить граничные тесты.

### R2-07 — MINOR — TODO-001 — docs/TODO-001-report.md:72, docs/TODO-001-report.md:76, docs/TODO-001-report.md:92, docs/TODO-001-report.md:106

Сохранилась неверная информация о length(text) как подсчёте байтов; байты считает octet_length. Отчёт приписывает PDF конкретный порядок middleware и AppError/ErrorCode, которых в оригинале нет. Сводка 54/59 и расхождения противоречат матрице 71/0. Исправление: синхронизировать отчёт с оригиналом и матрицей, отделить проектные решения от требований преподавателя. Исходный PDF не требует отказа от React или поддержки всех перечисленных СУБД.

### R2-08 — MINOR — TODO-006 — .gitignore:4, .gitignore:7, .gitignore:11

Исключения привязаны к корню. `git check-ignore` не исключает server/.env и client/dist/index.js; в untracked уже присутствуют packages/contracts/dist с двумя вариантами вывода. Вложенные node_modules также не покрыты этим правилом. Действующей утечки секрета не обнаружено, но защита env и build-артефактов неполна для monorepo.

Исправление: распространить правила на workspace-каталоги, сохранив исключение .env.example. Не удалять чужие артефакты без проверки происхождения.

### R2-09 — MINOR — TODO-005 — package.json:1; server/src/config/env.schema.ts:11; .editorconfig:10

Prettier check теперь падает для 10 файлов: package.json, четырёх eslint.config.js, server/package.json, server/src/config/env.schema.ts, server/src/config/env.ts, packages/contracts/tsconfig.contracts.json, docker-compose.yml. Дополнительно end_of_line=utf8 в EditorConfig недопустим: ожидается lf/crlf/cr. Исправление: форматировать только согласованный scope, исправить EditorConfig и предоставить воспроизводимую format-check команду.

### R2-10 — MAJOR — TODO-003 — client/package.json:11

Client build запускает Vite, но index.html отсутствует: `Could not resolve entry module "index.html"`. Vite при этом доступен только через существующее дерево зависимостей (транзитивно с Vitest), не объявлен как инструмент клиента. Общая команда build остаётся нерабочей даже после исправления server.

Исправление: привести scripts в соответствие стадии пакета — либо рабочая минимальная точка входа в рамках согласованного scope, либо честно определённая применимая сборка каркаса до TODO-047. Если build использует Vite, объявить его зависимость явно; не полагаться на hoisting транзитивной зависимости тестового инструмента.

## Исправления предыдущего ревью

| Замечание attempt 1 | Результат повторной проверки |
| --- | --- |
| F01: ignored lock и .env.example | Исправлено исключение; оба файла теперь untracked и доступны для будущего коммита. Установка всё ещё не работает по R2-01 |
| F02: неверные tsc scripts | Scripts исправлены, contracts config создан; typecheck проходит. Build не проходит, обнаружен runtime-конфликт: R2-04/R2-10 |
| F03: TS lint | Parser добавлен, но проверка не работает: R2-02/R2-03 |
| F04: импорты DTO | Type-only импорты в оба приложения добавлены, проверка типов проходит; зависимость оформлена неверным для npm протоколом: R2-01 |
| F05: нет загрузчика | Исправлено: loadEnv вызывает схему, возвращает типизированный результат и отклоняет невалидное окружение |
| F06: false превращается в true | Исправлено: false→false, true→true, garbage/undefined отклоняются |
| F07: app требует Dockerfile | Исправлено: сервис app удалён, compose содержит только db |
| F08: нет тестов | Не исправлено: установлен runner, тестов нет (R2-05) |
| F09: PORT | Частично: отрицательное/65536/пустая строка отклоняются; дробь и мусорный суффикс принимаются (R2-06) |
| F10: отчёт TODO-001 | Не исправлено (R2-07) |
| Baseline отсутствовал | Hash внесён в PROGRESS; совпадает с текущим HEAD |
| ADR оставались Proposed | Теперь confirmed; документационное противоречие устранено. Независимого журнала согласования нет; подтверждение пользователя не запрашивалось повторно |
| Доступность БД и restart | Всё ещё BLOCKED: Docker daemon недоступен даже при read-only проверке вне sandbox |

## Acceptance criteria и verdict по задачам

| Задача | Verdict | Доказательства и ограничения |
| --- | --- | --- |
| TODO-001 | CHANGES_REQUESTED | Основные требования PDF в матрице отражены; отчёт содержит ошибки и противоречия, R2-07 |
| TODO-002 | APPROVED | ADR зафиксированы confirmed, документация описывает структуру и ограничения; новых противоречий PDF не выявлено. Основание согласования — запись проекта |
| TODO-003 | CHANGES_REQUESTED | Три workspace присутствуют, lock доступен; npm ci dry-run падает, manifests/lock рассогласованы, client build не работает, R2-01/R2-03/R2-10 |
| TODO-004 | CHANGES_REQUESTED | strict включён, общий typecheck проходит без any/ts-ignore; build и загрузка server JS некорректны, R2-04 |
| TODO-005 | CHANGES_REQUESTED | TypeScript parser появился; lint и format check не проходят, R2-02/R2-03/R2-09 |
| TODO-006 | CHANGES_REQUESTED | Корневые env исключены, .env.example доступен и содержит placeholders; вложенные env/dist не покрыты, R2-08 |
| TODO-007 | APPROVED | Task/Create/Update соответствуют PDF; exports и проверка типов корректны. Runtime-валидация запросов относится к следующим задачам |
| TODO-008 | CHANGES_REQUESTED | Author/Error/exports корректны, оба приложения импортируют пакет, typecheck проходит; установка их объявленных зависимостей невозможна, R2-01 |
| TODO-009 | CHANGES_REQUESTED | Загрузчик и явный boolean реализованы, проверенный негативный сценарий не раскрывает sentinel-секреты; PORT проверяется неполно, обязательных тестов нет, R2-05/R2-06 |
| TODO-010 | BLOCKED | Compose config валиден, db/volume/healthcheck присутствуют, лишний app удалён; доступность БД и persistence после restart не доказаны |

Общие критерии «проверки пройдены либо блокер явно зафиксирован» и корректность самопроверки не подтверждены для задач с открытыми замечаниями: REVIEW_REPORT.md:119 заявляет устранение всех MAJOR, но tests/lint/build не проходят. PROGRESS:100 всё ещё описывает удалённый app. Это необходимо синхронизировать с реальными результатами.

## Проверки: установка и workspace

| Команда | Результат | Примечание |
| --- | --- | --- |
| npm ci --dry-run --ignore-scripts --offline --cache /private/tmp/todoapp-review-npm-cache | FAIL | EUNSUPPORTEDPROTOCOL workspace:*; предупреждения peer TS 7 против требуемого <6.1 |
| Проверка manifests/lock | FAIL | Lock entries client/server не отражают новые dependencies/devDependencies |
| Проверка workspace и импортов | PASS статически и typecheck | Три workspace, оба приложения содержат type-only импорты DTO |

Реальный npm ci не выполнялся: REVIEW_RULES запрещает установку без разрешения. Dry-run ничего не устанавливает и не считается успешным чистым запуском.

## Проверки: lint и форматирование

| Команда | Результат | Примечание |
| --- | --- | --- |
| npm run lint | FAIL | Несовместимый typescript-eslint/TS; нет lint-script contracts |
| Независимая валидация flat-config ESLint с заглушками импортов | FAIL | plugins задан массивом вместо объекта |
| node_modules/.bin/prettier --check package.json tsconfig.base.json client server packages eslint.config.js docker-compose.yml | FAIL | 10 файлов требуют форматирования |
| git diff --check | PASS | Ошибок whitespace в tracked diff нет |

## Проверки: TypeScript и сборка

| Команда | Результат | Примечание |
| --- | --- | --- |
| npm run typecheck | PASS | Все три workspace; script contracts при этом выполняет emit, не noEmit |
| npm run build | FAIL | Client: нет index.html. Server: TS5011/rootDir. Contracts: PASS |
| Компиляция копии server с --rootDir src; node runtime-check/config/env.js | FAIL runtime | exports is not defined in ES module scope: CJS/ESM конфликт |

## Проверки: тесты и конфигурация

| Команда / сценарий | Результат | Примечание |
| --- | --- | --- |
| npm run test | FAIL | Client/server: No test files found; contracts: нет script test |
| Фактическая schema: DATABASE_SSL false/true/garbage/undefined | PASS | false/true преобразуются корректно; остальные отклоняются |
| Фактическая schema: PORT -1/65536/пустой | PASS | Отклонены |
| Фактическая schema: PORT 1.5/3000junk/1e3 | FAIL | Приняты как 1/3000/1 |
| loadEnv на валидном окружении | PASS | Возвращает результат, DATABASE_SSL=false |
| loadEnv с неверным PORT и sentinel API_TOKEN/паролем БД | PASS для сценария | Ошибка выброшена; значения sentinel не попали в сообщение |

Для проверки схемы и загрузчика использован фактический исходный код с удалением TS-only объявлений и подстановкой изолированного process.env, без чтения пользовательских секретов. Это диагностические проверки reviewer, а не замена отсутствующим тестам проекта.

## Проверки: PostgreSQL

| Команда | Результат | Примечание |
| --- | --- | --- |
| docker compose config --quiet | PASS | Только предупреждение об устаревшем version |
| docker info --format '{{.ServerVersion}}' | BLOCKED | В sandbox доступ запрещён; повторная read-only проверка вне sandbox: Cannot connect to Docker daemon |
| Доступность БД и сохранность данных после restart | NOT RUN / BLOCKED | Нет доступного daemon. Рабочие данные и существующие контейнеры не изменялись |

## Архитектура, безопасность, поддерживаемость и регрессии

DTO остаются чистыми, без зависимостей от React/Express/pg. Запрещённых ORM, DI-контейнеров, глобального state manager и новых сущностей нет. SQL, контроллеров, сервисов и UI пока нет по области пакета; их отсутствие не засчитано как нарушение BATCH-01. Полный HTTP-контракт, конкуренция PATCH, SQL persistence, race conditions UI и production HTTPS подлежат следующим задачам.

Основные нарушения интеграции — npm manifests/lock, flat-config, совместимость инструментов и конфигурация вывода JS. EnvConfig выведен из схемы, но AppConfig вручную дублирует поля и не используется загрузчиком; tsconfig и ESLint также дублируются между workspace. Это риск сопровождения, без требования вводить универсальные абстракции. Достаточно простого согласованного наследования/общей конфигурации при необходимости.

Действующих персональных секретов в проверенных текстовых файлах не обнаружено. .env.example содержит placeholders. Compose использует общеизвестные dev credentials и открывает 5432 на всех интерфейсах; это не подтверждённая утечка production-секрета, но конфигурация должна оставаться локальной. Публикация реальной БД и выдача ролей не выполнялись. Недостаток gitignore описан в R2-08.

Регрессия форматирования подтверждена: ранее Prettier check проходил, теперь нет. Неверный parseInt сменил прежнюю проблему валидации PORT на принятие префикса. Повторный прогон выявил скрытый CJS/ESM конфликт. Полное отсутствие регрессий не доказано из-за отсутствия тестов и невозможности проверки БД.

Существующие tracked документы, кроме DECISIONS и PROGRESS, после нормализации Prettier совпадают с baseline. Также просмотрены новые .bak manifests, legacy .eslintrc, дублированные конфиги и артефакты contracts/dist; они не нужны как дополнительные источники истины. Два untracked tarball инструментов не используются manifests; их содержимое не запускалось и не подвергалось отдельному аудиту цепочки поставок.

## Соответствие оригинальному заданию и residual risks

Поля DTO, модель автора, форма ошибки и документированный HTTP-контракт соответствуют PDF. React и PostgreSQL допустимы; архитектурные слои, middleware order и AppError — решения проекта. Сдача преподавателю ещё не готова: воспроизводимая установка не работает, запись/чтение БД не доказаны; полная реализация относится к следующим пакетам.

Среда проверок: Node 20.20.2, npm 10.8.2, имеющиеся зависимости. Node 24 отдельно не проверен. Исполняемые команды проверялись в копии `/private/tmp/todoapp-review-2-1_r217f9` с симлинком на существующие node_modules, без установки. Это сохраняет исходное дерево и исключает смешивание результатов сборки с существующими артефактами, но не заменяет чистую установку.

Для приёмки нужны исправления MAJOR и согласование/устранение MINOR, успешные применимые проверки, а также доступный Docker для изолированного доказательства persistence. Это повторное ревью после первого известного цикла исправлений; лимит двух циклов не считается исчерпанным автоматически только из-за номера attempt 2.
