# Review BATCH-01 / attempt 6 — fix-cycle-4

Дата: 2026-11-29.
Baseline: `8bca6aff15a2aa29ab8d249eb8b711848f546eec` (HEAD, Initial commit).
Область: весь текущий набор изменений TODO-001–TODO-010 от baseline, tracked/untracked, manifests/lock, исходники, конфиги, тесты и новые отчёты. Staged diff пустой, промежуточных коммитов нет. Отдельный снимок незакоммиченного дерева перед пакетом отсутствует.

Verdict: **BLOCKED** — обязательная чистая установка TODO-003 не повторена reviewer по явному выбору пользователя «Проверить без установки зависимостей». Dry-run, проверка установленного дерева и отчёт исполнителя не равнозначны независимому выполнению чистого npm ci. Это ограничение проверки, а не обнаруженный дефект установки. Старые BLOCKER/MAJOR закрыты; новых BLOCKER/MAJOR не найдено. Остаётся MINOR по dev-зависимостям ниже.

## Методика и границы

Сверены актуальные AGENTS/REVIEW_RULES, fix-cycle-4, PROGRESS, отчёт TODO-001, критерии десяти задач, source/config/test/manifests и lock. ARCHITECTURE/SPECIFICATION и прочие ранее прочитанные tracked-документы проверены сравнением с baseline после нормализации Prettier: кроме PROGRESS, содержательное изменение остаётся в статусе ADR DECISIONS. Оригинальный PDF совпадает с baseline; обе страницы ранее прочитаны полностью и визуально проверены. Новые файлы и исправления изучены отдельно, результатам исполнителя не доверял без проверки.

Команды независимо выполнены последовательно в новой копии `/private/tmp/todoapp-review-6-jns7phz5`, с текущими исходниками и симлинком на существующие node_modules. Сборка/emit не меняли исходное дерево. Дополнительно проверена сохранённая копия исполнителя `/private/tmp/todoapp-ci-ahocu9ZV`: root/client/server/contracts manifests и package-lock побайтово совпадают с текущими, npm ls проходит. Однако исходная чистота той копии и предшествовавшая команда npm ci независимо не воспроизведены.

Установку reviewer не выполнял. На отдельный вопрос о разрешении установки пользователь ответил «Проверить без установки зависимостей». Основание отдельного запроса — docs/REVIEW_RULES.md: reviewer «не устанавливает зависимости без разрешения». Никакого дополнительного разрешения на установку этот отчёт не предполагает.

Исходный код не изменялся, сохранён только этот отчёт по ранее данному разрешению. Deployment, commit/push, внешние сообщения и рабочие данные не затрагивались.

## Findings

### R6-01 — MINOR — TODO-003 — package.json:24; package-lock.json:2778, :2871, :2954

Независимый `npm audit --json --package-lock-only --ignore-scripts` подтвердил 6 записей уязвимых dev-зависимостей: 3 moderate, 1 high, 2 critical. Это записи пакетов с наследуемыми предупреждениями, а не шесть независимых эксплойтов. В дереве присутствуют Vitest 2.1.9, tinypool и Vite 5.4.21; audit предлагает обновление Vitest с изменением major. Исполнитель уже указал эти предупреждения в fix-cycle-4, но не устранил их.

Severity MINOR относится к наблюдаемому риску данного каркаса и не заменяет severity advisory. Подтверждённого эксплуатируемого RCE или утечки в TodoApp не найдено. Для Vitest advisory GHSA-5xrq-8626-4rwp необходимы UI/API/browser-условия: публикация UI API в сеть либо UI/Browser Mode на Windows. Здесь проверены macOS и `vitest run` без таких режимов. Tinypool advisory GHSA-5gmw-xhrv-c9v3 описывает gadget, требующий отдельного источника prototype pollution; такого источника в текущих исходниках не выявлено.

Сценарий воспроизведения: выполнить npm audit по текущему lock, увидеть перечисленные пакеты и severity. Ожидается либо исправленный совместимый toolchain, либо явное согласование ограниченного dev-риска с сохранением условий применимости. Направление исправления: отдельно проверить совместимое обновление Vitest/Vite/tinypool, пересобрать lock разрешённым способом и повторить тесты/сборку; не применять audit fix --force вслепую и не считать всё production-RCE только по названию severity.

