# FEM16: State Management

This Kanban Task Management application was first updated for **FEM16: State Management** and then extended for **FEM17: HTTP & APIs**. It is an existing Angular application: the UI, routes, forms, and NgRx feature have been retained while its data layer now uses a local REST API.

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

`app.config.ts` registers the feature providers and enables Store DevTools only in development. Runtime immutability checks are enabled. Reducers return new state objects and arrays; they do not mutate existing state.

### `SettingsService` and `BehaviorSubject`

`SettingsService` owns the default-priority preference, not the board/task records. It stores the current preference in a `BehaviorSubject`, exposes a read-only observable via `asObservable()`, and provides a setter for updates. Components can observe the current preference and react to changes without copying board/task state into a second service-owned store.

## FEM17: HTTP & APIs

There was no backend configured in the project. FEM17 adds **JSON Server 0.17** as a local mock REST API. It is useful for exercising real HTTP requests and NgRx Effects, but it is not a deployed backend and does not provide permanent server-side storage.

### HTTP configuration and API data

- `app.config.ts` registers Angular `HttpClient` with `provideHttpClient()` and the metadata interceptor.
- `src/environments/environment.ts` points development requests at `http://localhost:3000`.
- `src/environments/environment.production.ts` intentionally has an empty API base URL; no public API URL is configured.
- `src/app/data/api-config.ts` centralizes the `/boards` and `/tasks` endpoints.
- `apiMetadataInterceptor` adds the non-authentication header `X-Client-Application: kanban-task-management`. No token or authentication is assumed.
- `db.json` seeds the local API with the existing three sample boards and their 18 tasks.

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

Board loading fetches boards and task records together and groups tasks under their boards. The route-loading helper tracks loaded/in-flight data to avoid redundant requests and continues to guard routes that require board/task data. Board deletion removes that board's tasks before deleting the board record. The task detail UI asks for confirmation before deleting a task.

The Store tracks pending operations and exposes loading and error selectors. Forms show operation errors and disable submit buttons while saving. Board-load failures display a retry action. The interceptor header is metadata only; this mock API does not authenticate requests.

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

Changes made through JSON Server are written to local `db.json`. The API is local-only; it is not hosted or deployed. A production deployment needs a real API and a configured production base URL.

## Tests and Build

```bash
npx ng test --watch=false
npm run build
npx tsc --noEmit -p tsconfig.app.json
```

Service tests use Angular's `HttpTestingController` to verify typed HTTP operations and the metadata header. Component/route tests use test-only API providers rather than requiring JSON Server to run.

## Inspect NgRx State

Run the app with `npm start`, install/enable the Redux DevTools browser extension, then open its developer-tools panel. In development, inspect dispatched actions, previous/current state, and transitions. Store DevTools are not registered in production mode.

## Known Limitations

- JSON Server is a local learning/test API, not a deployed or durable production backend.
- The production environment has no API base URL configured.
- Task ID allocation is a client-side read-then-create sequence and can race if multiple clients create tasks concurrently. A real API should assign task IDs.
- Board/task data and the default-priority preference are separate concerns: NgRx owns board/task data, while `SettingsService` owns the preference.

## FEM16 Learning Objectives

- Distinguish component-local state, service-based state, and shared global state.
- Explain the `BehaviorSubject`/observable pattern in `SettingsService`.
- Describe the roles of NgRx Actions, Effects, Reducers, Selectors, and Store.
- Follow data from a component action through HTTP and back to selector-driven UI.
- Preserve immutable state updates while integrating asynchronous APIs.
