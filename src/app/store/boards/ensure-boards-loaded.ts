import { Store } from '@ngrx/store';
import { combineLatest, filter, map, Observable, take } from 'rxjs';
import { loadBoards, loadTasks } from './boards.actions';
import {
  selectBoardsError,
  selectBoardsLoaded,
  selectBoardsLoading,
  selectLoadedTaskBoardIds,
  selectLoadingTaskBoardIds,
} from './boards.selectors';

export function ensureBoardsLoaded(store: Store): Observable<void> {
  const loaded = store.selectSignal(selectBoardsLoaded);
  const loading = store.selectSignal(selectBoardsLoading);

  if (!loaded() && !loading()) {
    store.dispatch(loadBoards());
  }

  return combineLatest([
    store.select(selectBoardsLoaded),
    store.select(selectBoardsError),
  ]).pipe(
      filter(([isLoaded, error]) => isLoaded || error !== null),
      take(1),
      map(() => undefined),
    );
}

export function loadBoardsIfNeeded(store: Store): void {
  if (!store.selectSignal(selectBoardsLoaded)() && !store.selectSignal(selectBoardsLoading)()) {
    store.dispatch(loadBoards());
  }
}

/**
 * Loads one board's tasks if they are not in the store yet. A successful loadBoards already
 * includes every board's tasks, so this does nothing until the boards themselves are loaded.
 * That also keeps a failed board load's error (and its Retry button) visible.
 */
export function loadTasksIfNeeded(store: Store, boardId: string): void {
  if (!store.selectSignal(selectBoardsLoaded)()) {
    return;
  }

  const loaded = store.selectSignal(selectLoadedTaskBoardIds)();
  const loading = store.selectSignal(selectLoadingTaskBoardIds)();

  if (!loaded.includes(boardId) && !loading.includes(boardId)) {
    store.dispatch(loadTasks({ boardId }));
  }
}
