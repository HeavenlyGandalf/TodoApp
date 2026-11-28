# TodoApp --- Architecture

## 1. Назначение документа

Документ определяет целевую архитектуру учебного приложения «Список дел: Express и база данных». Требования обязательны для исполнителя DeepSeek и независимого reviewer Codex. Оригинальное задание преподавателя имеет приоритет над данным документом. При противоречии необходимо остановить реализацию соответствующей части и согласовать решение.

## 2. Архитектурные решения

Приложение представляет собой модульный монолит с REST API и SPA. Backend организован по функциональным модулям с послойным разделением ответственности. Frontend использует облегчённую feature-based архитектуру. PostgreSQL --- единственный источник истины для задач.

Стек: Node.js 24 LTS (при условии поддержки площадкой), TypeScript strict, Express 5, PostgreSQL, pg, Zod, React 19, Vite, Ant Design, Fetch API, React Hooks, npm workspaces, Vitest, Supertest, React Testing Library, ESLint flat config, Prettier, Docker Compose.

Не использовать ORM, DI-контейнер, глобальный state manager, микросервисы, JWT, универсальный BaseRepository или дополнительные сущности без согласования. Версии зависимостей фиксировать lock-файлом.

``` mermaid
flowchart TD
  Browser[React SPA] -->|HTTPS REST JSON| Proxy[Reverse proxy]
  Proxy --> Express[Express application]
  Express --> Routes[Routes and middleware]
  Routes --> Controller[Controllers]
  Controller --> Service[Services]
  Service --> Repository[Repositories]
  Repository -->|Parameterized SQL| DB[(PostgreSQL)]
  Teacher[Teacher database client] -->|Restricted SQL access| DB
```

## 3. Структура репозитория

``` text
todo-app/
├── client/
│   ├── src/
│   │   ├── app/
│   │   ├── features/
│   │   ├── shared/
│   │   └── main.tsx
│   ├── tests/
│   ├── package.json
│   └── vite.config.ts
├── server/
│   ├── src/
│   │   ├── config/
│   │   ├── infrastructure/
│   │   ├── modules/
│   │   ├── shared/
│   │   ├── app.ts
│   │   ├── bootstrap.ts
│   │   └── index.ts
│   ├── migrations/
│   ├── tests/
│   └── package.json
├── packages/contracts/
│   ├── src/
│   └── package.json
├── scripts/
│   ├── database/
│   ├── deployment/
│   └── moodle/
├── docs/
│   ├── assignment.pdf
│   ├── SPECIFICATION.md
│   ├── ARCHITECTURE.md
│   ├── DECISIONS.md
│   ├── IMPLEMENTATION_PLAN.md
│   ├── PROGRESS.md
│   ├── REVIEW_RULES.md
│   ├── tasks/
│   └── reviews/
├── AGENTS.md
├── README.md
├── .env.example
├── .gitignore
├── .dockerignore
├── Dockerfile
├── docker-compose.yml
├── docker-compose.test.yml
├── tsconfig.base.json
├── package.json
└── package-lock.json
```

Workspaces: client, server, packages/contracts. Один lock-файл. Пустые каталоги заранее создавать необязательно. Имена файлов являются целевой структурой, а не требованием создавать пустые абстракции.

## 4. Backend

### 4.1. Структура

``` text
server/src/
├── config/
│   ├── env.ts
│   ├── env.schema.ts
│   └── config.types.ts
├── infrastructure/
│   ├── database/createPool.ts
│   └── logger/logger.ts
├── modules/
│   ├── auth/
│   │   ├── auth.middleware.ts
│   │   └── tokenValidator.ts
│   ├── author/
│   │   ├── author.routes.ts
│   │   ├── author.controller.ts
│   │   └── author.service.ts
│   └── tasks/
│       ├── task.routes.ts
│       ├── task.controller.ts
│       ├── task.service.ts
│       ├── task.repository.ts
│       ├── task.mapper.ts
│       ├── task.schemas.ts
│       └── task.types.ts
├── shared/
│   ├── errors/AppError.ts
│   ├── errors/ErrorCode.ts
│   └── middleware/
│       ├── error.middleware.ts
│       ├── notFound.middleware.ts
│       └── requestLogger.middleware.ts
├── app.ts
├── bootstrap.ts
└── index.ts
```

