import { Component, ElementRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import {
  AbstractControl,
  NonNullableFormBuilder,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { Actions, ofType } from '@ngrx/effects';
import { Store } from '@ngrx/store';
import { filter } from 'rxjs';
import { PRIORITY_OPTIONS, Task } from '../../data/models';
import { HasUnsavedChanges } from '../../shared/unsaved-changes.guard';
import {
  updateTask,
  updateTaskFailure,
  updateTaskSuccess,
} from '../../store/boards/boards.actions';
import {
  selectBoardById,
  selectBoardsLoading,
  selectTaskById,
} from '../../store/boards/boards.selectors';
import {
  DESCRIPTION_MAX_LENGTH,
  getErrorMessage,
  NOT_BLANK_PATTERN,
  notInPastValidator,
  TITLE_MAX_LENGTH,
  TITLE_MIN_LENGTH,
  uniqueTitleValidator,
} from '../task-form/task-validators';

/**
 * Edit Task form: a REACTIVE form.
 * The form model (controls, initial values and validators) is built here in TypeScript
 * with FormBuilder, from the task being edited. The template only connects to it.
 */
@Component({
  selector: 'app-edit-task',
  imports: [ReactiveFormsModule],
  templateUrl: './edit-task.html',
  host: { '(document:keydown.escape)': 'cancel()' },
})
export class EditTask implements HasUnsavedChanges {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly store = inject(Store);
  private readonly actions = inject(Actions);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly formBuilder = inject(NonNullableFormBuilder);

  // The modal covers the rest of the page, so this component is always created
  // fresh for one task. Reading the route parameters once (snapshot) is enough.
  private readonly boardId = this.route.parent?.snapshot.paramMap.get('boardId') ?? '';
  private readonly taskId = this.route.snapshot.paramMap.get('taskId') ?? '';

  // taskExistsGuard only activates this route when the task exists.
  private readonly task = this.getTaskFromStore();

  /** The Status dropdown lists this board's columns. */
  protected readonly board = this.store.selectSignal(selectBoardById(this.boardId));
  protected readonly saving = this.store.selectSignal(selectBoardsLoading);
  protected readonly columns = this.board()?.columns ?? [];
  protected readonly priorityOptions = PRIORITY_OPTIONS;
  protected readonly getErrorMessage = getErrorMessage;

  // NonNullableFormBuilder: reset() goes back to these initial values instead of null.
  protected readonly form = this.formBuilder.group({
    title: [
      this.task.title,
      [
        Validators.required,
        Validators.minLength(TITLE_MIN_LENGTH),
        Validators.maxLength(TITLE_MAX_LENGTH),
        Validators.pattern(NOT_BLANK_PATTERN),
        // Exclude this task, so keeping its own title is allowed.
        uniqueTitleValidator((title) =>
          (this.board()?.tasks ?? []).some(
            (task) =>
              task.id !== this.taskId &&
              task.title.trim().toLowerCase() === title.trim().toLowerCase(),
          ),
        ),
      ],
    ],
    description: [this.task.description, Validators.maxLength(DESCRIPTION_MAX_LENGTH)],
    status: [this.task.status, Validators.required],
    priority: [this.task.priority, Validators.required],
    // An existing task may keep a due date that has already passed.
    dueDate: [this.task.dueDate ?? '', notInPastValidator(this.task.dueDate)],
    // A FormArray holds a list of controls whose length can change: one control per subtask.
    subtasks: this.buildSubtasksArray(),
  });

  protected readonly submitError = signal('');

  constructor() {
    this.actions
      .pipe(
        ofType(updateTaskSuccess),
        filter(({ boardId, task }) => boardId === this.boardId && task.id === this.taskId),
        takeUntilDestroyed(),
      )
      .subscribe(({ task }) => {
        this.form.markAsPristine();
        this.router.navigate(['tasks', task.id], {
          relativeTo: this.route.parent,
          queryParamsHandling: 'preserve',
          replaceUrl: true,
          state: { notice: 'Changes saved.' }, // shown by TaskDetail as a success message
        });
      });

    this.actions
      .pipe(ofType(updateTaskFailure), takeUntilDestroyed())
      .subscribe(({ error }) => this.submitError.set(error));
  }

  protected addSubtask(): void {
    this.form.controls.subtasks.push(this.createSubtaskControl(''));
    this.form.markAsDirty();
  }

  protected removeSubtask(index: number): void {
    this.form.controls.subtasks.removeAt(index);
    this.form.markAsDirty();
  }

  /** One control per saved subtask, pre-filled with its title. */
  private buildSubtasksArray() {
    return this.formBuilder.array(
      this.task.subtasks.map((subtask) => this.createSubtaskControl(subtask.title)),
    );
  }

  private createSubtaskControl(title: string) {
    return this.formBuilder.control(title, [
      Validators.required,
      Validators.pattern(NOT_BLANK_PATTERN),
    ]);
  }

  /** Used by unsavedChangesGuard. "dirty" means the user changed at least one field. */
  hasUnsavedChanges(): boolean {
    return this.form.dirty;
  }

  /** Show a field's error after the user leaves the field, or after they try to submit. */
  protected showError(control: AbstractControl): boolean {
    return control.invalid && control.touched;
  }

  protected save(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched(); // reveals every error message
      this.focusFirstInvalidField();
      return;
    }

    // Clear the previous failure so a retry doesn't show a stale message.
    this.submitError.set('');

    this.store.dispatch(
      updateTask({
        boardId: this.boardId,
        taskId: this.taskId,
        value: this.form.getRawValue(),
      }),
    );
  }

  /** Puts every field back to the task's saved values. */
  protected discardChanges(): void {
    // reset() can't bring back removed subtask rows, so rebuild the list first.
    this.form.setControl('subtasks', this.buildSubtasksArray());
    this.form.reset();
    this.submitError.set('');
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

  private getTaskFromStore(): Task {
    const task = this.store.selectSignal(selectTaskById(this.boardId, this.taskId))();
    if (!task) {
      throw new Error(`Task "${this.taskId}" was not available after the route guard succeeded.`);
    }
    return task;
  }
}
