# Отчёт исполнителя: BATCH-07 / частичное выполнение

Дата: 2026-11-30. Статус BATCH-07: BLOCKED на TODO-071. BATCH-08 не начат. Это самопроверка исполнителя Codex по прямому поручению пользователя, не независимое ревью. READY_FOR_REVIEW/APPROVED для пакетов не установлены.

## Baseline и область

HEAD до/после: `342930aa036d0e9ee34d57fc4c96268425d48b7f`. Снимок начального dirty-дерева: `/private/tmp/todoapp-batch0708-baseline`. Предыдущие незакоммиченные изменения сохранены. Delta выполненной части: `/private/tmp/todo07-delta.diff`; список: `/private/tmp/todo07-files.txt` (сформированы до этого отчёта). Полный git diff содержит также предыдущие пакеты: reviewer должен отделять их от delta текущего запуска.

Пользователь уточнил «сделай все оставшиеся задачи», что снимает прежнее расхождение TODO-080: выполняются существующие TODO-061–079. Новая карточка TODO-080 не выдумывалась. Stage/commit/push не выполнялись, cached diff пуст.

## Задачи

| ID           | Статус                                     | Изменения и доказательства                                                                                                                           |
| ------------ | ------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------- |
| TODO-061     | SELF_CHECKED                               | TaskDeleteModal: confirm/cancel, синхронный lock, pending, ошибка, защита late result; 2 tests                                                       |
| TODO-062     | SELF_CHECKED                               | taskFilters/TaskFilters/TaskStatistics: derived arrays/counts; 2 tests                                                                               |
| TODO-063     | SELF_CHECKED                               | App/TasksScreen: auth, author, manual runId, CRUD, refresh, states; полный компонентный CRUD тест                                                    |
| TODO-064     | SELF_CHECKED                               | app-components: loading/503, сохранение draft, отсутствие POST retry, явный retry, filter/stats после refresh; 2 tests                               |
| TODO-065     | SELF_CHECKED                               | app-races: stale GET 200/401 при смене runId, logout/login late 401, double POST и смена группы с pending mutation; 4 tests                          |
| TODO-066     | SELF_CHECKED                               | Server staticDirectory и production bootstrap; SPA для GET/HEAD HTML, API/login/пропавшие assets/dotfiles/non-GET исключены; 2 static + 11 app tests |
| TODO-067     | SELF_CHECKED                               | Multi-stage Dockerfile, npm ci, omit dev, USER node, .dockerignore; фактические build/env/CMD/non-root/HTTP smoke                                    |
| TODO-068     | SELF_CHECKED, с ограничениями исследования | Timeweb: официальные docs/pricing; storage и окончательный тариф без выбранного пресета не подтверждены; личный SQL не проверен                      |
| TODO-069     | SELF_CHECKED, с ограничениями исследования | Supabase: официальные Free/storage/connection limits, IPv4/IPv6/custom roles; личный project и SQL не проверены, Node-host нужен отдельно            |
| TODO-070     | SELF_CHECKED                               | Личные SSH и PostgreSQL 18.3/TLS проверены; собственная схема USAGE/CREATE, max_connections=512; Node/npm/Docker не найдены в проверенном окружении  |
| TODO-071     | BLOCKED                                    | Node/Express/HTTPS и отдельный reviewer SQL не подтверждены; готовая площадка не выбрана                                                             |
| TODO-072–079 | TODO                                       | Не начаты после блокера                                                                                                                              |

Саморевью после каждой выполненной задачи проверило критерии, границы слоя, негативные сценарии и фактические проверки; progress и карточки обновлялись до следующей задачи.

## Реализация и проверка

UI получает callbacks, HTTP остаётся в shared/API/model. TasksScreen находится в app и передаёт auth данные feature через props. Key по session.id сбрасывает UI новой сессии, key по runId сбрасывает формы/диалоги старой группы. Фильтры и статистика вычисляются из актуального массива. Token остаётся только в памяти. Тесты гонок намеренно используют transport, игнорирующий abort, чтобы проверить generation/lifecycle.

createApp принимает необязательный staticDirectory; production bootstrap вычисляет client/dist относительно import.meta.url, без зависимости от cwd. API и login отсекаются до static/fallback. Отсутствующие файлы с расширением не возвращают index.html. Исходники предыдущих пакетов изменены только в точках необходимой интеграции.

Docker build выявил, что существующий Zod указан только в root devDependencies. Его версия без добавления новой библиотеки перенесена в server dependencies; lock синхронизирован. Обе стадии прошли npm ci. Node образ: официальный node:24-bookworm-slim; фактическая версия 24.22.3, resolved base digest `sha256:873f586f3794f52281bd039bf02c048a0be08fde619338f9941bad1eb6b34530`. Локальный image ID: `sha256:e9f26e331df61507a1dd07b9650860fbfe07b062e6243bb4f7492ba58ce2406c`. Тег плавающий: перед deployment требуется зафиксировать выбранный image digest. Локальный smoke контейнер работал с `--network none`, fixture env и штатным CMD; проверил non-root, index, login, JSON 401 и 404 missing asset.

| Проверка                                        | Результат                                        |
| ----------------------------------------------- | ------------------------------------------------ |
| npm run lint                                    | PASS, все workspaces                             |
| npm run typecheck                               | PASS, все workspaces                             |
| npm run build                                   | PASS, все workspaces                             |
| npm run test -w client                          | 56/56 PASS                                       |
| npm run test -w server на свежей PostgreSQL     | 212/212 PASS                                     |
| Docker build                                    | PASS, обе npm ci стадии                          |
| Production Docker env/CMD/non-root/HTTP smoke   | PASS                                             |
| git diff --check                                | PASS                                             |
| Отдельный recovery suite                        | NOT RUN в этом запуске; outage logic не менялась |
| Production HTTPS, реальный hosting/reviewer SQL | NOT RUN, нет выбранного доступного окружения     |

Полный server suite использовал новый одноразовый локальный postgres:16-alpine с отдельной БД; контейнер и анонимный том удалены. Первый запуск с именем БД, отличным от требуемого test guard, безопасно отклонён; после исправления harness повтор PASS. HTTP-тесты первоначально получили sandbox EPERM на localhost; разрешённый повтор PASS. Первый Docker smoke завершил assertions, затем ошибся на inspect base tag (BuildKit не создаёт локальный image tag); digest взят из build log, неприменимый inspect удалён, повтор smoke PASS. Ошибки попыток не скрыты и не считаются успешными проверками.

Предупреждения: прежние jsdom getComputedStyle pseudo-elements, AntD use-client/chunk notices, ESLint contracts module warning и npm deprecated notices; проверки проходят, сообщения не подавлялись. У contracts отдельного test suite пока нет (скрипт выводит no tests yet); это не тестовое покрытие.

## Блокер и продолжение

Подробные источники, дата, результаты и ограничения: docs/HOSTING_ANALYSIS.md. Личный доступ к Helios после предоставления аккаунта проверен успешно. Для TODO-071 необходимы подтверждённый Node/Express runtime с публичным HTTPS, согласованный вариант и доказательство отдельного reviewer CRUD. Секреты в отчёт не добавлять.

По прямому условию пользователя при блокере дальнейшие задачи остановлены. Не выполнялись заказ ресурсов, deployment, изменение production ролей, отправка Moodle-сообщений и публикация форума. До TODO-073 план требует APPROVED BATCH-07 и разрешение deployment; до TODO-078/079 — промежуточную проверку TODO-073–077 и явное разрешение передачи/публикации. Финальные README/артефакты не подменялись вымышленной версией deployment.
