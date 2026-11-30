# BATCH-05 и BATCH-06 — отчёт исполнителя

Дата: 2026-11-30. Статус обоих пакетов: **READY_FOR_REVIEW**.
TODO-041–060: **SELF_CHECKED**. Независимое ревью не проводилось; APPROVED не заявляется.

## Разрешение и baseline

Прямое поручение пользователя разрешает оба пакета, включая переход к BATCH-06 без промежуточного ревью/коммита. Оно заменяет прежнюю запись PROGRESS, разрешавшую только BATCH-05. Запрет commit/push и перехода к BATCH-07 соблюдён.

Исходный и итоговый HEAD: `342930aa036d0e9ee34d57fc4c96268425d48b7f`.
Репозиторий изначально dirty; полный diff к HEAD включает предыдущие пакеты.
Снимок исходных tracked/untracked файлов, status, diff и cached diff: `/private/tmp/todoapp-batch0506-baseline`.
Delta этих пакетов: `/private/tmp/todoapp-b0506-delta.diff`; список файлов: `/private/tmp/todoapp-b0506-files.txt`.
Эти временные материалы не добавляются в Git. Проверено: исходные файлы не удалены, прежние изменения вне необходимой конфигурации сохранены, cached diff неизменен. Stage/commit/push не выполнялись.

Изучены AGENTS, SPECIFICATION, ARCHITECTURE, DECISIONS, IMPLEMENTATION_PLAN, REVIEW_RULES, PROGRESS, карточки TODO-041–060 и реализация предыдущих задач. Обе страницы assignment.pdf сверены визуально по ранее отрендеренным изображениям. Текущее прямое поручение задаёт роль исполнителя для этого запуска; самопроверка не заменяет независимое ревью.

## BATCH-05: критерии и реализация

| ID | Файлы и результат | Подтверждение |
| --- | --- | --- |
| 041 | `server/tests/http.integration.test.ts`: публичный login, защищённый author и все task methods | 200 text/plain, 200 JSON, 12 отказов missing/wrong Bearer с 401 JSON |
| 042 | Тот же suite: POST/list, trim/Unicode/серверные поля, strict body/query, owner/run scope | Независимый SQL SELECT после POST, фильтрация и [] |
| 043 | GET/PATCH, UUID/404/foreign owner, false и неизменяемые поля | SQL SELECT подтверждает title/done; некорректный PATCH отклоняется |
| 044 | DELETE, чужая и соседняя запись | 204 без тела/content-type; SQL отсутствие строки; повтор и GET дают 404 |
| 045 | Внешние SQL INSERT/UPDATE/DELETE через отдельный pg.Pool | Следующий GET/list отражает каждое изменение без restart |
| 046 | `server/tests/recovery.integration.test.ts`, отдельный config и script | Реальный stop/start PostgreSQL: 503 → 200; bootstrap нового app читает сохранённую задачу |
| 047 | `client/src/main.tsx`, `app/*`, `shared/styles/global.css`, entry HTML и Vite/TS config | React 19, Ant Design, providers; production build и живой dev proxy /api и /login |
| 048 | `client/src/shared/api/{apiClient,ApiError}.ts` | 15 tests: JSON/Bearer/204/abort/network, безопасные сообщения и относительные пути, без retry |
| 049 | `features/auth/api/authorApi.ts` | 2 tests: относительный GET author, общий Author DTO, signal и 401 |
| 050 | `features/auth/model/{AuthContext,AuthProvider}`; подключение AppProviders | 3 tests: generation, stale 401, logout/unmount, ошибки входа; token только в памяти |

Новые HTTP integration tests получают уникальную PostgreSQL-схему через startup search_path, что отделяет их от истории миграций старого database.test.ts. Приложение работает через реальный bootstrap/pool/repository; PostgreSQL не подменяется моками. SQL-операции вне repository находятся только в тестах, где служат независимым доказательством.

