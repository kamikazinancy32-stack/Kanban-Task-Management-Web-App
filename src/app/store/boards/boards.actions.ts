// Action types follow "[Source] Event". Requests start with [Boards] or [Tasks], results of
// HTTP calls come from [Boards API] or [Tasks API], and [Board Page] is a UI-only event.
// Naming the source keeps the Redux DevTools action log easy to read.
import { createAction, props } from '@ngrx/store';
import { Board, BoardFormValue, Task, TaskFormValue } from '../../data/models';
import type { BoardRecord } from '../../data/board.service';

export const loadBoards = createAction('[Boards] Load Boards');
export const loadBoardsSuccess = createAction(
  '[Boards API] Load Boards Success',
  props<{ boards: Board[] }>(),
);
export const loadBoardsFailure = createAction(
  '[Boards API] Load Boards Failure',
  props<{ error: string }>(),
);

export const loadTasks = createAction('[Tasks] Load Tasks', props<{ boardId: string }>());
export const loadTasksSuccess = createAction(
  '[Tasks API] Load Tasks Success',
  props<{ boardId: string; tasks: Task[] }>(),
);
export const loadTasksFailure = createAction(
  '[Tasks API] Load Tasks Failure',
  props<{ boardId: string; error: string }>(),
);

export const createBoard = createAction(
  '[Boards] Create Board',
  props<{ value: BoardFormValue }>(),
);
export const createBoardSuccess = createAction(
  '[Boards API] Create Board Success',
  props<{ board: Board }>(),
);
export const createBoardFailure = createAction(
  '[Boards API] Create Board Failure',
  props<{ error: string }>(),
);

export const updateBoard = createAction(
  '[Boards] Update Board',
  props<{ board: BoardRecord }>(),
);
export const updateBoardSuccess = createAction(
  '[Boards API] Update Board Success',
  props<{ board: BoardRecord }>(),
);
export const updateBoardFailure = createAction(
  '[Boards API] Update Board Failure',
  props<{ error: string }>(),
);
export const deleteBoard = createAction(
  '[Boards] Delete Board',
  props<{ boardId: string }>(),
);
export const deleteBoardSuccess = createAction(
  '[Boards API] Delete Board Success',
  props<{ boardId: string }>(),
);
export const deleteBoardFailure = createAction(
  '[Boards API] Delete Board Failure',
  props<{ error: string }>(),
);

export const addTask = createAction(
  '[Tasks] Add Task',
  props<{ boardId: string; value: TaskFormValue }>(),
);
export const addTaskSuccess = createAction(
  '[Tasks API] Add Task Success',
  props<{ boardId: string; task: Task }>(),
);
export const addTaskFailure = createAction('[Tasks API] Add Task Failure', props<{ error: string }>());

export const updateTask = createAction(
  '[Tasks] Update Task',
  props<{ boardId: string; taskId: string; value: TaskFormValue }>(),
);
export const updateTaskSuccess = createAction(
  '[Tasks API] Update Task Success',
  props<{ boardId: string; task: Task }>(),
);
export const updateTaskFailure = createAction(
  '[Tasks API] Update Task Failure',
  props<{ error: string }>(),
);

export const deleteTask = createAction(
  '[Tasks] Delete Task',
  props<{ boardId: string; taskId: string }>(),
);
export const deleteTaskSuccess = createAction(
  '[Tasks API] Delete Task Success',
  props<{ boardId: string; taskId: string }>(),
);
export const deleteTaskFailure = createAction(
  '[Tasks API] Delete Task Failure',
  props<{ error: string }>(),
);

export const selectBoard = createAction('[Board Page] Select Board', props<{ boardId: string }>());
