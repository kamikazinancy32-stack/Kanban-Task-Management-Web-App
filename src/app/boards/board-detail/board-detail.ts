import { Component, computed, inject } from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink, RouterOutlet } from '@angular/router';
import { Actions, ofType } from '@ngrx/effects';
import { Store } from '@ngrx/store';
import { distinctUntilChanged, filter, map } from 'rxjs';
import {
  countCompletedSubtasks,
  getColumnColor,
  isPriorityFilter,
  PRIORITY_FILTERS,
  PriorityFilter,
} from '../../data/models';
import { SettingsService } from '../../data/settings.service';
import {
  deleteBoard,
  deleteBoardSuccess,
  loadBoards,
  selectBoard,
} from '../../store/boards/boards.actions';
import { loadTasksIfNeeded } from '../../store/boards/ensure-boards-loaded';
import {
  selectBoardsError,
  selectBoardsLoading,
  selectSelectedBoard,
  selectSelectedBoardTasks,
} from '../../store/boards/boards.selectors';

@Component({
  selector: 'app-board-detail',
  imports: [FormsModule, RouterLink, RouterOutlet],
  templateUrl: './board-detail.html',
  styleUrl: './board-detail.css',
})
export class BoardDetail {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly store = inject(Store);
  private readonly settings = inject(SettingsService);
  private readonly actions = inject(Actions);

  protected readonly priorityOptions = PRIORITY_FILTERS;
  protected readonly countCompletedSubtasks = countCompletedSubtasks;

  private readonly priorityParam = toSignal(
    this.route.queryParamMap.pipe(map((params) => params.get('priority'))),
    { initialValue: null },
  );

  protected readonly board = this.store.selectSignal(selectSelectedBoard);
  private readonly boardTasks = this.store.selectSignal(selectSelectedBoardTasks);
  protected readonly loading = this.store.selectSignal(selectBoardsLoading);
  protected readonly error = this.store.selectSignal(selectBoardsError);
  private readonly defaultPriority = toSignal(this.settings.defaultPriority$, {
    initialValue: this.settings.getDefaultPriority(),
  });

  /** A valid ?priority= in the URL wins. Otherwise the saved default from Settings is used. */
  protected readonly activePriority = computed<PriorityFilter>(() => {
    const priorityFromUrl = this.priorityParam();
    return isPriorityFilter(priorityFromUrl) ? priorityFromUrl : this.defaultPriority();
  });

  /** The board's columns, each with its dot color and the tasks that match the current priority filter. */
  protected readonly columns = computed(() => {
    const board = this.board();
    if (!board) {
      return [];
    }

    const priority = this.activePriority();
    const tasks = this.boardTasks();
    const visibleTasks =
      priority === 'all' ? tasks : tasks.filter((task) => task.priority === priority);

    return board.columns.map((column, index) => ({
      ...column,
      color: getColumnColor(index),
      tasks: visibleTasks.filter((task) => task.status === column.id),
    }));
  });

  constructor() {
    this.route.paramMap
      .pipe(
        map((params) => params.get('boardId') ?? ''),
        filter(Boolean),
        distinctUntilChanged(),
        takeUntilDestroyed(),
      )
      .subscribe((boardId) => {
        this.store.dispatch(selectBoard({ boardId }));
        loadTasksIfNeeded(this.store, boardId);
      });

    // Once the API confirms the delete, leave the page of the board that no longer exists.
    // A failure is shown through the store's error message on this page.
    this.actions
      .pipe(
        ofType(deleteBoardSuccess),
        filter(({ boardId }) => boardId === this.route.snapshot.paramMap.get('boardId')),
        takeUntilDestroyed(),
      )
      .subscribe(() => this.router.navigate(['/boards'], { replaceUrl: true }));
  }

  /** Asks for confirmation, then deletes the board and all of its tasks. */
  protected deleteBoard(): void {
    const board = this.board();
    if (
      !board ||
      !window.confirm(
        `Delete the "${board.name}" board and all of its tasks? This action cannot be undone.`,
      )
    ) {
      return;
    }

    this.store.dispatch(deleteBoard({ boardId: board.id }));
  }

  /** Changing the dropdown updates the URL; the URL then drives what is shown. */
  protected onPriorityChange(priority: PriorityFilter): void {
    this.router.navigate([], {
      relativeTo: this.route,
      queryParams: { priority },
      queryParamsHandling: 'merge',
    });
  }

  protected retry(): void {
    this.store.dispatch(loadBoards());
  }
}
