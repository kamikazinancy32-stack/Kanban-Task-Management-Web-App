import { Store } from '@ngrx/store';
import { filter, map, Observable, take } from 'rxjs';
import { loadBoards } from './boards.actions';
import { selectBoardsLoaded, selectBoardsLoading } from './boards.selectors';

export function ensureBoardsLoaded(store: Store): Observable<void> {
  const loaded = store.selectSignal(selectBoardsLoaded);
  const loading = store.selectSignal(selectBoardsLoading);

  if (!loaded() && !loading()) {
    store.dispatch(loadBoards());
  }

  return store.select(selectBoardsLoaded).pipe(
    filter(Boolean),
    take(1),
    map(() => undefined),
  );
}

export function loadBoardsIfNeeded(store: Store): void {
  if (!store.selectSignal(selectBoardsLoaded)() && !store.selectSignal(selectBoardsLoading)()) {
    store.dispatch(loadBoards());
  }
}