### 4.2. Границы слоёв

  ----------------------------------------------------------------------------------------------------------------
  Слой                    Ответственность                                  Запрещено
  ----------------------- ------------------------------------------------ ---------------------------------------
  Routes                  Регистрация HTTP-методов и middleware            SQL, бизнес-логика

  Controller              Валидация входа, вызов сервиса, HTTP-ответ       SQL, генерация серверных полей

  Service                 Бизнес-инварианты, координация операций          Express Request/Response, SQL

  Repository              Параметризованный SQL, преобразование строк БД   HTTP-статусы, авторизация

  Mapper                  Чистое преобразование моделей                    I/O, бизнес-логика

  Infrastructure          Пул соединений, логирование                      Зависимости от функциональных модулей
  ----------------------------------------------------------------------------------------------------------------

Зависимости направлены Routes → Controller → Service → Repository → Infrastructure. Service зависит от интерфейса репозитория. Обратные и циклические зависимости запрещены. Общие модули не импортируют функциональные модули. Межмодульное взаимодействие организуется через публичные интерфейсы и composition root.

### 4.3. Composition Root

`bootstrap.ts` создаёт зависимости и передаёт их через конструкторы. `app.ts` создаёт Express-приложение и регистрирует middleware и маршруты. `index.ts` загружает конфигурацию, запускает сервер и управляет завершением процесса.

``` typescript
export function bootstrap(config: AppConfig) {
  const pool = createPool(config.database)
  const repository = new PostgresTaskRepository(pool)
  const service = new TaskService(repository, config.author.login)
  const taskController = new TaskController(service)
  const authorController = new AuthorController(new AuthorService(config.author))
  const authMiddleware = createAuthMiddleware(config.apiToken)
  const app = createApp({ taskController, authorController, authMiddleware })
  return { app, pool }
}
```

Пример иллюстрирует связывание зависимостей, не является готовой реализацией. Импорт app.ts не открывает порт и не создаёт соединения. Один пул на экземпляр приложения. При SIGTERM/SIGINT прекратить приём запросов, дождаться завершения активных операций в пределах таймаута и закрыть пул.

### 4.4. Repository

``` typescript
interface TaskRepository {
  create(task: Task): Promise<Task>
  findAll(ownerLogin: string, runId: string): Promise<Task[]>
  findById(ownerLogin: string, id: string): Promise<Task | null>
  update(ownerLogin: string, id: string, data: UpdateTaskRequest): Promise<Task | null>
  delete(ownerLogin: string, id: string): Promise<boolean>
}
```

PostgresTaskRepository реализует этот интерфейс через pg.Pool. Все пользовательские значения передаются параметрами SQL. Все операции над существующими задачами ограничиваются owner_login; список дополнительно фильтруется по run_id согласно HTTP-контракту. Сортировка детерминированная: created_at, id. INSERT и UPDATE используют RETURNING. DELETE проверяет rowCount. Не хранить копию таблицы в памяти. Не использовать предварительный SELECT там, где результат UPDATE/DELETE достаточен.

### 4.5. Service

TaskService получает репозиторий и логин автора через конструктор. При создании задачи генерирует UUID, createdAt, ownerLogin и done=false. Клиент не управляет серверными полями. При отсутствии задачи формирует ошибку NOT_FOUND. При PATCH сохраняет неизменяемые поля и обновляет только переданные значения. Значение false является полноценным значением, а не отсутствующим полем.

### 4.6. Controller и Routes

Controller валидирует параметры, query и body через Zod, передаёт типизированные данные сервису и формирует ответ. Express 5 обрабатывает отклонённые Promise асинхронных обработчиков через error middleware. Методы контроллеров должны сохранять контекст this при регистрации.

``` typescript
create = async (req: Request, res: Response): Promise<void> => {
  const input = createTaskSchema.parse(req.body)
  const task = await this.taskService.create(input)
  res.status(201).json(task)
}
```

## 5. HTTP-контракт

