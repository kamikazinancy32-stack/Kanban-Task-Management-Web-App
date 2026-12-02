import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { Store } from '@ngrx/store';
import { map, switchMap } from 'rxjs';
import { ensureBoardsLoaded } from '../store/boards/ensure-boards-loaded';
import { selectBoardsLoaded, selectTaskById } from '../store/boards/boards.selectors';

/**
 * Only opens the Edit Task form for a task that exists. Otherwise it redirects to
 * the task details URL, which shows a "Task not found" message on top of the board.
 * If the boards could not be loaded, it redirects to the board page, which shows the
 * load error and a Retry button.
 */
export const taskExistsGuard: CanActivateFn = (route) => {
  const store = inject(Store);
  const router = inject(Router);

  // :boardId belongs to the parent route; :taskId to this route.
  const boardId = route.parent?.paramMap.get('boardId') ?? '';
  const taskId = route.paramMap.get('taskId') ?? '';

  return ensureBoardsLoaded(store).pipe(
    switchMap(() => store.select(selectTaskById(boardId, taskId))),
    map((task) => {
      if (!store.selectSignal(selectBoardsLoaded)()) {
        return router.createUrlTree(['/boards', boardId]);
      }
      return task ? true : router.createUrlTree(['/boards', boardId, 'tasks', taskId]);
    }),
  );
};
