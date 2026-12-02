import { Component, computed, ElementRef, inject, signal, viewChild } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule, NgForm, NgModel } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { Actions, ofType } from '@ngrx/effects';
import { Store } from '@ngrx/store';
import { filter } from 'rxjs';
import { Priority, PRIORITY_OPTIONS } from '../../data/models';
import { HasUnsavedChanges } from '../../shared/unsaved-changes.guard';
import { addTask, addTaskFailure, addTaskSuccess } from '../../store/boards/boards.actions';
import { selectBoardById } from '../../store/boards/boards.selectors';
import { selectBoardsLoading } from '../../store/boards/boards.selectors';
import {
  DESCRIPTION_MAX_LENGTH,
  getErrorMessage,
  NOT_BLANK_PATTERN,
  TITLE_MAX_LENGTH,
  TITLE_MIN_LENGTH,
  todayIsoDate,
} from '../task-form/task-validators';
import {
  NotInPastValidatorDirective,
  UniqueTitleValidatorDirective,
} from '../task-form/validator-directives';

/**
 * Add Task form: a TEMPLATE-DRIVEN form.
 * The form, its controls and their validators are declared in the template with
 * ngModel and validator attributes. The component only holds a plain model object.
 */
@Component({
  selector: 'app-add-task',
  imports: [FormsModule, UniqueTitleValidatorDirective, NotInPastValidatorDirective],
  templateUrl: './add-task.html',
  host: { '(document:keydown.escape)': 'cancel()' },
})
export class AddTask implements HasUnsavedChanges {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly store = inject(Store);
  private readonly actions = inject(Actions);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);

  // The modal covers the rest of the page, so this component is always created
  // fresh for one board. Reading the parent's :boardId once (snapshot) is enough.
  protected readonly boardId = this.route.parent?.snapshot.paramMap.get('boardId') ?? '';

  /** The Status dropdown lists this board's columns. */
  protected readonly board = this.store.selectSignal(selectBoardById(this.boardId));
  protected readonly saving = this.store.selectSignal(selectBoardsLoading);
  protected readonly columns = computed(() => this.board()?.columns ?? []);
  protected readonly priorityOptions = PRIORITY_OPTIONS;
  protected readonly titleMinLength = TITLE_MIN_LENGTH;
  protected readonly titleMaxLength = TITLE_MAX_LENGTH;
  protected readonly descriptionMaxLength = DESCRIPTION_MAX_LENGTH;
  protected readonly notBlankPattern = NOT_BLANK_PATTERN;
  protected readonly today = todayIsoDate();
  protected readonly getErrorMessage = getErrorMessage;

  /** The form model: [(ngModel)] reads and writes these properties. */
  protected readonly task = {
    title: '',
    description: '',
    status: '', // a column id; '' until the user picks one
    priority: 'medium' as Priority,
    dueDate: '',
    // Each row has its own id, so Angular can track the rows and give each
    // input a unique name, even after rows are added or removed.
    subtasks: [
      { id: 1, title: '' },
      { id: 2, title: '' },
    ],
  };

  protected readonly subtaskPlaceholders = ['e.g. Make coffee', 'e.g. Drink coffee & smile'];
  protected readonly submitError = signal('');

  private readonly form = viewChild.required(NgForm);
  private saved = false;
  private nextSubtaskId = 3;

  constructor() {
    this.actions
      .pipe(
        ofType(addTaskSuccess),
        filter(({ boardId }) => boardId === this.boardId),
        takeUntilDestroyed(),
      )
      .subscribe(({ task }) => {
        this.saved = true;
        this.router.navigate(['tasks', task.id], {
          relativeTo: this.route.parent,
          queryParamsHandling: 'preserve',
          replaceUrl: true,
          state: { notice: 'Task created.' }, // shown by TaskDetail as a success message
        });
      });

    this.actions
      .pipe(ofType(addTaskFailure), takeUntilDestroyed())
      .subscribe(({ error }) => this.submitError.set(error));
  }

  protected addSubtask(): void {
    this.task.subtasks.push({ id: this.nextSubtaskId++, title: '' });
    this.form().form.markAsDirty();
  }

  protected removeSubtask(index: number): void {
    this.task.subtasks.splice(index, 1);
    this.form().form.markAsDirty();
  }

  /** Used by unsavedChangesGuard. "dirty" means the user changed at least one field. */
  hasUnsavedChanges(): boolean {
    return !this.saved && !!this.form().dirty;
  }

  /** Show a field's error after the user leaves the field, or after they try to submit. */
  protected showError(control: NgModel, form: NgForm): boolean {
    return !!control.invalid && (!!control.touched || form.submitted);
  }

  protected save(form: NgForm): void {
    if (form.invalid) {
      this.focusFirstInvalidField();
      return;
    }

    // Clear the previous failure so a retry doesn't show a stale message.
    this.submitError.set('');

    // status can't be '' here: the "required" validator already passed.
    this.store.dispatch(
      addTask({
        boardId: this.boardId,
        value: {
          ...this.task,
          subtasks: this.task.subtasks.map((subtask) => subtask.title),
        },
      }),
    );
  }

  /** Back to the board. If the form has changes, unsavedChangesGuard asks first. */
  protected cancel(): void {
    this.router.navigate(['./'], {
      relativeTo: this.route.parent,
      queryParamsHandling: 'preserve',
    });
  }

  private focusFirstInvalidField(): void {
    this.host.nativeElement.querySelector<HTMLElement>('.ng-invalid:not(form)')?.focus();
  }
}
