# TodoApp

TodoApp — индивидуальная итоговая работа Екатерины Парфеновой, логин Moodle katyaritm. Приложение позволяет создавать дела, читать список, менять название, отмечать выполнение и удалять записи после подтверждения. Основная группа называется manual; пользователь может выбрать другую группу runId. Локальные фильтры показывают все, активные или выполненные дела, а счётчики вычисляются из актуального списка. После входа отображаются логин и полное имя автора из серверной конфигурации.

Сервер написан на TypeScript и Express. Маршруты передают запросы контроллерам, сервисы выполняют правила приложения, репозитории обращаются к PostgreSQL через pg. SQL использует параметры, PATCH изменяет только переданные поля, а ownerLogin задаётся сервером. Миграции выполняются отдельной командой и сохраняют историю применения. PostgreSQL остаётся единственным источником данных: следующий запрос читает внешние изменения таблицы, а перезапуск приложения не удаляет записи.

Клиент использует React, Vite и Ant Design. Общие DTO вынесены в workspace contracts; frontend не импортирует backend. HTTP проходит через единый клиент, состояние авторизации хранится только в памяти. Перезагрузка требует повторного ввода токена. Hook списка отменяет устаревшие чтения и проверяет поколение запроса, группу и сессию. Автоматического повторения POST нет; формы сохраняют ввод после ошибки. Одновременные операции над одной записью блокируются.

Для размещения исследованы Timeweb Cloud, Supabase и факультетский Helios; дополнительно проверена ONREZA. Личный SSH и SQL-доступ к Helios работают, однако Node и npm в доступном окружении не найдены, а отдельную SQL-роль самостоятельно создать нельзя. Для приложения выбрана ONREZA Compute, для хранения — Supabase Free. Последний предоставляет бесплатную базу ограниченного размера и может приостанавливать неактивные проекты. Платные услуги не приобретались; перед проверкой необходимо убедиться, что проект активен и лимиты не исчерпаны.

Рабочая таблица находится в приватной схеме todoapp. Мигратор владеет схемой и историей миграций; приложение и преподаватель получают разные SQL-логины с CRUD только на tasks. Для таблицы включены RLS-политики этих ролей. Пароли мигратора и преподавателя не передаются приложению. API защищён статическим Bearer-токеном, все соединения с внешней базой должны проверять TLS. Секреты хранятся в игнорируемых локальных файлах и Secret-переменных платформы.

Проверки включают unit, HTTP, компонентные и интеграционные сценарии с настоящей отдельной PostgreSQL. Подтверждены SQL-чтение после API-записи, отражение внешних изменений, согласованное удаление, гонки запросов и ограничения ролей. Production-проверки и состояние публикации фиксируются отдельно: успешная локальная сборка не считается работающим сайтом. Доступ преподавателю передаётся лично в Moodle; публичный форум получает только адрес приложения, сведения об авторе и ссылку на исходники.

## Состояние публикации

