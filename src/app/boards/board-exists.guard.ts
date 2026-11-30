import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { Store } from '@ngrx/store';
import { map, switchMap } from 'rxjs';
import { ensureBoardsLoaded } from '../store/boards/ensure-boards-loaded';
import { selectBoardById } from '../store/boards/boards.selectors';

/**
 * Only lets the user open /boards/:boardId when that board exists.
 * Otherwise it redirects to the not-found page.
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
    switchMap(() => store.select(selectBoardById(boardId))),
    map((board) => (board ? true : router.createUrlTree(['/not-found']))),
  );
};
