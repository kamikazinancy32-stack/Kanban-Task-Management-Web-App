# Kanban Task Management: FEM16 State Management & FEM17 HTTP & APIs

This Kanban Task Management application was first updated for **FEM16: State Management** and then extended for **FEM17: HTTP & APIs**. It is an existing Angular application: the UI, routes, forms, and NgRx feature have been retained while its data layer now uses a REST API: JSON Server on your machine during development, and the same mock API hosted on Render in production.

**Live demo:** [https://YOUR-SITE-NAME.netlify.app](https://YOUR-SITE-NAME.netlify.app) · **API:** [https://YOUR-API-NAME.onrender.com/boards](https://YOUR-API-NAME.onrender.com/boards)

## Project Overview

Organize work into boards, manage tasks, track progress, and move tasks through board-specific statuses. The application includes board summaries, task details, task creation and editing, priority filters, Settings, responsive layouts, and routed modal forms.

## FEM16: State Management

The application separates shared domain data from temporary UI and preference state:

| State approach                         | Responsibility                                                              |
| -------------------------------------- | --------------------------------------------------------------------------- |
| NgRx Store                             | Shared boards and tasks, selected board, loading status, and request errors |
| `BehaviorSubject` in `SettingsService` | Shared default-priority preference                                          |
| Component state                        | Short-lived form values, validation, modal visibility, and feedback         |

This hybrid approach keeps cross-route board/task data in one predictable source of truth, while avoiding the overhead of putting every presentation detail into the Store.

### NgRx architecture

The standalone NgRx feature is under `src/app/store/boards/`:

| File                      | Responsibility                                                                  |
| ------------------------- | ------------------------------------------------------------------------------- |
| `boards.actions.ts`       | Describes board/task load, CRUD, selection, and success/failure events          |
| `boards.reducer.ts`       | Applies immutable updates and tracks pending requests, loaded tasks, and errors |
| `boards.effects.ts`       | Performs asynchronous work through `BoardService` and `TaskService`             |
| `boards.selectors.ts`     | Selects boards/tasks, the selected board, loading/errors, and derived summaries |
| `boards.state.ts`         | Types and initializes the board feature state                                   |
| `boards.providers.ts`     | Registers the reducer, Effects, and NgRx runtime checks                         |
| `ensure-boards-loaded.ts` | Ensures board data is loaded before routed screens need it                      |

`app.config.ts` registers the feature providers and Store DevTools in every environment (full features in development, read-only `logOnly` in production; see [Inspect NgRx State](#inspect-ngrx-state)). Runtime immutability checks are enabled. Reducers return new state objects and arrays; they do not mutate existing state.

### `SettingsService` and `BehaviorSubject`

`SettingsService` owns the default-priority preference, not the board/task records. It stores the current preference in a `BehaviorSubject`, exposes a read-only observable via `asObservable()`, and provides a setter for updates. Components can observe the current preference and react to changes without copying board/task state into a second service-owned store.

## FEM17: HTTP & APIs

There was no backend configured in the project. FEM17 adds **JSON Server 0.17** as a mock REST API. It runs locally during development and is hosted as a separate Render web service in production (see [Deployment](#deployment)). It is useful for exercising real HTTP requests and NgRx Effects, but it is still a mock: it does not provide permanent server-side storage.

### HTTP configuration and API data

- `app.config.ts` registers Angular `HttpClient` with `provideHttpClient()` and the metadata interceptor.
- `src/environments/environment.ts` points development requests at `http://localhost:3000`.
- `src/environments/environment.production.ts` points production builds at the hosted Render API. Angular's `fileReplacements` swaps it in for `npm run build`.
- `src/app/data/api-config.ts` centralizes the `/boards` and `/tasks` endpoints.
- `apiMetadataInterceptor` adds the non-authentication header `X-Client-Application: kanban-task-management`. No token or authentication is assumed.
- `api/db.json` seeds the API with the existing three sample boards and their 18 tasks.
- Environment files are compiled into the browser bundle, so they only hold public values such as the API URL, never secrets.

JSON Server exposes:

| Method | Endpoint                  | Purpose                  |
| ------ | ------------------------- | ------------------------ |
| GET    | `/boards`                 | Load boards              |
| POST   | `/boards`                 | Create a board           |
| PUT    | `/boards/:id`             | Update a board           |
| DELETE | `/boards/:id`             | Delete a board           |
| GET    | `/tasks`                  | Load all task records    |
| GET    | `/tasks?boardId=:boardId` | Load tasks for one board |
| POST   | `/tasks`                  | Create a task            |
| PUT    | `/tasks/:id`              | Update a task            |
| DELETE | `/tasks/:id`              | Delete a task            |

Task IDs in the UI are scoped to a board, while JSON Server requires unique resource IDs. The API records therefore include a composite resource `id`, plus `boardId` and the existing board-scoped `taskId`. `TaskService` maps between API records and the application's existing `Task` model.

### Service layer

- `BoardService` makes typed `HttpClient` requests for board retrieval and create/update/delete operations. Board creation derives a unique slug from the submitted name and column names.
- `TaskService` loads task records and maps them to/from the existing task model. It supports task create/update/delete and deleting all tasks for a board. Task creation currently reads that board's tasks to choose the next board-scoped numeric ID; a real backend should allocate IDs to avoid concurrent-create races.
- `http-error-message.ts` converts transport and HTTP failures into concise user-facing messages without showing raw server details.

Components do not make HTTP requests directly. They dispatch actions and use selectors; the Effects call the services.

### FEM16 + FEM17 request flow

1. A component dispatches an action such as `addTask`.
2. The matching Effect calls `TaskService`, which uses Angular `HttpClient`.
3. JSON Server responds with a task record or an HTTP error.
4. The Effect dispatches `addTaskSuccess` or `addTaskFailure`.
5. The reducer immutably updates the board's tasks or the request error/loading state.
6. Selectors provide the latest state to the component, and the task list updates reactively.

Board loading fetches boards and task records together and groups tasks under their boards. The route-loading helper tracks loaded/in-flight data to avoid redundant requests and continues to guard routes that require board/task data. The board page has a **Delete board** button; it asks for confirmation, removes that board's tasks before deleting the board record, and returns to the board list. The task detail UI asks for confirmation before deleting a task. Both update the Store, so every view changes without a page reload.

The Store tracks pending operations and exposes loading and error selectors. Forms show operation errors and disable submit buttons while saving; after a successful save the task details open with a "Task created." or "Changes saved." message. Board-load failures display a retry action, also on a direct link to a board (the guard no longer reports a missing board when the API itself failed). No request timeout is set, so a slow first request (for example while the free Render API wakes up) keeps the loading message visible until it finishes, including on deep links that wait in a route guard. The interceptor header is metadata only; this mock API does not authenticate requests.

### FEM17 requirements: how they were met

| Requirement                   | What we did                                                                                                                                                                                                  |
| ----------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Set up HttpClient             | `provideHttpClient(withInterceptors([apiMetadataInterceptor]))` in `app.config.ts`. The interceptor adds an `X-Client-Application` header to every request.                                                  |
| Centralized API configuration | `apiBaseUrl` lives in the environment files, and `src/app/data/api-config.ts` builds every endpoint from it.                                                                                                 |
| Mock REST API                 | JSON Server 0.17 in `api/`, seeded from `api/db.json` with 3 boards and 18 tasks. Locally it runs with `npm run api`; in production it is hosted on Render.                                                  |
| Services for all HTTP calls   | `BoardService` and `TaskService` make typed GET, POST, PUT and DELETE requests and are injected with `inject()`. Components never use `HttpClient` directly.                                                 |
| Connect the API to NgRx       | Components dispatch actions, `BoardsEffects` call the services, and API results come back as `[Boards API]` / `[Tasks API]` success or failure actions handled by the reducer.                               |
| Load and display data         | Boards and their tasks load together. Selectors feed the views, which update without a page reload, and show empty or missing states ("No tasks", "Task not found", "This board could not be found").        |
| Create and update tasks       | The Add Task and Edit Task forms send the data to the API, update the Store, and show "Task created." or "Changes saved." on success, or a clear error message on failure.                                   |
| Delete with confirmation      | Deleting a task or a board asks for confirmation first. Deleting a board also removes its tasks, then returns to the board list.                                                                             |
| Error handling                | `getHttpErrorMessage` turns network and HTTP errors into user-friendly messages, and a failed load shows a Retry button (on direct links too).                                                               |
| Loading states                | The Store counts pending requests. Pages show "Loading…" and buttons show "Saving…" or "Deleting…". No request timeout is set, so a slow wake-up of the hosted API just keeps the loading message on screen. |
| Avoid redundant requests      | Loaded and in-flight data are tracked in the Store, and route guards reuse the data that is already loaded instead of fetching it again.                                                                     |
| Environment configuration     | `environment.ts` points to `http://localhost:3000` and `environment.production.ts` to the Render URL. `fileReplacements` in `angular.json` swaps them, and the files never hold secrets.                     |
| Deployment                    | The frontend is on Netlify (`netlify.toml` with Node 24 and an SPA redirect) and the API is on Render (root directory `api/`, with CORS allowing the custom header).                                         |
| Debugging with DevTools       | Redux DevTools runs with full features in development and read-only (`logOnly`) on the live site.                                                                                                            |
| Testing                       | 77 unit tests, including `HttpTestingController` tests for the services and tests for loading, error, success and delete flows.                                                                              |

## Run Locally

Use two terminals from the project directory.

Terminal 1 — start the API:

```bash
npm install
npm run api
```

The local API is available at `http://localhost:3000`.

Terminal 2 — start Angular:

```bash
npm start
```

Open `http://localhost:4200`. To use another frontend port, run `npm start -- --port 4300`.

Changes made through the local JSON Server are written to `api/db.json`. Pressing `s` in the JSON Server console saves a `db-<timestamp>.json` snapshot; these files are ignored by Git.

## Environments

| Environment | File                                         | API base URL                         | Used by                           |
| ----------- | -------------------------------------------- | ------------------------------------ | --------------------------------- |
| Development | `src/environments/environment.ts`            | `http://localhost:3000`              | `npm start` (`ng serve`)          |
| Production  | `src/environments/environment.production.ts` | `https://YOUR-API-NAME.onrender.com` | `npm run build` (Netlify deploys) |

Both files export the same `environment` object with an `apiBaseUrl` property; `src/app/data/api-config.ts` builds every endpoint from it.

## Deployment

The frontend and the mock API are deployed as two separate services from this repository.

| Part             | Host    | Source                | Settings                                                                                |
| ---------------- | ------- | --------------------- | --------------------------------------------------------------------------------------- |
| Angular frontend | Netlify | repository root       | `netlify.toml`: `npm run build`, publish `dist/kanban-task-management/browser`, Node 24 |
| Mock REST API    | Render  | `api/` root directory | Build `npm install`, start `npm start`, free web service                                |

- **Frontend:** [https://YOUR-SITE-NAME.netlify.app](https://YOUR-SITE-NAME.netlify.app)
- **API:** [https://YOUR-API-NAME.onrender.com/boards](https://YOUR-API-NAME.onrender.com/boards)

`netlify.toml` also redirects every path to `index.html` with status 200, so refreshing a route such as `/boards/roadmap` loads the app instead of returning a 404.

`api/` is a small standalone Node project: `server.js` starts JSON Server with its default middleware (logging and CORS), serves `api/db.json`, and listens on `process.env.PORT` (Render sets this) on host `0.0.0.0`. CORS preflight requests from the Netlify domain are allowed, including the custom `X-Client-Application` header. To run it the way Render does:

```bash
cd api
npm install
npm start
```

After the API is deployed, its Render URL must be set as `apiBaseUrl` in `environment.production.ts`; the frontend is then rebuilt and redeployed.

## Tests and Build

```bash
npx ng test --watch=false
npm run build
npx tsc --noEmit -p tsconfig.app.json
```

Service tests use Angular's `HttpTestingController` to verify typed HTTP operations and the metadata header. Component/route tests use test-only API providers rather than requiring JSON Server to run.

## Inspect NgRx State

Install/enable the Redux DevTools browser extension, open the app, then open the extension's panel in the browser developer tools.

| Where                        | Mode                        | What you can do                                                                                 |
| ---------------------------- | --------------------------- | ----------------------------------------------------------------------------------------------- |
| Development (`npm start`)    | Full features               | Inspect actions, state and diffs; jump/skip actions, time-travel, and dispatch actions manually |
| Live site (production build) | Read-only (`logOnly: true`) | Inspect actions, state and diffs; dispatching, skipping and time-travel are disabled            |

`app.config.ts` registers `provideStoreDevtools({ maxAge: 25, logOnly: !isDevMode(), autoPause: true, trace: false, traceLimit: 75, connectInZone: true })`. `autoPause` stops recording while the panel is closed, and `maxAge` keeps only the last 25 actions.

Action types name their source, so the log is easy to read: requests such as `[Tasks] Add Task`, API results such as `[Tasks API] Add Task Success` or `[Boards API] Load Boards Failure`, and the UI event `[Board Page] Select Board`.

Leaving DevTools on in production is safe for this project because the Store only holds mock sample boards and tasks, which the public API already returns to anyone. It holds no tokens, credentials or personal data, and `logOnly` prevents changing state from the extension. An app with sensitive state should leave DevTools off in production or sanitize the state and actions it exposes.

## Known Limitations

- JSON Server is a learning/mock API, not a durable production backend. It has no authentication; anyone with the URL can change the data.
- The hosted API runs on Render's free plan. It sleeps after about 15 minutes without traffic, so the first request afterwards can take around a minute while it wakes up; the app shows its loading state during that time.
- Render's free disk is not persistent. Changes made through the live app are lost when the service restarts or redeploys, and the data resets to `api/db.json`.
- Task ID allocation is a client-side read-then-create sequence and can race if multiple clients create tasks concurrently. A real API should assign task IDs.
- Board/task data and the default-priority preference are separate concerns: NgRx owns board/task data, while `SettingsService` owns the preference.

## FEM16 Learning Objectives

- Distinguish component-local state, service-based state, and shared global state.
- Explain the `BehaviorSubject`/observable pattern in `SettingsService`.
- Describe the roles of NgRx Actions, Effects, Reducers, Selectors, and Store.
- Follow data from a component action through HTTP and back to selector-driven UI.
- Preserve immutable state updates while integrating asynchronous APIs.
