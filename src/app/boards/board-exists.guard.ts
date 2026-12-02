import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { Store } from '@ngrx/store';
import { map } from 'rxjs';
import { ensureBoardsLoaded } from '../store/boards/ensure-boards-loaded';
import { selectBoardById, selectBoardsLoaded } from '../store/boards/boards.selectors';

/**
 * Only lets the user open /boards/:boardId when that board exists.
 * Otherwise it redirects to the not-found page.
 *
 * If the boards could not be loaded at all (for example the API is down or still
 * waking up), the board page opens anyway so it can show the error and a Retry
 * button, instead of wrongly reporting that the board does not exist.
 *
 * Note: this checks data, not permissions. Route guards run in the browser,
 * so they control navigation but are never a security feature.
 */
export const boardExistsGuard: CanActivateFn = (route) => {
  const store = inject(Store);
  const router = inject(Router);

  const boardId = route.paramMap.get('boardId');

  if (!boardId) {
    return router.createUrlTree(['/not-found']);
  }

  return ensureBoardsLoaded(store).pipe(
    map(() => {
      if (!store.selectSignal(selectBoardsLoaded)()) {
        return true; // load failed: BoardDetail shows the error and a Retry button
      }
      const board = store.selectSignal(selectBoardById(boardId))();
      return board ? true : router.createUrlTree(['/not-found']);
    }),
  );
};