Следующая таблица основана на ранее согласованном плане. До реализации TODO-002 необходимо сверить её с оригинальным PDF; любые расхождения исправить в SPECIFICATION.md и настоящем документе.

  Метод    Маршрут                    Успех            Авторизация
  -------- -------------------------- ---------------- -------------
  GET      /login/                    200 text/plain   Нет
  GET      /api/author/               200 JSON         Bearer
  POST     /api/tasks/                201 JSON         Bearer
  GET      /api/tasks/?runId=…        200 JSON array   Bearer
  GET      /api/tasks/:id/            200 JSON         Bearer
  PATCH    /api/tasks/:id/            200 JSON         Bearer
  DELETE   /api/tasks/:id/            204 без тела     Bearer

Публичный login возвращает логин Moodle. Author возвращает login и fullName. Не изменять названия полей, форматы ответов и статусы без сверки с заданием. Не оборачивать ответы в дополнительные data-объекты без требования контракта.

### 5.1. Валидация

-   title: строка, trim, 1--200 символов; согласовать подсчёт Unicode с PostgreSQL.
-   runId: строка 1--64 символа, ASCII буквы, цифры, подчёркивание, дефис.
-   id: UUID.
-   done: строго boolean, без coercion.
-   POST: только title и runId.
-   PATCH: непустой объект, только title и/или done.
-   Неизвестные поля POST/PATCH отклоняются с 400.
-   Backend выполняет валидацию независимо от frontend.

### 5.2. Middleware

Порядок регистрации: request logger → security headers → публичные маршруты → Bearer authentication для /api → JSON parser → API routes → API 404 → static frontend → SPA fallback → общий 404 → error middleware.

Авторизация выполняется до JSON parser для защищённых маршрутов. Ограничение тела запроса (предлагается 16 КБ) должно возвращать корректную ошибку 413. SPA fallback не должен перехватывать API или login.

## 6. Обработка ошибок

Использовать AppError с семантическим ErrorCode. Сервис не формирует HTTP-ответ. Error middleware централизованно преобразует ошибки.

  Причина                              Статус
  ---------------------------------- --------
  Некорректный ввод / JSON                400
  Неверный или отсутствующий токен        401
  Отсутствующая задача                    404
  Превышение размера тела                 413
  Временная недоступность БД              503
  Неожиданная ошибка / дефект SQL         500

Не преобразовывать любую ошибку PostgreSQL в 503: различать недоступность и программные ошибки. Формат ошибки установлен PDF: {"error":"message"}. Не раскрывать stack trace, SQL, токены, параметры подключения. Не отправлять повторный ответ, если headersSent.

## 7. PostgreSQL

### 7.1. Модель данных

``` sql
CREATE TABLE tasks (
    id UUID PRIMARY KEY,
    owner_login VARCHAR(255) NOT NULL,
    title VARCHAR(200) NOT NULL,
    done BOOLEAN NOT NULL DEFAULT FALSE,
    run_id VARCHAR(64) NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT tasks_title_check
        CHECK (char_length(btrim(title)) BETWEEN 1 AND 200),
    CONSTRAINT tasks_run_id_check
        CHECK (run_id ~ '^[A-Za-z0-9_-]{1,64}$')
);
CREATE INDEX idx_tasks_owner_run ON tasks (owner_login, run_id);
```

Схема предварительная до сверки PDF. Не добавлять users, sessions, tokens, categories или projects. Автор один, runId --- строковый идентификатор группы задач. SQL-ограничения должны быть согласованы с правилами API; отдельно проверить пробельные Unicode-символы.

  API          PostgreSQL
  ------------ -------------
  id           id
  ownerLogin   owner_login
  title        title
  done         done
  runId        run_id
  createdAt    created_at

TaskRow использует snake_case и Date для created_at. Mapper преобразует дату в UTC ISO 8601. Публичная модель не зависит от pg.

### 7.2. Миграции и подключения

Миграции --- версионированные SQL-файлы, применяемые отдельной командой. Хранить историю применённых миграций, выполнять их транзакционно, где возможно. Повторный запуск не изменяет уже применённые миграции. Не использовать автоматический DROP/CREATE при старте приложения.

