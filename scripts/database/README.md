# Отдельные SQL-доступы TodoApp

Приложение работает через `pg`, без Supabase Data API. Таблица находится в приватной схеме `todoapp`; DTO, поля и исходная миграция не меняются. Подключения `todo_app`, `todo_reviewer`, `todo_migrator` имеют default search_path `todoapp, pg_catalog`.

## Первый запуск в новой выделенной БД

1. Администратором выполнить `setup-roles.sql` один раз. Скрипт транзакционный, не заменяет существующие роли. Он ограничивает PUBLIC CREATE/TEMP на выделенной БД и CREATE на public, поэтому не применять его к существующему общему workload.
2. Войти как `todo_migrator` и выполнить существующую команду `npm run migrate -w server`. Она применяет `server/migrations/*.sql` и ведёт `todoapp.applied_migrations`. Секрет мигратора используется только для этого шага.
3. Как `todo_migrator` выполнить `grant-task-access.sql` один раз. Скрипт включает RLS и отдельные CRUD policies для приложения/преподавателя; не предоставляет доступ ролям anon/authenticated. Для повторного запуска runner каноническая история миграций сохраняется.
4. Назначить каждому SQL-login свой криптографически случайный пароль через защищённое подключение, например интерактивную команду psql `\password`. Не хранить пароль в SQL-файлах/истории миграций/терминальных логах.

| Роль          | Права                                                                                                   |
| ------------- | ------------------------------------------------------------------------------------------------------- |
| todo_migrator | Владелец схемы, tasks и applied_migrations; DDL только в своей схеме, без CREATEROLE/CREATEDB/superuser |
| todo_app      | USAGE todoapp и SELECT/INSERT/UPDATE/DELETE только tasks                                                |
| todo_reviewer | То же CRUD только tasks, максимум 3 соединения; без TRUNCATE/DDL/доступа к истории                      |

Политики разрешают указанным SQL-ролям всю учебную таблицу. Это нужно для независимых SQL-изменений преподавателя; HTTP owner/runId filtering остаётся в TaskRepository. Новые таблицы не получают автоматический CRUD grant. Публичный frontend не использует SQL-пароли.

## Текущий Supabase

Пользователь явно поручил настройку таблицы и отдельных ролей после создания Free-проекта TodoApp. Применены canonical tasks migration и начальная запись runner history, затем права владельца/ограниченных ролей. Схема приватная и RLS включён. Роли не имеют superuser/CREATEROLE/CREATEDB/BYPASSRLS. Пароли созданы локально, в Supabase переданы только SCRAM-верификаторы отдельной командой настройки, без записи в миграции.

Локальный файл `.env.supabase.local` в корне проекта содержит раздельные `APP_DATABASE_URL`, `MIGRATOR_DATABASE_URL`, `REVIEWER_DATABASE_URL` и `DATABASE_SSL=true`; он игнорируется Git и имеет mode 0600. Не копировать содержимое в отчёт/чат. Runtime получает `DATABASE_URL` из значения APP_DATABASE_URL, миграции — из MIGRATOR_DATABASE_URL; преподавателю передаётся только его доступ, лично после разрешения. Moodle login/ФИО и API_TOKEN этим файлом не задаются.

Прямой TLS endpoint взят из get_project, но внешнее разрешение имени в текущем окружении завершилось ENOTFOUND. Поэтому внешняя password-аутентификация пока НЕ подтверждена. Для IPv4 нужно взять точный Session pooler host из Dashboard → Connect → Session pooler, использовать пользователя ROLE.PROJECT_REF и порт 5432. Host нельзя угадывать из региона. Не отключать проверку TLS. SQL permissions проверены через MCP; это не заменяет вход отдельным SQL-клиентом.

## Проверки

`server/tests/roles.integration.test.ts` запускается только с явно заданным `DATABASE_ROLES_TEST_URL` на новой локальной БД `todoapp_roles_test`. Одноразовый контейнер PostgreSQL 17: три теста PASS, включая реальный login/CRUD app/reviewer, false, отказ DDL/TRUNCATE/temp/history/SET ROLE и исключение anon/authenticated. Provisioning выполнен от несуперпользовательского администратора для проверки порядка SET ROLE. Повтор canonical runner ничего не применяет. Тестовые контейнеры/тома удалены. На рабочем Supabase CRUD-тестовые записи не создавались.

Security advisors Supabase: пустой список замечаний. Lint/typecheck сервера PASS. Отдельный SQL Prettier parser не установлен: форматирование SQL им не проверялось; синтаксис выполнен PostgreSQL. Проверка внешнего password-login остаётся обязательной до передачи доступа и deployment.
