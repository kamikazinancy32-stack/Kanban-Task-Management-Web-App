import { inject, Injectable } from '@angular/core';
import { Actions, createEffect, ofType } from '@ngrx/effects';
import { catchError, exhaustMap, forkJoin, map, mergeMap, of, switchMap } from 'rxjs';
import { BoardService } from '../../data/board.service';
import { getHttpErrorMessage } from '../../data/http-error-message';
import { TaskService } from '../../data/task.service';
import {
  addTask,
  addTaskFailure,
  addTaskSuccess,
  createBoard,
  createBoardFailure,
  createBoardSuccess,
  deleteBoard,
  deleteBoardFailure,
  deleteBoardSuccess,
  deleteTask,
  deleteTaskFailure,
  deleteTaskSuccess,
  loadBoards,
  loadBoardsFailure,
  loadBoardsSuccess,
  loadTasks,
  loadTasksFailure,
  loadTasksSuccess,
  updateBoard,
  updateBoardFailure,
  updateBoardSuccess,
  updateTask,
  updateTaskFailure,
  updateTaskSuccess,
} from './boards.actions';

@Injectable()
export class BoardsEffects {
  private readonly actions$ = inject(Actions);
  private readonly boardService = inject(BoardService);
  private readonly taskService = inject(TaskService);

  readonly loadBoards$ = createEffect(() =>
    this.actions$.pipe(
      ofType(loadBoards),
      exhaustMap(() =>
        forkJoin({
          boards: this.boardService.getBoards(),
          tasks: this.taskService.getAllTasks(),
        }).pipe(
          map(({ boards, tasks }) =>
            loadBoardsSuccess({
              boards: boards.map((board) => ({
                ...board,
                tasks: tasks
                  .filter((entry) => entry.boardId === board.id)
                  .map((entry) => entry.task),
              })),
            }),
          ),
          catchError((error: unknown) =>
            of(loadBoardsFailure({ error: getHttpErrorMessage(error) })),
          ),
        ),
      ),
    ),
  );

  readonly loadTasks$ = createEffect(() =>
    this.actions$.pipe(
      ofType(loadTasks),
      mergeMap(({ boardId }) =>
        this.taskService.getTasks(boardId).pipe(
          map((tasks) => loadTasksSuccess({ boardId, tasks })),
          catchError((error: unknown) =>
            of(loadTasksFailure({ boardId, error: getHttpErrorMessage(error) })),
          ),
        ),
      ),
    ),
  );

  readonly createBoard$ = createEffect(() =>
    this.actions$.pipe(
      ofType(createBoard),
      mergeMap(({ value }) =>
        this.boardService.createBoard(value).pipe(
          map((board) => createBoardSuccess({ board: { ...board, tasks: [] } })),
          catchError((error: unknown) =>
            of(createBoardFailure({ error: getHttpErrorMessage(error) })),
          ),
        ),
      ),
    ),
  );

  readonly updateBoard$ = createEffect(() =>
    this.actions$.pipe(
      ofType(updateBoard),
      mergeMap(({ board }) =>
        this.boardService.updateBoard(board).pipe(
          map((updatedBoard) => updateBoardSuccess({ board: updatedBoard })),
          catchError((error: unknown) =>
            of(updateBoardFailure({ error: getHttpErrorMessage(error) })),
          ),
        ),
      ),
    ),
  );

  readonly deleteBoard$ = createEffect(() =>
    this.actions$.pipe(
      ofType(deleteBoard),
      mergeMap(({ boardId }) =>
        this.taskService.deleteTasksForBoard(boardId).pipe(
          switchMap(() => this.boardService.deleteBoard(boardId)),
          map(() => deleteBoardSuccess({ boardId })),
          catchError((error: unknown) =>
            of(deleteBoardFailure({ error: getHttpErrorMessage(error) })),
          ),
        ),
      ),
    ),
  );

  readonly addTask$ = createEffect(() =>
    this.actions$.pipe(
      ofType(addTask),
      mergeMap(({ boardId, value }) =>
        this.taskService.createTask(boardId, value).pipe(
          map((task) => addTaskSuccess({ boardId, task })),
          catchError((error: unknown) => of(addTaskFailure({ error: getHttpErrorMessage(error) }))),
        ),
      ),
    ),
  );

  readonly updateTask$ = createEffect(() =>
    this.actions$.pipe(
      ofType(updateTask),
      mergeMap(({ boardId, taskId, value }) =>
        this.taskService.updateTask(boardId, taskId, value).pipe(
          map((task) => updateTaskSuccess({ boardId, task })),
          catchError((error: unknown) =>
            of(updateTaskFailure({ error: getHttpErrorMessage(error) })),
          ),
        ),
      ),
    ),
  );

  readonly deleteTask$ = createEffect(() =>
    this.actions$.pipe(
      ofType(deleteTask),
      mergeMap(({ boardId, taskId }) =>
        this.taskService.deleteTask(boardId, taskId).pipe(
          map(() => deleteTaskSuccess({ boardId, taskId })),
          catchError((error: unknown) =>
            of(deleteTaskFailure({ error: getHttpErrorMessage(error) })),
          ),
        ),
      ),
    ),
  );
}