Пул соединений создаётся один раз, имеет ограничение размера и таймауты. TLS настраивается по требованиям площадки; проверку сертификатов не отключать без согласования. Локальные данные хранятся в Docker volume. Тестовая БД отделена от рабочей.

### 7.3. Конкурентные изменения

PATCH выполняется атомарным UPDATE только переданных столбцов. Не использовать read-modify-write всей записи. Имена столбцов определяются сервером, значения параметризуются. Для одиночных SQL-операций отдельная транзакция обычно не нужна. Независимые изменения преподавателя должны быть видны при следующем GET без перезапуска приложения.

## 8. Общий пакет contracts

``` text
packages/contracts/src/
├── task.ts
├── author.ts
├── error.ts
└── index.ts
```

``` typescript
export interface Task {
  id: string
  ownerLogin: string
  title: string
  done: boolean
  runId: string
  createdAt: string
}
export interface CreateTaskRequest {
  title: string
  runId: string
}
export interface UpdateTaskRequest {
  title?: string
  done?: boolean
}
export interface Author {
  login: string
  fullName: string
}
export interface ApiErrorResponse {
  error: string
}
```

Пакет @todo/contracts содержит только публичные DTO и типы. Не импортирует React, Express, pg, конфигурацию приложения. Не содержит секретов и внутренней модели БД. Использовать import type. Настроить сборку деклараций и порядок сборки workspaces. TypeScript-типы не заменяют runtime-валидацию.

## 9. Frontend

### 9.1. Структура

``` text
client/src/
├── app/
│   ├── App.tsx
│   └── AppProviders.tsx
├── features/
│   ├── auth/
│   │   ├── api/authorApi.ts
│   │   ├── model/
│   │   │   ├── AuthContext.ts
│   │   │   ├── AuthProvider.tsx
│   │   │   └── useAuth.ts
│   │   └── ui/
│   │       ├── AuthScreen.tsx
│   │       └── AuthForm.tsx
│   └── tasks/
│       ├── api/tasksApi.ts
│       ├── model/
│       │   ├── useTasks.ts
│       │   ├── tasks.types.ts
│       │   └── tasks.utils.ts
│       ├── validation/taskValidation.ts
│       └── ui/
│           ├── TasksScreen.tsx
│           ├── TaskList.tsx
│           ├── TaskItem.tsx
│           ├── TaskCreateForm.tsx
│           ├── TaskEditModal.tsx
│           ├── TaskFilters.tsx
│           ├── TaskStatistics.tsx
│           └── RunIdInput.tsx
├── shared/
│   ├── api/
│   │   ├── apiClient.ts
│   │   └── ApiError.ts
│   ├── ui/
│   │   ├── AppHeader.tsx
│   │   ├── AppLayout.tsx
│   │   └── ErrorState.tsx
│   ├── styles/global.css
│   └── utils/formatDate.ts
└── main.tsx
```

### 9.2. Правила зависимостей

app → features → shared. Внутри feature: UI → model → API → shared HTTP client. UI может использовать собственные чистые функции валидации. Shared не импортирует features или app. Features не импортируют внутренности соседних features. App передаёт token, author и callback завершения сессии через props или согласованный интерфейс. Backend не импортируется из frontend.

### 9.3. Компоненты

AppProviders настраивает Ant Design и AuthProvider. App выбирает AuthScreen или TasksScreen. AuthScreen и TasksScreen координируют пользовательские сценарии. TaskList, TaskItem, TaskFilters, TaskStatistics --- преимущественно презентационные компоненты, получают данные и callbacks. TaskCreateForm и TaskEditModal управляют локальным состоянием форм. Не выполнять fetch непосредственно в UI-компонентах.

### 9.4. Авторизация

AuthProvider/useAuth владеют token, author, isAuthenticating и error. Login вызывает GET /api/author/ с введённым токеном. Успех открывает основной экран. Logout очищает состояние и отменяет связанные запросы. Токен хранится в памяти, не в localStorage, URL или VITE\_\* переменных. Перезагрузка требует повторного ввода. Ответ 401 завершает только соответствующую актуальную сессию; устаревший ответ не должен завершать новую сессию. Не реализовывать автоматическое обновление токена.

