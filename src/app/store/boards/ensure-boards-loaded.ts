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

export function loadTasksIfNeeded(store: Store, boardId: string): void {
  const loaded = store.selectSignal(selectLoadedTaskBoardIds)();
  const loading = store.selectSignal(selectLoadingTaskBoardIds)();

  if (!loaded.includes(boardId) && !loading.includes(boardId)) {
    store.dispatch(loadTasks({ boardId }));
  }
}
