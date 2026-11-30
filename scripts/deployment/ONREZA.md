# Публикация TodoApp на ONREZA

Статус: подготовка, приложение ещё не опубликовано. Пользователь прямо поручил публикацию на ONREZA; commit/push и платные действия не разрешены. Исходный HEAD: `342930aa036d0e9ee34d57fc4c96268425d48b7f`, изменения находятся в dirty-дереве. Нельзя публиковать старый HEAD из Git вместо текущих исходников.

## Настройки приложения

- Root: корень npm workspace (`.`), Node 24, Framework Express, результат PROCESS/Compute.
- Install: `npm ci`; Build: `npm run build`; Start: `npm start` (node server/dist/index.js).
- Клиент раздаётся Express из client/dist, отдельный static/Vite deployment не нужен.
- PORT назначает платформа, приложение читает его из окружения.
- Runtime env: NODE_ENV=production, DATABASE_SSL=true, DATABASE_URL только роли todo_app, подтверждённые MOODLE_LOGIN и MOODLE_FULL_NAME, отдельный криптографический API_TOKEN. PUBLIC_URL задаётся после получения HTTPS-адреса.
- Не загружать пароли мигратора/преподавателя в runtime или frontend. Не использовать VITE_* для секретов.

Официальные источники, проверено 2026-11-30: [Compute](https://docs.onreza.ru/compute/), [Build Settings](https://docs.onreza.ru/projects/build-settings/), [CLI](https://docs.onreza.ru/cli-api.html). CLI допускает публикацию локального Source без Git push; доступный способ проверяется после входа в аккаунт. Не угадывать ID проекта/Service/environment.

## Перед выпуском

Проверить бесплатный план и отсутствие платного extra usage; подтвердить точный runtime/env; завершить внешний TLS-login Supabase через реальный Session pooler. Moodle login/ФИО подтверждены пользователем: katyaritm / Парфенова Екатерина Михайловна; они не выводились из SSH-аккаунта. До готовности этих значений рабочий runtime не объявлять настроенным.

Панель ONREZA в текущем браузере показывает login с офертой. Вход/принятие условий выполняет пользователь. Секреты из локального .env.supabase.local не включать в source upload. Публикацию фиксировать только после успешного build/runtime и фактических HTTPS-проверок UI, /login/, защиты API и соединения с БД.