### 9.5. Состояние задач

useTasks владеет списком, активным runId, состоянием загрузки, ошибкой и состояниями выполняемых мутаций. Начальный runId --- manual. Отдельно хранить черновик runId в поле ввода, чтобы не отправлять запрос на каждый невалидный символ. Фильтры all/active/completed и счётчики вычисляются из актуального массива. Не дублировать производные данные в state.

При создании, обновлении и удалении использовать подтверждённый сервером результат и синхронизировать список. Не очищать форму при ошибке. Блокировать повторные операции над одной задачей. Не использовать оптимистические изменения без механизма отката. Ручное обновление должно получать актуальные данные БД.

### 9.6. Асинхронность

Для GET использовать AbortController и идентификатор поколения запроса. При смене runId, logout и unmount отменять устаревшие чтения. Проверять принадлежность результата текущей сессии и runId перед изменением state. AbortError не отображать как пользовательскую ошибку. Отмена HTTP-мутации не гарантирует отмену SQL-операции: после неопределённого результата перечитать данные. Не повторять POST автоматически. Не допускать перезаписи свежего списка устаревшим GET после мутации.

### 9.7. HTTP client

apiClient отвечает за fetch, Authorization, JSON, AbortSignal, обработку статусов и сетевых ошибок. Использует относительные URL. Не хранит глобальный изменяемый токен. Ответ 204 не разбирается как JSON. ApiError содержит статус и безопасное сообщение. API-сервисы определяют конкретные маршруты и типы, query формируется через URLSearchParams. UI не знает деталей HTTP-контракта.

### 9.8. Пользовательские состояния

Обязательны loading, empty, success, error. При ошибке создания или редактирования сохранять ввод. Удаление требует подтверждения. При 404 синхронизировать список, при 503 сообщать о недоступности сервиса, при 401 завершать актуальную сессию. Использовать доступные подписи элементов управления и адаптивный layout. Стили --- CSS Modules и общие CSS-переменные, без дублирования компонентов Ant Design.

## 10. Сквозной сценарий создания задачи

``` mermaid
sequenceDiagram
  participant U as User
  participant UI as TaskCreateForm
  participant H as useTasks
  participant A as tasksApi
  participant C as Express Controller
  participant S as TaskService
  participant R as Repository
  participant DB as PostgreSQL
  U->>UI: Submit title
  UI->>H: createTask(title)
  H->>A: POST title, runId
  A->>C: HTTPS + Bearer
  C->>C: Validate input
  C->>S: create(input)
  S->>R: create(task with server fields)
  R->>DB: INSERT RETURNING
  DB-->>R: Task row
  R-->>S: Task DTO
  S-->>C: Task DTO
  C-->>A: 201 JSON
  A-->>H: Task
  H-->>UI: Synchronize list and reset form
```

## 11. Конфигурация и безопасность

Конфигурация считывается один раз на старте через валидируемый loadConfig. Остальные модули получают необходимые значения через зависимости. Пример переменных: NODE_ENV, PORT, MOODLE_LOGIN, MOODLE_FULL_NAME, API_TOKEN, DATABASE_URL, DATABASE_SSL, PUBLIC_URL. Boolean преобразовывать явно, а не через Boolean(string).

Bearer-токен генерируется криптографически стойким генератором (32 байта). Сравнение выполняется безопасно с учётом различной длины. Не логировать Authorization, пароли, DATABASE_URL и Moodle-токены. Не включать секреты в frontend bundle, Docker image, Git, отчёты и скриншоты. .env.example содержит только placeholders.

Разделить роли мигратора, приложения и преподавателя. Приложению и преподавателю предоставлять только необходимые CRUD-права на учебную таблицу, без DDL и административных привилегий. Проверять унаследованные права PUBLIC. Внешний доступ к БД ограничивать доступными средствами площадки и TLS. Не передавать преподавателю основной аккаунт. Секреты отправлять только личным сообщением после подтверждения получателя. Moodle REST-скрипты изолированы от runtime приложения.