Источники условий применимости: [Vitest advisory](https://github.com/advisories/GHSA-5xrq-8626-4rwp), [Tinypool advisory](https://github.com/advisories/GHSA-5gmw-xhrv-c9v3). Значения 6/3/1/2 получены из актуального npm audit, не из отчёта исполнителя.

## Закрытие R5-01–R5-05

| Замечание | Результат независимой проверки |
| --- | --- |
| R5-01: TS lint без правил | Закрыто. Plugin зарегистрирован, no-unused-vars/no-explicit-any активны; probe дал 3 ожидаемые ошибки |
| R5-02: ошибки TODO-001 | Закрыто. AppError/ErrorCode отделены от PDF, пример 中=3 UTF-8 байта корректен, сводка 71/66/3/1/1/0 совпадает с матрицей |
| R5-03: env-семейства | Закрыто. **/.env и **/.env.* покрывают workspace, !**/.env.example сохраняет templates |
| R5-04: true===true client test | Закрыто. Тест удалён, passWithNoTests явно обозначает пустую стадию; тестирование UI не заявляется |
| R5-05: пробелы регрессионных тестов | Закрыто. 24 поведенческих теста, PORT boundaries/invalid strings и sentinel-секреты; тесты включены в отдельный TS config |

## Acceptance criteria / verdict по задачам

| Задача | Verdict | Доказательства и ограничения |
| --- | --- | --- |
| TODO-001 | APPROVED | PDF/спецификация/матрица согласованы; прежние ошибки нового отчёта исправлены |
| TODO-002 | APPROVED | ADR confirmed и ограничения зафиксированы; согласование принято по записи проекта |
| TODO-003 | BLOCKED | Три workspace, manifests/lock совпадают с CI-копией, npm ls/dry-run/build проходят. Реальный чистый npm ci reviewer не выполнял по выбору пользователя; дополнительно MINOR R6-01 |
| TODO-004 | APPROVED | Strict typecheck всех workspace, включая server tests; build и emitted JS load проходят |
| TODO-005 | APPROVED | Реальные правила TS lint доказаны диагностическим probe, lint и scoped format-check проходят |
| TODO-006 | APPROVED | Шаблон без персональных секретов; env-семейства workspace исключены, templates доступны; dist/node_modules исключены |
| TODO-007 | APPROVED | DTO Task/Create/Update соответствуют PDF и проверке типов |
| TODO-008 | APPROVED | Author/Error/exports и type-only импорты приложений корректны; проверка типов проходит |
| TODO-009 | APPROVED | 24 теста на обязательные поля/boolean/PORT/секреты, типизация тестов и загрузка emitted config проходят |
| TODO-010 | APPROVED | Независимо проверены readiness, healthy, SQL запись/чтение, restart и down/up с сохранённым volume |

Общие критерии самопроверки не подменяют этот независимый verdict. Пакет остаётся непринятым до подтверждения обязательного критерия TODO-003 и решения по MINOR. Статусы исходного PROGRESS reviewer не менял.

## Проверки lint и форматирования

| Команда / проверка | Результат |
| --- | --- |
| npm run lint | PASS, client/server/contracts |
| FlatESLint probe: unusedValue + bad:any | 3 ожидаемые ошибки: 2 no-unused-vars, 1 no-explicit-any |
| Prettier check текущих manifests/config/source/test/HTML/Vite файлов из scope | PASS |
| git diff --check | PASS |
| git check-ignore: server/.env.staging, client/.env.production, contracts/.env.test | Все исключены |
| git check-ignore: root/server/client .env.example | Не исключены |

## Проверки TypeScript, тестов и сборки

| Команда | Результат |
| --- | --- |
| npm run typecheck | PASS; server tsconfig.json + tsconfig.test.json, остальные workspace |
| npm run test | PASS; server 24 tests, client явно 0 tests, contracts no tests yet |
| npm run build | PASS; Vite client, tsc server/contracts |
| import('./server/dist/config/env.js') | PASS, экспорт loadEnv — function |
| require('./packages/contracts/dist/index.js') | PASS |

Пустой frontend на этой стадии не выдаётся за реализованный UI CRUD. Contracts представляет интерфейсы, не runtime-валидацию; искусственные тесты его интерфейсов не требуются.

## Проверки установки и безопасности зависимостей

| Проверка | Результат |
| --- | --- |
| npm ci --dry-run --ignore-scripts --offline | PASS; установки не было |
| Побайтовое сравнение manifests/lock с сохранённой CI-копией | PASS, все 5 файлов идентичны |
| npm ls --depth=0 --omit=optional в CI-копии | PASS, без invalid/extraneous ошибок верхнего уровня |
| Реальный чистый npm ci reviewer | NOT RUN по явному выбору пользователя «без установки» |
| npm audit --json --package-lock-only --ignore-scripts | Exit 1, 6 записей: moderate 3/high 1/critical 2; R6-01 |

Среда reviewer: Node 20.20.2, npm 10.8.2, TypeScript 5.9.3, ESLint 8.57.1, typescript-eslint 8.74.0, Vitest 2.1.9, Vite 5.4.21. Целевой Node 24 отдельно не проверен; поддержка площадки остаётся будущей задачей.

## Независимая проверка PostgreSQL

Docker server 28.4.0 и локальный образ postgres:16-alpine доступны. Тест построен на `docker compose config --format json` текущего проекта. Только для изоляции удалены фиксированный container_name, host port bindings и project network name; db image/environment/healthcheck и mount pg_data сохранены. Созданы уникальные project/container/network/volume. Существующие ресурсы не использовались.

| Проверка | Результат |
| --- | --- |
| Compose config | PASS, только предупреждение об устаревшем version |
| Изолированный проект codex-review6-739efefbfa88 | Создан без pull и без публикации портов |
| pg_isready и container health | PASS, healthy |
| SQL CREATE TABLE/INSERT/SELECT в новой БД | PASS, 1\|review6-survives |
| restart db + SELECT | PASS, исходная строка сохранилась |
| down без удаления volume + up + SELECT | PASS, строка сохранилась после пересоздания контейнера |
| down -v только собственного проекта | PASS, тестовые ресурсы удалены |

Ранее в этой же проверке был выполнен первый изолированный прогон codex-review6-8f8cac7a99c0: SQL и оба сценария persistence тоже прошли; на момент раннего снимка health был starting. Второй прогон добавил ожидание healthy и подтвердил healthcheck. Оба теста завершены очисткой собственных ресурсов. Рабочие БД и существующие volumes не менялись.

## Архитектура, регрессии и оригинальное задание

Границы текущего каркаса соблюдены: DTO чистые, без React/Express/pg; загрузчик конфигурации изолирован; нет ORM, DI-контейнера, глобального state manager и новых предметных сущностей. Исправления ограничены пакетом и предыдущими замечаниями. Тесты теперь проверяют поведение, а не искусственное прохождение runner. Прежние дефекты установки workspace-ссылок, TypeScript scripts, CJS/ESM, TS lint, PORT, env-ignore и документации устранены либо имеют отдельно указанное ограничение независимой проверки.

Действующих персональных секретов в проверенных текстовых файлах не обнаружено. Sentinel-тест действительно проверяет сообщение ошибки. Compose использует dev-credentials и публикует 5432 на всех интерфейсах; production-безопасность этим не доказывается. Неиспользуемые legacy eslintrc, .bak и архивы остаются в untracked: будущий коммит должен явно выбирать необходимые файлы. Дублирование простых TS/ESLint конфигов и AppConfig остаётся риском сопровождения, но не требует новых универсальных абстракций.

Полный HTTP CRUD, owner scope SQL, конкурентный PATCH, внешние изменения данных, UI race handling, HTTPS и deployment относятся к следующим пакетам. Их отсутствие не считается дефектом BATCH-01. Итоговая сдача преподавателю пока не подтверждена: это ревью фундаментального пакета, а не завершённого приложения.

Новых BLOCKER/MAJOR нет. Все R5 закрыты. Итог BLOCKED обусловлен ограничением независимого подтверждения чистой установки; дополнительно зафиксирован MINOR по известным dev-advisory с ограниченной применимостью.