Recovery вынесен в `npm run test:recovery -w server`: он намеренно останавливает БД и не запускается параллельно с обычным suite. Нужны явные DATABASE_URL_TEST и DATABASE_RECOVERY_CONTAINER; отсутствие этих параметров даёт ошибку, не пропуск. До Docker stop проверяются локальная тестовая БД, имя, label, volume и опубликованный порт контейнера.

## BATCH-06: критерии и реализация

| ID | Файлы и результат | Подтверждение |
| --- | --- | --- |
| 051 | `features/auth/ui/AuthScreen.tsx`: password, loading/error, submit lock | 2 component tests: ошибка сохраняет ввод, успех очищает, browser storage не используется |
| 052 | `features/tasks/api/tasksApi.ts`: list/get/create/update/delete | 2 tests: точные URL/методы/тела, URLSearchParams, false, 204, 503 без retry |
| 053 | `features/tasks/model/useTasks.ts`: scoped state, refresh, abort/generation | Смена runId/сессии, logout/unmount, invalid runId, 401/503 и inline callback |
| 054 | createTask: synchronous lock, server DTO и reconciliation | POST не повторяется; uncertain network outcome перечитывает список |
| 055 | updateTask: per-id lock, server result | Старый GET не перезаписывает PATCH; false передаётся; чужой группе результат не применяется |
| 056 | deleteTask: общий с PATCH lock, reconciliation | Список обновляется после 204/404, concurrent mutations завершаются до финального GET |
| 057 | `ui/RunIdInput.tsx`, `validation/taskValidation.ts` | 2 component tests: draft отделён, только явное применение валидного значения |
| 058 | `ui/TaskCreateForm.tsx` | 2 component tests: trim, ошибки/duplicate submit; очистка только после успеха |
| 059 | `ui/TaskItem.tsx`, `TaskList.tsx`, CSS Module и Vite types | 2 component tests: callbacks, checkbox false, disabled, loading/empty; fetch отсутствует |
| 060 | `ui/TaskEditModal.tsx` | 3 component tests: сохранение ввода при ошибке, false, cancel, reopen, pending, поздний ответ старого редактора |

Совокупно useTasks имеет 10 hook tests; общая title/runId validation — 2 tests, включая Unicode codepoints, NUL, trim, ASCII и границы длины. Мутации инвалидируют старые чтения; каждое применение проверяет lifecycle, сессию и группу. Неопределённый исход мутации вызывает чтение без повторения POST. Promise мутации также проверяет принадлежность после reconciliation, чтобы старая форма не очистилась при смене группы во время финального GET. Ошибки API показываются фиксированными безопасными сообщениями, ответы сервера не выводятся произвольно.

UI получает данные/callbacks через props, без HTTP в компонентах. Features не импортируют внутренности друг друга: tasks принимает структурный TaskSession и callback expire(id). AuthProvider владеет сессией и её AbortSignal.

## Комплексная самопроверка

Чистая копия: `/private/tmp/todoapp-b0506-ci-e2djzhli`. Node 20.20.2, npm 10.8.2, PostgreSQL 16.16. Изменения после первой общей проверки дополнительно перенесены в эту копию и проверены.

| Проверка | Фактический результат |
| --- | --- |
| `npm ci` без force/legacy-peer-deps | PASS, 402 packages; audit 0 vulnerabilities |
| `npm run lint` | PASS для всех workspace |
| `npm run typecheck` | PASS для всех workspace, server tests и migration scripts |
| `npm run build` | PASS для всех workspace |
| `DATABASE_URL_TEST=… npm run test` на свежей БД | PASS: 210 server tests, включая прежние 6 PostgreSQL и новые 5 HTTP scenarios; contracts сообщает no tests yet |
| `npm run test -w client` после финального race fix | PASS: 45 tests / 11 files |
| `DATABASE_URL_TEST=… DATABASE_RECOVERY_CONTAINER=… npm run test:recovery -w server` | PASS: 1 test, реальный stop/start и новый app |
| Живой Vite dev proxy smoke | PASS: entry main.tsx, /api/author/ JSON и /login/ text/plain через локальный backend |
| `git diff --check`, Prettier изменённых исходников | PASS |
| Recovery без явных параметров | Ожидаемая ошибка до Docker-операций; guard PASS |
| Поиск fixture credentials/DB config в production frontend bundle | Совпадений нет |
| Саморевью delta к dirty-baseline | Проверены контракт, границы, асинхронность, ошибки, конфигурация и сохранность прежних изменений |

