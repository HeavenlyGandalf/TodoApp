# BATCH-02 — TODO-011–020

Дата: 2026-11-29. Статус задач: SELF_CHECKED. Пакет: READY_FOR_REVIEW.
Исполнение Codex по прямому поручению пользователя «Сделай сам batch 2 для TodoApp».
Это самопроверка исполнителя, а не независимое APPROVED.

## Baseline и область

HEAD перед работой: `342930aa036d0e9ee34d57fc4c96268425d48b7f`.
Checkout уже содержал незакоммиченный BATCH-02 и посторонние артефакты.
Существующие backup manifests, legacy .eslintrc, архивы зависимостей и отчёты ревью не удалялись.
Предыдущие утверждения PLAN.md о завершённых исправлениях заменяются фактическими результатами этого отчёта.
Новые зависимости не добавлялись. Коммит и push не выполнялись, BATCH-03 не начат.

## Результат по задачам

| ID | Реализация и доказательство |
| --- | --- |
| TODO-011 | compose и .env.example используют отдельные testuser/testpass, порт 5433 и todoapp_batch02_test. Тестовый guard отклоняет рабочую БД, нелокальные подключения и неверный URL до создания pool; есть негативный тест. |
| TODO-012 | createPool: предел 20, connect timeout 5 с, idle timeout 30 с, TLS через config. Один pool передаётся repository; тесты закрывают его через pool.end. Фоновая ошибка не печатает исходный объект с потенциально чувствительными деталями. Подключение к HTTP lifecycle относится к следующим пакетам. |
| TODO-013 | SQL применяется к чистой PostgreSQL; constraints title/runId проверены допустимыми и недопустимыми значениями. |
| TODO-014 | Runner создаёт историю до чтения, выполняет SQL и историю в общей транзакции, блокирует параллельные runners advisory lock. Ошибочная миграция откатывает DDL и историю; повтор и конкурентные запуски проверены. CLI компилируется имеющимся tsc и закрывает pool. |
| TODO-015 | Единый mapper использует toISOString. Unit test проверяет все поля, false и timestamp с +03:00. |
| TODO-016 | Общие DTO из contracts, локально только TaskRow; интерфейс без HTTP. Pool передаётся конструктором. |
| TODO-017 | INSERT RETURNING параметризован; createdAt сохраняется из серверной модели, генерируемой будущим service. Результат подтверждён независимым SQL SELECT. |
| TODO-018 | Owner/run фильтрация, детерминированная сортировка и пустой список проверены SQL-тестами. |
| TODO-019 | Своя запись, чужая запись и отсутствующий UUID проверены. |
| TODO-020 | Атомарный PATCH title/done/обоих полей; false, неизменяемые поля, чужой owner и конкуренция проверены. |

Дополнительно: runner включён в lint/typecheck, локальные DTO и дублирующий mapper удалены,
ESM imports содержат .js, в client возвращены базовые ESLint rules для TS,
в contracts отключены конфликтующие с TypeScript базовые no-undef/no-unused-vars.
Сборка scripts/dist исключена из Git.

## Проверки

| Команда/сценарий | Результат |
| --- | --- |
| npm run lint | PASS, включая scripts/database; остаётся предупреждение module type contracts eslint config |
| npm run typecheck | PASS, включая runner и DB tests |
| npm run build | PASS |
| npm run test с DATABASE_URL_TEST | PASS: 31 server tests (24 env, 1 mapper, 1 target guard, 5 PostgreSQL); client без тестов, contracts placeholder |
| npm run migrate --workspace server на чистой БД | PASS: applied 1, skipped 0 |
| Повтор той же CLI команды | PASS: applied 0, skipped 1 |
| node import server/dist/tasks/task.repository.js | PASS |
| Prettier для изменённых файлов реализации | PASS |
| git diff --check | PASS |

## Воспроизведение DB tests

Нужна **чистая одноразовая** локальная БД `todoapp_batch02_test`, отдельная от DATABASE_URL.
На ней выполните `DATABASE_URL_TEST='<локальный тестовый URL>' npm run test`.
Без DATABASE_URL_TEST пять DB tests явно SKIPPED; это не доказательство SQL-критериев.
Тесты намеренно требуют чистую схему: перед повтором используйте новую одноразовую БД.
Реальный прогон выполнен в отдельном контейнере `todoapp-batch02-codex-test`,
с динамическим localhost-портом; CLI проверен в дополнительной БД этого же контейнера.
Существующий todoapp-db-test и прочие контейнеры не изменялись.
После проверок созданный контейнер удалён вместе с его анонимными volumes.

## Ограничения

Независимое пакетное ревью ещё требуется. Старые отчёты attempt 1/2 сохранены как история,
их verdict не выдаётся за оценку этой версии. Посторонние исходные артефакты в checkout
нужно отдельно разобрать перед согласованным коммитом; автоматически они не удалялись.
