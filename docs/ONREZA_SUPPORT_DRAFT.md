> Исторический черновик, НЕ ОТПРАВЛЯТЬ: admission исправлен selector NODE_24 и полной сборкой Node 24.22.3. Deployment LIVE; актуальный незакрытый вопрос — PostgreSQL connection, см. PROGRESS.md.

# Черновик обращения в поддержку ONREZA

Черновик подготовлен для пользователя; автоматически не отправлялся. Значения env, токены и connection strings исключены.

## Текст

Не удаётся опубликовать Express/Node приложение через официальный nrz CLI: admission возвращает `APPLICATION_RUNTIME_INVALID: invalid admitted Node version syntax` до загрузки артефакта и запуска процесса.

- Дата: 2026-11-30.
- CLI: @onreza/nrz 0.54.1, актуальный npm latest; macOS arm64.
- Workspace: katyalubit-lncc, Hobby.
- Product: 01a22e20-22a3-7ee6-8405-9eb22163f7e6 (todoapp).
- Service: 01a22e20-22a3-7f09-ae1c-170476fc4da0 (application), Source CLI.
- Production environment: 01a22e20-22a2-7299-af90-515a71ba28a4.
- Framework preset Express, root ., package manager npm.
- Изначально Node version=24, затем явно задано 24.22.3 через projects update; projects info подтверждает сохранённое значение.
- Сборка `npm run build && npm ci --omit=dev --workspace server --workspace @todo/contracts --include-workspace-root` проходит; npm audit 0 vulnerabilities.
- Dry-run PROCESS проходит: applicationRuntime.family=NODE, entry=server/dist/index.js, 1800 runtime-файлов, readiness HTTP /login/.
- Failed deployment IDs: 01a22e25-eead-7e51-a929-9f85a7ea20ef и 01a22e26-9c59-7017-ae7a-3f96d01105e4. Оба failed/isActive=false, без URL, активного production deployment нет.

Команда с опущенными секретами (они настроены отдельными Secret env):

```sh
nrz deploy <snapshot-directory>   --project-id 01a22e20-22a3-7ee6-8405-9eb22163f7e6   --service-id 01a22e20-22a3-7f09-ae1c-170476fc4da0   --prod --skip-build --skip-install --compute process   --health-check-path /login/ --verify --wait-timeout 120 --no-log-upload
```

Вывод:

```text
Admitting deployment...
APPLICATION_RUNTIME_INVALID: invalid admitted Node version syntax
```

Просьба проверить каноническое Node compiler/runtime version в admission/runner context для этих deployment IDs и совместимость с CLI 0.54.1. Какую точно настройку нужно изменить либо какое исправление CLI/платформы требуется? Полные env values для воспроизведения этой ошибки не нужны: отказ возникает до исполнения приложения.
