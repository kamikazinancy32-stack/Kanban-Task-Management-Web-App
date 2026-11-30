import { inject, Injectable } from '@angular/core';
import { Actions, createEffect, ofType } from '@ngrx/effects';
import { catchError, defer, map, mergeMap, of, throwError } from 'rxjs';
import { BoardService } from '../../data/board.service';
import {
  addTask,
  addTaskFailure,
  addTaskSuccess,
  createBoard,
  createBoardFailure,
  createBoardSuccess,
  deleteTask,
  deleteTaskFailure,
  deleteTaskSuccess,
  loadBoards,
  loadBoardsFailure,
  loadBoardsSuccess,
  loadTasks,
  loadTasksFailure,
  loadTasksSuccess,
  updateTask,
  updateTaskFailure,
  updateTaskSuccess,
} from './boards.actions';

@Injectable()
export class BoardsEffects {
  private readonly actions$ = inject(Actions);
  private readonly boardService = inject(BoardService);

  readonly loadBoards$ = createEffect(() =>
    this.actions$.pipe(
      ofType(loadBoards),
      mergeMap(() =>
        defer(() => of(this.boardService.getBoards())).pipe(
          map((boards) => loadBoardsSuccess({ boards })),
          catchError((error: unknown) => of(loadBoardsFailure({ error: errorMessage(error) }))),
        ),
      ),
    ),
  );

  readonly loadTasks$ = createEffect(() =>
    this.actions$.pipe(
      ofType(loadTasks),
      mergeMap(({ boardId }) =>
        defer(() => {
          const tasks = this.boardService.getTasks(boardId);
          return tasks
            ? of(tasks)
            : throwError(() => new Error(`Board "${boardId}" no longer exists.`));
        }).pipe(
          map((tasks) => loadTasksSuccess({ boardId, tasks })),
          catchError((error: unknown) => of(loadTasksFailure({ error: errorMessage(error) }))),
        ),
      ),
    ),
  );

  readonly createBoard$ = createEffect(() =>
    this.actions$.pipe(
      ofType(createBoard),
      mergeMap(({ value }) =>
        defer(() => of(this.boardService.addBoard(value))).pipe(
          map((board) => createBoardSuccess({ board })),
          catchError((error: unknown) => of(createBoardFailure({ error: errorMessage(error) }))),
        ),
      ),
    ),
  );

  readonly addTask$ = createEffect(() =>
    this.actions$.pipe(
      ofType(addTask),
      mergeMap(({ boardId, value }) =>
        defer(() => {
          const task = this.boardService.addTask(boardId, value);
          return task
            ? of(task)
            : throwError(() => new Error(`Board "${boardId}" no longer exists.`));
        }).pipe(
          map((task) => addTaskSuccess({ boardId, task })),
          catchError((error: unknown) => of(addTaskFailure({ error: errorMessage(error) }))),
        ),
      ),
    ),
  );

  readonly updateTask$ = createEffect(() =>
    this.actions$.pipe(
      ofType(updateTask),
      mergeMap(({ boardId, taskId, value }) =>
        defer(() => {
          const task = this.boardService.updateTask(boardId, taskId, value);
          return task
            ? of(task)
            : throwError(() => new Error(`Task "${taskId}" no longer exists.`));
        }).pipe(
          map((task) => updateTaskSuccess({ boardId, task })),
          catchError((error: unknown) => of(updateTaskFailure({ error: errorMessage(error) }))),
        ),
      ),
    ),
  );

  readonly deleteTask$ = createEffect(() =>
    this.actions$.pipe(
      ofType(deleteTask),
      mergeMap(({ boardId, taskId }) =>
        defer(() =>
          this.boardService.deleteTask(boardId, taskId)
            ? of(deleteTaskSuccess({ boardId, taskId }))
            : throwError(() => new Error(`Task "${taskId}" no longer exists.`)),
        ).pipe(
          catchError((error: unknown) => of(deleteTaskFailure({ error: errorMessage(error) }))),
        ),
      ),
    ),
  );
}

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : 'The request could not be completed.';
}
