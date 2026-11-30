# Отчёт для Codex: BATCH-07 и BATCH-08

Исходный Git HEAD: 342930aa036d0e9ee34d57fc4c96268425d48b7f. При текущем продолжении: a3cf139868406eea0c688d8e5a5f1fdab9b481ea. Пользователь разрешил все существующие оставшиеся задачи, deployment ONREZA, роли Supabase, commit/push и передачу только app DATABASE_URL/API_TOKEN в ONREZA Secret. TODO-080 отсутствует, не создавалась. Чужие untracked/backups сохранены.

## Текущее состояние

| Задачи | Статус и доказательства |
| --- | --- |
| TODO-061–067 | SELF_CHECKED: UI CRUD, derived filters/counts, race tests, server static, Docker |
| TODO-068–070 | SELF_CHECKED: Timeweb/Supabase/Helios исследованы; личный SSH/SQL Helios проверен |
| TODO-071 | Площадка ONREZA Hobby + Supabase Free выбрана; финальный production CRUD ещё требуется |
| TODO-072 | Роли/миграция/RLS проверены; внешний login всех трёх ролей через предоставленный пользователем Session pooler PASS, read-only SELECT tasks PASS |
| TODO-073 | Первый deployment LIVE, HTTPS доступен; второй 01a22e3b-76d6-7a18-ab38-41fa31e81f99 с pooler/CA LIVE, tasks GET 200 [] |
| TODO-074 | Частично: /login 200 katyaritm, author 401 без токена/200 с токеном; первый tasks GET 503, после обновления tasks GET 200 [], полный UI smoke ещё требуется |
| TODO-075 | Не выполнено: персональное дело должно быть создано через UI, seed не применялся |
| TODO-076 | README 300–450 слов основной прозы + таблицы/команды обновлён; финальная production проверка ожидается |
| TODO-077 | Source/code commit fd10e59 опубликован в GitHub; финальный deployment включает публичный CA и settings, нужно зафиксировать соответствующий commit |
| TODO-078 | Черновик приватной передачи готов, фактической отправки нет; получатель Moodle не задан |
| TODO-079 | Одна тема и таблица 10 баллов подготовлены в docs/SUBMISSION_DRAFT.md, не опубликованы |

## Проверки и ограничения

Последняя полная проверка кода: lint/typecheck/build PASS, frontend 56 PASS, server 212 PASS на disposable PostgreSQL; роли отдельно 3 PASS на PostgreSQL17. Новые правки относятся к документации и runtime-конфигурации, новых зависимостей нет. Сертификат публичный из официального Supabase Dashboard URL; NODE_EXTRA_CA_CERTS сохраняет проверку цепочки и hostname. Первоначальный TLS отказ без CA подтверждён. pg_stat_ssl показывает отдельный upstream pooler→DB без TLS; клиентское TLS не равно upstream TLS.

Независимое APPROVED не присвоено. READY_FOR_REVIEW всему пакету не присвоен из-за незакрытой production-приёмки и сдачи. Полный журнал: docs/PROGRESS.md. Кодовые коммиты fd10e59, 9e8ea20, a3cf139 уже отправлены в origin/main через обычный SSH fast-forward; HTTPS remote не менялся.
