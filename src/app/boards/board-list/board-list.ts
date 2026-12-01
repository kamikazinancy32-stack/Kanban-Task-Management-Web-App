import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Store } from '@ngrx/store';
import { loadBoardsIfNeeded } from '../../store/boards/ensure-boards-loaded';
import { loadBoards } from '../../store/boards/boards.actions';
import {
  selectBoardSummaries,
  selectBoardsError,
  selectBoardsLoading,
} from '../../store/boards/boards.selectors';

@Component({
  selector: 'app-board-list',
  imports: [RouterLink],
  templateUrl: './board-list.html',
  styleUrl: './board-list.css',
})
export class BoardList {
  private readonly store = inject(Store);

  protected readonly boards = this.store.selectSignal(selectBoardSummaries);
  protected readonly loading = this.store.selectSignal(selectBoardsLoading);
  protected readonly error = this.store.selectSignal(selectBoardsError);

  constructor() {
    loadBoardsIfNeeded(this.store);
  }

  protected retry(): void {
    this.store.dispatch(loadBoards());
  }
}
