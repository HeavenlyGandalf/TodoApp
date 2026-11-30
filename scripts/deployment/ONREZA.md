# Публикация TodoApp на ONREZA

Статус: BLOCKED на admission runtime. Проект и secrets настроены, dry-run PASS; активного deployment нет. Пользователь прямо поручил публикацию на ONREZA; commit/push отдельно разрешены пользователем, платные действия не разрешены. Исходный HEAD: `342930aa036d0e9ee34d57fc4c96268425d48b7f`, код зафиксирован и отправлен в main как `fd10e59c83720973f7545631e9d62d1222ddf362`.

## Настройки приложения

- Root: корень npm workspace (`.`), Node 24, Framework Express, результат PROCESS/Compute.
- Install: `npm ci`; Build: `npm run build && npm ci --omit=dev --workspace server --workspace @todo/contracts --include-workspace-root`; Start: `npm start` (node server/dist/index.js).
- Клиент раздаётся Express из client/dist, отдельный static/Vite deployment не нужен.
- PORT назначает платформа, приложение читает его из окружения.
- Runtime env: NODE_ENV=production, DATABASE_SSL=true, DATABASE_URL только роли todo_app, подтверждённые MOODLE_LOGIN и MOODLE_FULL_NAME, отдельный криптографический API_TOKEN. PUBLIC_URL задаётся после получения HTTPS-адреса.
- Не загружать пароли мигратора/преподавателя в runtime или frontend. Не использовать VITE_* для секретов.

Официальные источники, проверено 2026-11-30: [Compute](https://docs.onreza.ru/compute/), [Build Settings](https://docs.onreza.ru/projects/build-settings/), [CLI](https://docs.onreza.ru/cli-api.html). CLI допускает публикацию локального Source без Git push; доступный способ проверяется после входа в аккаунт. Не угадывать ID проекта/Service/environment.

## Перед выпуском

Проверить бесплатный план и отсутствие платного extra usage; подтвердить точный runtime/env; завершить внешний TLS-login Supabase через реальный Session pooler. Moodle login/ФИО подтверждены пользователем: katyaritm / Парфенова Екатерина Михайловна; они не выводились из SSH-аккаунта. До готовности этих значений рабочий runtime не объявлять настроенным.

Вход ONREZA и официальный CLI 0.54.1 авторизованы пользователем. Workspace katyalubit-lncc, план Hobby. Product `01a22e20-22a3-7ee6-8405-9eb22163f7e6`, application Service `01a22e20-22a3-7f09-ae1c-170476fc4da0`, Production environment `01a22e20-22a2-7299-af90-515a71ba28a4`. Секреты из локального .env.supabase.local не включать в source upload. Публикацию фиксировать только после успешного build/runtime и фактических HTTPS-проверок UI, /login/, защиты API и соединения с БД.

Dry-run выполнен на чистом git archive коммита fd10e59 с onreza.toml. COMPUTE/PROCESS, Node runtime, entry server/dist/index.js, HTTP readiness /login/. npm ci/build и повторный npm ci production-only PASS, audit 0 vulnerabilities. 1800 runtime files / 9456692 bytes; source bundle v2 BLAKE3 `ea98dd648418d1b9d6040db127290ce820e9270ca0dd31236ddc699b6f381596`. Это план артефакта, не deployment receipt.

Настроены только plain NODE_ENV, DATABASE_SSL и подтверждённые авторские поля. После отдельного явного согласия пользователя app DATABASE_URL и API_TOKEN сохранены как Secret через CLI stdin. Мигратор/reviewer credentials в runtime не передаются.

DNS direct Supabase уточнён: A отсутствует, AAAA существует; прежний ENOTFOUND был следствием IPv4-only lookup, а не доказательством отсутствующего project host. Нужно подтвердить возможность IPv6 из runtime либо использовать точный Session pooler endpoint из Supabase Dashboard.

Реальные deployment попытки с Node 24 и полным pin 24.22.3 получили `APPLICATION_RUNTIME_INVALID: invalid admitted Node version syntax`. Статусы failed/isActive=false/url=null. Текущее сохранённое Node setting — 24.22.3. Подробности и безопасный черновик обращения: docs/ONREZA_SUPPORT_DRAFT.md. Не считать рабочим deployment по одному dry-run или наличию проекта.