## 12. Тестирование

  -----------------------------------------------------------------------------------------------
  Уровень                             Что проверять
  ----------------------------------- -----------------------------------------------------------
  Unit                                Zod schemas, mapper, чистые функции, сервисы

  Backend integration                 HTTP-контракт, авторизация, CRUD с реальной PostgreSQL

  Database integration                Независимые SQL INSERT/UPDATE/DELETE и их отражение в API

  Frontend component                  Формы, состояния загрузки, ошибки, действия пользователя

  Smoke                               Production build, HTTPS, UI и API
  -----------------------------------------------------------------------------------------------

Интеграционные тесты не подменяют PostgreSQL моками. Использовать отдельную тестовую БД с защитой от production URL. Проверять границы длины, Unicode, false, неизвестные поля, отсутствие записей, фильтрацию, конкурентный PATCH, сохранение после перезапуска, отказ БД и восстановление. Frontend-тесты проверяют смену runId, logout во время запроса и устаревшие ответы. Не удалять чужие тестовые или рабочие записи; использовать уникальные runId.

## 13. Развёртывание

Development: Vite dev server проксирует /api и /login/ в Express; PostgreSQL запускается отдельно в Docker Compose. Production: frontend собирается в статические файлы и раздаётся Express, API и UI имеют общий origin. Reverse proxy или площадка обеспечивает HTTPS. API не кешируется, SPA fallback исключает API и login. Dockerfile multi-stage, npm ci, непривилегированный runtime, секреты только через окружение. Миграции запускаются отдельным шагом перед запуском новой версии.

Площадка пока не выбрана. Сравнить Timeweb Cloud, Supabase и факультетский Helios, включая реальный доступ преподавателя к SQL. Не считать доступность или тарифы подтверждёнными без проверки. Не использовать корпоративную инфраструктуру без разрешения.

## 14. Правила реализации и ревью

-   Выполнять только текущую задачу из docs/tasks.
-   Не менять архитектуру и публичный контракт без согласования.
-   Не добавлять зависимости и абстракции без необходимости.
-   Не использовать any, ts-ignore, отключение тестов как способ обхода ошибок.
-   Не изменять чужие незакоммиченные файлы.
-   Не выполнять commit/push до независимого пакетного review и разрешения.
-   Проверять npm run lint, npm run typecheck, npm run test, npm run build в применимой части.
-   Фиксировать фактические результаты и непроверенные критерии.
-   Codex проверяет исходный diff, включая новые файлы, а не только отчёт DeepSeek.
-   BLOCKER/MAJOR препятствуют приёмке. После двух неуспешных циклов исправлений остановиться и согласовать дальнейшие действия.

## 15. Архитектурный checklist

-   [ ] SQL существует только в persistence-слое и миграциях/служебных SQL-скриптах.
-   [ ] Service не зависит от Express.
-   [ ] Зависимости создаются в composition root.
-   [ ] Нет циклических импортов.
-   [ ] DTO отделены от модели БД.
-   [ ] PostgreSQL --- единственный источник истины.
-   [ ] PATCH не перезаписывает непереданные поля.
-   [ ] UI не выполняет HTTP-запросы напрямую.
-   [ ] Производное состояние не дублируется.
-   [ ] Устаревшие асинхронные ответы не изменяют актуальный state.
-   [ ] Секреты отсутствуют в исходниках и логах.
-   [ ] Тесты используют изолированную БД.
-   [ ] Production доступен по HTTPS.
-   [ ] HTTP-контракт сверён с оригинальным PDF.

## 16. Статус решений

Документ описывает целевую, а не фактически реализованную архитектуру. Модульная структура, общий пакет contracts, ручной DI, выбор React Hooks вместо MobX, отсутствие ORM и предложенный стек --- проектные решения, не требования преподавателя. Они подлежат согласованию до реализации. Предыдущий backlog необходимо синхронизировать с новой структурой каталогов и третьим workspace. Оригинальный PDF повторно проверен при подготовке комплекта документации. TODO-002 фиксирует подтверждение контракта исполнителем. Доступность Moodle REST API, Helios и других площадок не подтверждена.