[Приложение](https://todoapp-katyalubit-lncc.onreza.app) опубликовано в ONREZA: deployment `01a22e2e-82bc-7d77-b133-f237fc8da2a1`, LIVE. HTTPS, /login/ и авторизация проверены. Подключение через Session pooler исправлено: обновлённый deployment `01a22e3b-76d6-7a18-ab38-41fa31e81f99` LIVE, GET списка 200. Полная ручная UI-приёмка ещё предстоит. Исходный код: [GitHub](https://github.com/HeavenlyGandalf/TodoApp). История фактических результатов и коммитов: [PROGRESS](docs/PROGRESS.md).

| Параметр           | Значение                                                                            |
| ------------------ | ----------------------------------------------------------------------------------- |
| Автор              | Парфенова Екатерина Михайловна                                                      |
| Moodle             | katyaritm                                                                           |
| Node               | Сборка 24.22.3; selector ONREZA NODE_24                                             |
| PostgreSQL         | Supabase 17.12; отдельные локальные тесты PostgreSQL 16/17                          |
| Production         | ONREZA Hobby Compute + Supabase Free                                                |
| Последние проверки | lint/typecheck/build PASS; frontend 56 PASS; backend 212 PASS; роли отдельно 3 PASS |

## Сравнение площадок

Проверено 2026-11-30; подробные источники и собственные проверки: [HOSTING_ANALYSIS](docs/HOSTING_ANALYSIS.md).

| Площадка                                         | Условия                                                              | Хранение / соединения                                          | Фактическая проверка                                        |
| ------------------------------------------------ | -------------------------------------------------------------------- | -------------------------------------------------------------- | ----------------------------------------------------------- |
| [Timeweb](https://timeweb.cloud/services/dbaas)  | Платная DBaaS и отдельное приложение; окончательный пресет не выбран | Размер диска требует пресета; docs default max_connections=200 | Публичные docs, без заказа                                  |
| [Supabase Free](https://supabase.com/pricing)    | $0; пауза после недели низкой активности                             | 500 MB; PostgreSQL 60 connections, pooler 200 clients          | Проект создан; SQL, права и RLS проверены                   |
| [Helios](https://se.ifmo.ru/courses/programming) | Учебный аккаунт; личная квота не подтверждена                        | Общий max_connections=512, не личный лимит                     | SSH/SQL/TLS PASS; Node/npm/CREATEROLE недоступны            |
| [ONREZA](https://docs.onreza.ru/compute/)        | Hobby, общий usage credit; платный upgrade не выполнялся             | Runtime временный; данные отдельно в Supabase                  | Deployment LIVE; HTTPS/login/auth/tasks GET PASS |

## Поля

| API        | PostgreSQL                                    |
| ---------- | --------------------------------------------- |
| id         | id UUID PRIMARY KEY                           |
| ownerLogin | owner_login VARCHAR(255)                      |
| title      | title VARCHAR(200), 1–200 символов после trim |
| done       | done BOOLEAN, default false                   |
| runId      | run_id VARCHAR(64), ASCII буквы/цифры/_/-     |
| createdAt  | created_at TIMESTAMPTZ, ISO UTC в API         |

## Установка и запуск

Требуются Node 24, npm, Docker для локальной БД. Установка: `npm ci`. Локальная PostgreSQL: `docker compose up -d db`. `.env.example` содержит только примеры; копии с настоящими значениями не коммитить.

Для простого локального запуска скопируйте `.env.example` в `.env`, задайте автора и новый случайный API_TOKEN. Значения DATABASE_URL должны указывать на выделенную локальную БД, DATABASE_SSL=false для Compose. Production использует отдельные роли: [инструкция SQL-доступа](scripts/database/README.md).

```sh
npm ci
npm run build
# Для отдельного шага миграции: в .env.migrator задайте URL роли мигратора.
npm exec tsc -- -p scripts/tsconfig.json
node --env-file=.env.migrator scripts/dist/database/runner.js
# .env.runtime содержит URL роли приложения, автора, API_TOKEN, PORT, NODE_ENV.
NODE_EXTRA_CA_CERTS=server/certs/supabase-prod-ca-2021.crt node --env-file=.env.runtime server/dist/index.js
```

Для локального Compose без отдельных ролей исходную миграцию можно применить администратором только к учебной локальной БД; не использовать этот login в опубликованном приложении. Production provisioning и RLS описаны в scripts/database/README.md. Dev frontend: `npm run dev -w client`; backend: `npm run dev -w server` требует предварительно переданное окружение. Vite проксирует /api и /login на localhost:3000.

## Проверки

```sh
npm run lint
npm run typecheck
npm run build
npm run test -w client
# HTTP/DB suite требует DATABASE_URL_TEST новой локальной todoapp_batch02_test.
npm run test -w server
# Отдельные роли: DATABASE_ROLES_TEST_URL новой локальной todoapp_roles_test.
npm run test -w server -- tests/roles.integration.test.ts
```

Без DATABASE_URL_TEST тесты БД пропускаются; это не доказательство persistence. Recovery запускается отдельно по [инструкции](BATCH-05-06-summary.md), поскольку он останавливает только явно выбранный disposable контейнер. Production БД для тестов не используется.

## Публикация и сдача

Настройки и поправки CLI: [ONREZA](scripts/deployment/ONREZA.md). Перед frontend-сборкой необходимы dev-зависимости (`npm ci --include=dev`), затем в runtime остаются production dependencies. `DATABASE_URL` и `API_TOKEN` передаются только как Secret. Приватные `.env` не входят в source snapshot.

[Задание](docs/assignment.pdf), [спецификация](docs/SPECIFICATION.md), [архитектура](docs/ARCHITECTURE.md), [план](docs/IMPLEMENTATION_PLAN.md), [прогресс](docs/PROGRESS.md). Неподтверждённые production/сдачные критерии не отмечаются выполненными.
