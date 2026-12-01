import { createAction, props } from '@ngrx/store';
import { Board, BoardFormValue, Task, TaskFormValue } from '../../data/models';
import type { BoardRecord } from '../../data/board.service';

export const loadBoards = createAction('[Boards] Load Boards');
export const loadBoardsSuccess = createAction(
  '[Boards] Load Boards Success',
  props<{ boards: Board[] }>(),
);
export const loadBoardsFailure = createAction(
  '[Boards] Load Boards Failure',
  props<{ error: string }>(),
);

export const loadTasks = createAction('[Tasks] Load Tasks', props<{ boardId: string }>());
export const loadTasksSuccess = createAction(
  '[Tasks] Load Tasks Success',
  props<{ boardId: string; tasks: Task[] }>(),
);
export const loadTasksFailure = createAction(
  '[Tasks] Load Tasks Failure',
  props<{ boardId: string; error: string }>(),
);

export const createBoard = createAction(
  '[Boards] Create Board',
  props<{ value: BoardFormValue }>(),
);
export const createBoardSuccess = createAction(
  '[Boards] Create Board Success',
  props<{ board: Board }>(),
);
export const createBoardFailure = createAction(
  '[Boards] Create Board Failure',
  props<{ error: string }>(),
);

export const updateBoard = createAction(
  '[Boards] Update Board',
  props<{ board: BoardRecord }>(),
);
export const updateBoardSuccess = createAction(
  '[Boards] Update Board Success',
  props<{ board: BoardRecord }>(),
);
export const updateBoardFailure = createAction(
  '[Boards] Update Board Failure',
  props<{ error: string }>(),
);
export const deleteBoard = createAction(
  '[Boards] Delete Board',
  props<{ boardId: string }>(),
);
export const deleteBoardSuccess = createAction(
  '[Boards] Delete Board Success',
  props<{ boardId: string }>(),
);
export const deleteBoardFailure = createAction(
  '[Boards] Delete Board Failure',
  props<{ error: string }>(),
);

export const addTask = createAction(
  '[Tasks] Add Task',
  props<{ boardId: string; value: TaskFormValue }>(),
);
export const addTaskSuccess = createAction(
  '[Tasks] Add Task Success',
  props<{ boardId: string; task: Task }>(),
);
export const addTaskFailure = createAction('[Tasks] Add Task Failure', props<{ error: string }>());

export const updateTask = createAction(
  '[Tasks] Update Task',
  props<{ boardId: string; taskId: string; value: TaskFormValue }>(),
);
export const updateTaskSuccess = createAction(
  '[Tasks] Update Task Success',
  props<{ boardId: string; task: Task }>(),
);
export const updateTaskFailure = createAction(
  '[Tasks] Update Task Failure',
  props<{ error: string }>(),
);

export const deleteTask = createAction(
  '[Tasks] Delete Task',
  props<{ boardId: string; taskId: string }>(),
);
export const deleteTaskSuccess = createAction(
  '[Tasks] Delete Task Success',
  props<{ boardId: string; taskId: string }>(),
);
export const deleteTaskFailure = createAction(
  '[Tasks] Delete Task Failure',
  props<{ error: string }>(),
);

export const selectBoard = createAction('[Boards] Select Board', props<{ boardId: string }>());
