# План реализации

Каждая задача — отдельная область изменений и самопроверка. Независимое ревью проводится по завершении пакета, а не каждой задачи. Выполнять последовательно; зависимости по умолчанию — все предыдущие задачи соответствующего этапа. TODO-001/002 обязательны до кода. Исследование площадок TODO-068–071 можно выполнить раньше, до реализации, если доступ к БД под вопросом. Номера ниже являются новым каноническим backlog, заменяющим прежние 60 задач.

| ID                            | Задача                          | Область                 | Критерий приёмки                                        |
| ----------------------------- | ------------------------------- | ----------------------- | ------------------------------------------------------- |
| [TODO-001](tasks/TODO-001.md) | Сверка исходного задания        | `docs`                  | Матрица требований без расхождений                      |
| [TODO-002](tasks/TODO-002.md) | Согласование архитектуры        | `docs`                  | Решения подтверждены или блокеры записаны               |
| [TODO-003](tasks/TODO-003.md) | Инициализация workspace         | `root`                  | npm ci работает; три workspace обнаружены               |
| [TODO-004](tasks/TODO-004.md) | TypeScript конфигурация         | `root`                  | typecheck проходит без any/ignore                       |
| [TODO-005](tasks/TODO-005.md) | Lint и форматирование           | `root`                  | lint и format check работают                            |
| [TODO-006](tasks/TODO-006.md) | Секреты и gitignore             | `root`                  | Нет действующих секретов                                |
| [TODO-007](tasks/TODO-007.md) | DTO Task                        | `contracts`             | Поля точно соответствуют PDF                            |
| [TODO-008](tasks/TODO-008.md) | DTO Author и Error              | `contracts`             | Оба приложения импортируют пакет                        |
| [TODO-009](tasks/TODO-009.md) | Конфигурация сервера            | `server/config`         | Невалидное окружение отклоняется без раскрытия секретов |
| [TODO-010](tasks/TODO-010.md) | Локальная PostgreSQL            | `compose`               | БД доступна; данные переживают restart                  |
| [TODO-011](tasks/TODO-011.md) | Тестовая PostgreSQL             | `compose`               | Тестовый URL не совпадает с рабочим                     |
| [TODO-012](tasks/TODO-012.md) | Пул соединений                  | `server/infrastructure` | Один пул, корректное закрытие                           |
| [TODO-013](tasks/TODO-013.md) | SQL миграция tasks              | `server/migrations`     | Схема применима к чистой БД                             |
| [TODO-014](tasks/TODO-014.md) | Runner миграций                 | `scripts/database`      | Повтор не меняет данные                                 |
| [TODO-015](tasks/TODO-015.md) | Модель TaskRow и mapper         | `server/tasks`          | Unit tests на дату и поля                               |
| [TODO-016](tasks/TODO-016.md) | Интерфейс repository            | `server/tasks`          | Нет HTTP зависимостей                                   |
| [TODO-017](tasks/TODO-017.md) | Repository create               | `server/tasks`          | Запись видна SQL клиенту                                |
| [TODO-018](tasks/TODO-018.md) | Repository list                 | `server/tasks`          | Чужие группы исключены; пустой массив                   |
| [TODO-019](tasks/TODO-019.md) | Repository get                  | `server/tasks`          | null при отсутствии                                     |
| [TODO-020](tasks/TODO-020.md) | Repository patch                | `server/tasks`          | false сохраняется, остальные поля не меняются           |
| [TODO-021](tasks/TODO-021.md) | Repository delete               | `server/tasks`          | true/false соответствует БД                             |
| [TODO-022](tasks/TODO-022.md) | Ошибки repository               | `server/shared`         | Отказ БД распознаётся; дефекты не скрыты                |
| [TODO-023](tasks/TODO-023.md) | AppError и ErrorCode            | `server/shared`         | Unit tests кодов                                        |
| [TODO-024](tasks/TODO-024.md) | Схема title/runId               | `server/tasks`          | Граничные тесты 0/1/200/201 и 64/65                     |
| [TODO-025](tasks/TODO-025.md) | Схемы POST/PATCH/UUID/query     | `server/tasks`          | Неверные типы и поля отклонены                          |
| [TODO-026](tasks/TODO-026.md) | TaskService create              | `server/tasks`          | Unit test с fake repository                             |
| [TODO-027](tasks/TODO-027.md) | TaskService read                | `server/tasks`          | 404 semantic error при отсутствии                       |
| [TODO-028](tasks/TODO-028.md) | TaskService update/delete       | `server/tasks`          | Unit tests успешных и отсутствующих записей             |
| [TODO-029](tasks/TODO-029.md) | Проверка Bearer                 | `server/auth`           | Unit tests missing/wrong/valid                          |
| [TODO-030](tasks/TODO-030.md) | Auth middleware                 | `server/auth`           | 401 при неверном токене                                 |
| [TODO-031](tasks/TODO-031.md) | Author module                   | `server/author`         | login/fullName не из body                               |
| [TODO-032](tasks/TODO-032.md) | Публичный login                 | `server/author`         | 200 без токена                                          |
| [TODO-033](tasks/TODO-033.md) | TaskController create/list      | `server/tasks`          | HTTP без SQL                                            |
| [TODO-034](tasks/TODO-034.md) | TaskController get/patch/delete | `server/tasks`          | 204 без тела                                            |
| [TODO-035](tasks/TODO-035.md) | TaskRouter                      | `server/tasks`          | Trailing slash работает                                 |
| [TODO-036](tasks/TODO-036.md) | Error middleware                | `server/shared`         | Нет stack trace, headersSent обработан                  |
| [TODO-037](tasks/TODO-037.md) | Логирование и security headers  | `server/shared`         | Authorization не логируется                             |
| [TODO-038](tasks/TODO-038.md) | Express app                     | `server/app.ts`         | Supertest без listen                                    |
| [TODO-039](tasks/TODO-039.md) | Composition root                | `server/bootstrap.ts`   | Зависимости создаются в одном месте                     |
| [TODO-040](tasks/TODO-040.md) | Lifecycle                       | `server/index.ts`       | Graceful shutdown                                       |
| [TODO-041](tasks/TODO-041.md) | Интеграция auth и author        | `server/tests`          | Статусы и content types точны                           |
| [TODO-042](tasks/TODO-042.md) | Интеграция POST и list          | `server/tests`          | SQL SELECT подтверждает POST                            |
| [TODO-043](tasks/TODO-043.md) | Интеграция GET/PATCH            | `server/tests`          | SQL подтверждает изменение                              |
| [TODO-044](tasks/TODO-044.md) | Интеграция DELETE               | `server/tests`          | 204 затем 404; SQL не находит строку                    |
| [TODO-045](tasks/TODO-045.md) | Внешние изменения БД            | `server/tests`          | Следующий GET отражает изменения                        |
| [TODO-046](tasks/TODO-046.md) | Отказ БД и restart              | `server/tests`          | 503 и сохранение данных                                 |
| [TODO-047](tasks/TODO-047.md) | Frontend bootstrap              | `client/app`            | Build и dev proxy работают                              |
| [TODO-048](tasks/TODO-048.md) | HTTP client                     | `client/shared/api`     | Unit tests всех веток                                   |
| [TODO-049](tasks/TODO-049.md) | Author API                      | `client/features/auth`  | Относительный URL, тип DTO                              |
| [TODO-050](tasks/TODO-050.md) | Auth state                      | `client/features/auth`  | Устаревший 401 не завершает новую сессию                |
| [TODO-051](tasks/TODO-051.md) | Экран входа                     | `client/features/auth`  | Токен не хранится в localStorage                        |
| [TODO-052](tasks/TODO-052.md) | Tasks API                       | `client/features/tasks` | Точные маршруты и типы                                  |
| [TODO-053](tasks/TODO-053.md) | useTasks чтение                 | `client/features/tasks` | Смена runId не применяет старый ответ                   |
| [TODO-054](tasks/TODO-054.md) | useTasks создание               | `client/features/tasks` | Нет автоматического retry POST                          |
| [TODO-055](tasks/TODO-055.md) | useTasks изменение              | `client/features/tasks` | Старый GET не перезаписывает мутацию                    |
| [TODO-056](tasks/TODO-056.md) | useTasks удаление               | `client/features/tasks` | Список актуален после успеха                            |
| [TODO-057](tasks/TODO-057.md) | RunIdInput                      | `client/features/tasks` | Нет запросов для невалидного ввода                      |
| [TODO-058](tasks/TODO-058.md) | TaskCreateForm                  | `client/features/tasks` | Очистка только после успеха                             |
| [TODO-059](tasks/TODO-059.md) | TaskItem и TaskList             | `client/features/tasks` | Нет fetch в UI                                          |
| [TODO-060](tasks/TODO-060.md) | TaskEditModal                   | `client/features/tasks` | Ошибки сохраняют ввод                                   |
| [TODO-061](tasks/TODO-061.md) | Подтверждение удаления          | `client/features/tasks` | Cancel не отправляет DELETE                             |
| [TODO-062](tasks/TODO-062.md) | Фильтры и статистика            | `client/features/tasks` | Нет дублирования state                                  |
| [TODO-063](tasks/TODO-063.md) | TasksScreen и App               | `client/app`            | Полный пользовательский сценарий                        |
| [TODO-064](tasks/TODO-064.md) | Frontend component tests        | `client/tests`          | Тесты пользовательских действий                         |
| [TODO-065](tasks/TODO-065.md) | Frontend race tests             | `client/tests`          | Устаревшие ответы игнорируются                          |
| [TODO-066](tasks/TODO-066.md) | Production static serving       | `server`                | API не возвращает HTML                                  |
| [TODO-067](tasks/TODO-067.md) | Docker production               | `root`                  | Образ запускается с env                                 |
| [TODO-068](tasks/TODO-068.md) | Анализ Timeweb                  | `docs`                  | Дата, источник, storage/connections                     |
| [TODO-069](tasks/TODO-069.md) | Анализ Supabase                 | `docs`                  | Дата, источник, storage/connections                     |
| [TODO-070](tasks/TODO-070.md) | Анализ Helios                   | `docs`                  | Фактический результат или блокер                        |
| [TODO-071](tasks/TODO-071.md) | Выбор площадки                  | `docs`                  | Согласованный выбор до deployment                       |
| [TODO-072](tasks/TODO-072.md) | Роли БД                         | `scripts/database`      | Проверить CRUD и запрет DDL reviewer                    |
| [TODO-073](tasks/TODO-073.md) | Deployment и HTTPS              | `scripts/deployment`    | Рабочий HTTPS, версия зафиксирована                     |
| [TODO-074](tasks/TODO-074.md) | Production smoke                | `docs`                  | Доказательства без секретов                             |
| [TODO-075](tasks/TODO-075.md) | Персональное дело               | `docs`                  | ownerLogin и runId manual подтверждены                  |
| [TODO-076](tasks/TODO-076.md) | README финализация              | `README.md`             | Чистый запуск по инструкции                             |
| [TODO-077](tasks/TODO-077.md) | Подготовка сдачи                | `docs`                  | Артефакты соответствуют deployment                      |
| [TODO-078](tasks/TODO-078.md) | Приватный доступ Moodle         | `docs`                  | Фактическое подтверждение отправки                      |
| [TODO-079](tasks/TODO-079.md) | Форум и финальная приёмка       | `docs`                  | Пользователь подтверждает публикацию                    |

## Контрольные точки

- После backend: реальная БД и полный HTTP-контракт.
- После frontend: полный CRUD и race tests.
- До deployment: подтверждённая площадка и независимый доступ.
- До сдачи: production smoke, ручное дело, README, приватная передача доступа.

## Пакеты ревью

| Пакет    | Задачи       |
| -------- | ------------ |
| BATCH-01 | TODO-001–010 |
| BATCH-02 | TODO-011–020 |
| BATCH-03 | TODO-021–030 |
| BATCH-04 | TODO-031–040 |
| BATCH-05 | TODO-041–050 |
| BATCH-06 | TODO-051–060 |
| BATCH-07 | TODO-061–072 |
| BATCH-08 | TODO-073–079 |

До TODO-073 требуется APPROVED для BATCH-07 и разрешение на deployment. До передачи доступа и публикации (TODO-078/079) требуется промежуточная проверка TODO-073–077 и явное разрешение пользователя. При блокере, риске потери данных, утечке секретов или изменении архитектуры остановиться досрочно. Следующий пакет начинать только после принятия предыдущего.
