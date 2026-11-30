# Материалы сдачи — черновик

Не опубликовано и не отправлено. Production CRUD ещё не прошёл проверку; не сдавать как завершённую работу до устранения 503.

## Тема форума

katyaritm - Парфенова Екатерина Михайловна

## Публичное сообщение

Приложение: https://todoapp-katyalubit-lncc.onreza.app

Логин Moodle: katyaritm. Автор: Парфенова Екатерина Михайловна. Сервер Node.js/Express, клиент React/Ant Design; база PostgreSQL 17.12 в Supabase Free, приложение ONREZA Hobby Compute. Сборка Node 24.22.3.

Исходники: https://github.com/HeavenlyGandalf/TodoApp . Перед отправкой указать точный финальный commit; код опубликованного текущего артефакта — fd10e59c83720973f7545631e9d62d1222ddf362 с исправленными build settings. README, package.json, package-lock.json, .env.example и server/migrations входят в репозиторий.

Приватный доступ ещё не отправлен.

## Личное сообщение преподавателю

Передать только в личный канал Moodle выбранному преподавателю: адрес приложения, API_TOKEN из локального .env.onreza.local и REVIEWER_DATABASE_URL из .env.supabase.local (после подтверждения Session pooler и внешнего login). Схема todoapp, таблица tasks, SQL-права SELECT/INSERT/UPDATE/DELETE. Не передавать APP/MIGRATOR credentials. Реальные секреты в этот файл не вставлять. Получатель и факт отправки пока не подтверждены.

## Приёмка 10 баллов

| Критерий | Баллы | Доказательство / остаток |
| --- | ---: | --- |
| Персонализация | 1 | /login и автор PASS; ручное дело через UI ещё не создано |
| HTTP/защита/UI CRUD | 2 | локальные тесты PASS; production auth PASS, CRUD блокирует DB 503 |
| Запись API → SQL | 2 | отдельная тестовая PostgreSQL PASS; production не проверено |
| Внешние SQL изменения → API | 2 | отдельная тестовая PostgreSQL PASS; production не проверено |
| Согласованное удаление | 1 | локальные интеграционные тесты PASS; production не проверено |
| Анализ/воспроизводимость | 2 | README и сравнение готовы; финальное соответствие deployment проверить после исправления БД |

Баллы за себя не выставлены. Независимое ревью и подтверждение публикации отсутствуют.
