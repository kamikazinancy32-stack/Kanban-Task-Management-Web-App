import { DatePipe } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { Actions, ofType } from '@ngrx/effects';
import { Store } from '@ngrx/store';
import { filter, map } from 'rxjs';
import { countCompletedSubtasks, getColumnColor } from '../../data/models';
import {
  deleteTask,
  deleteTaskFailure,
  deleteTaskSuccess,
} from '../../store/boards/boards.actions';
import { selectAllBoards, selectBoardsLoading } from '../../store/boards/boards.selectors';

@Component({
  selector: 'app-task-detail',
  imports: [DatePipe, RouterLink],
  templateUrl: './task-detail.html',
  styleUrl: './task-detail.css',
  host: {
    // Pressing Escape anywhere on the page closes the modal.
    '(document:keydown.escape)': 'close()',
  },
})
export class TaskDetail {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly store = inject(Store);
  private readonly actions = inject(Actions);
  private readonly boards = this.store.selectSignal(selectAllBoards);

  protected readonly countCompletedSubtasks = countCompletedSubtasks;
  protected readonly deleteError = signal('');
  protected readonly deleting = this.store.selectSignal(selectBoardsLoading);

  /**
   * Success message passed in the navigation state by the Add Task and Edit Task forms,
   * e.g. "Task created.". It is read once, while the navigation that opened this modal runs.
   */
  protected readonly notice = readNotice(this.router.currentNavigation()?.extras.state);

  // :boardId belongs to the parent route (BoardDetail), :taskId to this child route.
  private readonly boardId = toSignal(
    this.route.parent!.paramMap.pipe(map((params) => params.get('boardId') ?? '')),
    { initialValue: '' },
  );

  private readonly taskId = toSignal(
    this.route.paramMap.pipe(map((params) => params.get('taskId') ?? '')),
    { initialValue: '' },
  );

  protected readonly task = computed(() =>
    this.boards()
      .find((board) => board.id === this.boardId())
      ?.tasks.find((task) => task.id === this.taskId()),
  );

  /** The column the task is in, with its name and dot color. */
  protected readonly column = computed(() => {
    const columns = this.boards().find((board) => board.id === this.boardId())?.columns ?? [];
    const index = columns.findIndex((column) => column.id === this.task()?.status);
    return index === -1 ? undefined : { name: columns[index].name, color: getColumnColor(index) };
  });

  constructor() {
    this.actions
      .pipe(
        ofType(deleteTaskSuccess),
        filter(({ boardId, taskId }) => boardId === this.boardId() && taskId === this.taskId()),
        takeUntilDestroyed(),
      )
      .subscribe(() => this.close());

    this.actions
      .pipe(ofType(deleteTaskFailure), takeUntilDestroyed())
      .subscribe(({ error }) => this.deleteError.set(error));
  }

  delete(): void {
    const task = this.task();
    if (!task || !window.confirm(`Delete "${task.title}"? This action cannot be undone.`)) {
      return;
    }

    this.store.dispatch(deleteTask({ boardId: this.boardId(), taskId: task.id }));
  }

  /** Closes the modal by navigating back to the parent board route, keeping any ?priority filter. */
  close(): void {
    this.router.navigate(['./'], {
      relativeTo: this.route.parent,
      queryParamsHandling: 'preserve',
    });
  }
}

function readNotice(state: Record<string, unknown> | undefined): string {
  const notice = state?.['notice'];
  return typeof notice === 'string' ? notice : '';
}
