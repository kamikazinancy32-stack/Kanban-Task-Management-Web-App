# Kanban Task Management

A task management application built with **Angular 22**. Organize work into boards, manage tasks, track progress, and move tasks through custom statuses.

This project was updated for **FEM16: State Management**. Board and task state now flows through NgRx, while a `BehaviorSubject` demonstrates service-based state for the default priority preference.

## Features

- Boards overview with task counts and progress summaries.
- Board columns and task cards with priority, due date, and subtask information.
- Create boards and tasks, edit tasks, and delete tasks.
- Filter tasks by priority; save a default priority in Settings.
- Task details and forms displayed as routed modals.
- Responsive layout, sidebar navigation, not-found handling, and unsaved-change protection.

## FEM16 State Management Upgrade

The app's board and task screens use the NgRx Store as their UI-facing state source. This separates user intent, data operations, state updates, and state selection.

### Key changes

- **Store:** central state for boards, tasks, the selected board, loading status, and errors.
- **Actions:** describe loading, creating boards, adding/updating/deleting tasks, selecting a board, and success/failure outcomes.
- **Reducers:** apply immutable state transitions.
- **Effects:** call the existing `BoardService` adapter and dispatch success or failure actions.
- **Selectors:** provide boards, tasks, selected-board data, task counts, loading/error status, and board summaries.
- **BehaviorSubject:** `SettingsService` shares the default priority filter through an observable.
- **DevTools and runtime checks:** Redux DevTools are enabled in development; NgRx immutability checks are enabled.

### State ownership

| Approach          | Responsibility                                                  |
| ----------------- | --------------------------------------------------------------- |
| NgRx Store        | Shared board/task data, selected board, loading and error state |
| `BehaviorSubject` | Shared default priority preference in `SettingsService`         |
| Component state   | Temporary form values, validation, modal/presentation state     |

This hybrid keeps cross-route domain data centralized while leaving short-lived UI state close to the component that owns it.

### NgRx data flow

1. A component dispatches an action describing an event.
2. An Effect performs the data operation through `BoardService`.
3. The Effect dispatches a success or failure action.
4. The reducer updates the Store immutably.
5. Selectors derive the data components need.
6. Components react to selector values and render the updated state.

#### Example: adding a task

When the Add Task form is submitted, `AddTask.save()` dispatches `addTask` with the board ID and form value. The `addTask$` effect calls `BoardService.addTask()` and emits `addTaskSuccess` or `addTaskFailure`. On success, the reducer adds the task to the matching board. The form reacts to the success action and navigates to the new task details; `BoardDetail` reads the updated board/tasks selectors and displays the card in the status column matching its task.

## NgRx Feature Structure

```text
src/app/store/boards/
├── boards.actions.ts
├── boards.effects.ts
├── boards.providers.ts
├── boards.reducer.spec.ts
├── boards.reducer.ts
├── boards.selectors.ts
├── boards.state.ts
└── ensure-boards-loaded.ts
```

| File                      | Purpose                                                                |
| ------------------------- | ---------------------------------------------------------------------- |
| `boards.actions.ts`       | Defines load, CRUD, selection, success, and failure actions            |
| `boards.effects.ts`       | Performs board/task operations and dispatches outcomes                 |
| `boards.providers.ts`     | Registers the Store, reducer, Effects, and immutability runtime checks |
| `boards.reducer.ts`       | Describes immutable state transitions                                  |
| `boards.reducer.spec.ts`  | Tests reducer and selector behavior                                    |
| `boards.selectors.ts`     | Defines memoized state selectors and derived summaries                 |
| `boards.state.ts`         | Defines the feature state and initial state                            |
| `ensure-boards-loaded.ts` | Dispatches/awaits initial board loading for app and route use          |

The standalone providers and development-only Store DevTools are configured in `src/app/app.config.ts`.

## Data Source Limitation

There is **no HTTP API or backend configured** in this repository. `BoardService` starts from the existing sample boards and stores changes in memory; NgRx Effects use it as the data adapter. Therefore, board/task changes reset on reload. The effects currently wrap this synchronous in-memory adapter in an observable flow; they do not make real network requests.

## Technologies

- Angular 22 and TypeScript
- RxJS
- NgRx Store, Effects, and Store DevTools
- Angular Router and Angular Forms
- Vitest and jsdom
- HTML and CSS

## Run the Application

Requirements: Node.js version supported by the installed Angular CLI (the existing project documentation specifies Node.js 24.15+ or Node 22.22.3+).

```bash
npm install
npm start
```

Open http://localhost:4200. To use another port:

```bash
npm start -- --port 4300
```

## Test and Build

```bash
npx ng test --watch=false
npm run build
```

The latest validation for this implementation reported a successful production build and **68 tests passing across 10 test files**. Prettier and `git diff --check` also passed at that time.

## Inspect State with Redux DevTools

Run the app with `npm start`, install/enable the Redux DevTools browser extension, then open its panel in the browser developer tools. In development mode you can inspect dispatched actions, previous/current state, and state transitions. DevTools are not registered in production mode.

## Learning Objectives

This FEM16 implementation demonstrates:

- Choosing between local, service-based, and global application state.
- Sharing a service value with RxJS `BehaviorSubject`.
- Using NgRx Actions, Reducers, Effects, Selectors, and Store.
- Maintaining immutable, predictable reducer updates.
- Refactoring Angular components to consume shared state reactively.

## Further Project Information

The app also includes routed boards, task details and forms, Settings, and a not-found page. Its task forms demonstrate both template-driven and reactive Angular forms, including custom validation and unsaved-change protection.

**Live site:** https://kamikazinancy32-stack.github.io/Kanban-Task-Management-Web-App/