Итого подтверждены 211 server tests (общий suite + отдельный recovery) и 45 frontend tests. Самопроверка не объявляет независимое APPROVED.

Установлен предусмотренный ADR-009 стек: React/React DOM 19.3.1, Ant Design 6.7.2, типы React, React Testing Library/user-event и jsdom. Lock фиксирует разрешённые версии; Express, Zod, SQL и backend runtime этих пакетов не менялись. Vite 8.4.0/Vitest 4.1.12 существовали до запуска; Vite config расширен для dev proxy, JSX/DOM types добавлены в client tsconfig. Новых state managers/ORM/DI containers/JWT нет.

## Диагностика и ограничения

- Первичный sandbox не разрешал localhost/Docker; проверки повторены с разрешённым локальным доступом, production/рабочие БД не использовались.
- Первые recovery-прогоны показали непригодность tmpfs и случайного published порта для stop/start. Тестовое окружение исправлено на анонимный volume и фиксированный localhost порт; повторные проверки PASS. Созданные контейнеры и их анонимные тома удалены; отсутствие итогового контейнера и тома проверено.
- Тесты выявили cross-realm AbortError, эффект чтения с нестабильным callback и возврат успеха старой форме после смены группы во время reconciliation. Все исправлены с регрессиями; ни один test не отключён для обхода ошибки.
- Ant Design добавляет loading icon в доступное имя; для submit установлены стабильные aria-label. Disabled checkbox дополнительно запрещает pointer events, тест проверяет реальный disabled.
- Build выдаёт предупреждения о директивах `use client` Ant Design и размере JS chunk. Это SPA без React Server Components; сборка проходит. Оптимизация bundle не выполнялась.
- jsdom сообщает об отсутствии pseudo-element getComputedStyle; сообщения не подавлялись, проверки Modal проходят. Полный browser/e2e CRUD не заявляется.
- Существующее предупреждение contracts MODULE_TYPELESS_PACKAGE_JSON и deprecation warnings ESLint toolchain сохранены; audit сообщает 0 уязвимостей. У contracts по-прежнему нет собственных тестов.
- Старый database.test.ts ожидает чистую БД и единственную первую миграцию: для воспроизведения полного suite нужна новая одноразовая БД. Новые HTTP tests отделены собственной схемой.
- App пока является bootstrap shell. Подключение AuthScreen/TasksScreen, подтверждение удаления, фильтры и полный пользовательский сценарий относятся к TODO-061–065 и не реализовывались. Пакет заканчивается на компоненте TaskEditModal.

## Воспроизведение PostgreSQL-проверок

Создать **новый** локальный контейнер `todoapp-b0506-test` с label `todoapp.batch=b0506-disposable`, PostgreSQL 16, отдельным анонимным volume, базой `todoapp_batch02_test` и фиксированным свободным localhost-портом. Не использовать tmpfs и случайное назначение host-port для recovery. Если контейнер с таким именем уже существует, не удалять чужой контейнер.

Передать DATABASE_URL_TEST только этой БД; DATABASE_URL рабочей БД не должен совпадать. Сначала выполнить обычный suite на чистой БД, затем отдельно передать точный ID этого контейнера в DATABASE_RECOVERY_CONTAINER и выполнить test:recovery. После завершения удалить только созданный тестовый контейнер и его анонимный volume. Тесты не используют реальные Moodle identity/token и не отправляют внешние сообщения.

## Передача Codex

Ревьюировать оба пакета относительно указанного dirty-baseline, включая новые файлы; полный Git diff к HEAD существенно шире scope. Для каждой карточки подтвердить критерии по фактическим исходникам и тестам, уделить внимание lifecycle/generation, блокировкам и reconciliation useTasks. PROGRESS и карточки обновлены; следующий пакет не начат. Требуется независимое пакетное ревью, затем отдельное разрешение на commit.
