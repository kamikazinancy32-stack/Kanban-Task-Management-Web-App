import { Component, ElementRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import {
  AbstractControl,
  NonNullableFormBuilder,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import { Router } from '@angular/router';
import { Actions, ofType } from '@ngrx/effects';
import { Store } from '@ngrx/store';
import { selectBoardsLoading } from '../../store/boards/boards.selectors';
import {
  createBoard,
  createBoardFailure,
  createBoardSuccess,
} from '../../store/boards/boards.actions';
import { HasUnsavedChanges } from '../../shared/unsaved-changes.guard';
import { getErrorMessage, NOT_BLANK_PATTERN } from '../task-form/task-validators';

/**
 * "Add New Board" modal. It is shown in the named "modal" router outlet,
 * so it opens on top of whatever page is currently displayed.
 * URL example: /boards/roadmap(modal:new-board)
 */
@Component({
  selector: 'app-add-board',
  imports: [ReactiveFormsModule],
  templateUrl: './add-board.html',
  host: { '(document:keydown.escape)': 'cancel()' },
})
export class AddBoard implements HasUnsavedChanges {
  private readonly router = inject(Router);
  private readonly store = inject(Store);
  private readonly actions = inject(Actions);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly formBuilder = inject(NonNullableFormBuilder);

  protected readonly getErrorMessage = getErrorMessage;
  protected readonly submitError = signal('');
  protected readonly saving = this.store.selectSignal(selectBoardsLoading);

  protected readonly form = this.formBuilder.group({
    name: ['', [Validators.required, Validators.pattern(NOT_BLANK_PATTERN)]],
    // One control per column. A new board starts with two suggested columns.
    columns: this.formBuilder.array([
      this.createColumnControl('Todo'),
      this.createColumnControl('Doing'),
    ]),
  });

  constructor() {
    this.actions.pipe(ofType(createBoardSuccess), takeUntilDestroyed()).subscribe(({ board }) => {
      this.form.markAsPristine();
      this.router.navigate([{ outlets: { primary: ['boards', board.id], modal: null } }]);
    });

    this.actions
      .pipe(ofType(createBoardFailure), takeUntilDestroyed())
      .subscribe(({ error }) => this.submitError.set(error));
  }

  /** Used by unsavedChangesGuard. "dirty" means the user changed something. */
  hasUnsavedChanges(): boolean {
    return this.form.dirty;
  }

  protected showError(control: AbstractControl): boolean {
    return control.invalid && control.touched;
  }

  protected addColumn(): void {
    this.form.controls.columns.push(this.createColumnControl(''));
    this.form.markAsDirty();
  }

  protected removeColumn(index: number): void {
    this.form.controls.columns.removeAt(index);
    this.form.markAsDirty();
  }

  protected save(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched(); // reveals every error message
      this.host.nativeElement.querySelector<HTMLElement>('.ng-invalid:not(form)')?.focus();
      return;
    }

    this.submitError.set('');
    this.store.dispatch(createBoard({ value: this.form.getRawValue() }));
  }

  /** Closes the modal by clearing the "modal" outlet. The page behind it stays the same. */
  protected cancel(): void {
    this.router.navigate([{ outlets: { modal: null } }]);
  }

  private createColumnControl(name: string) {
    return this.formBuilder.control(name, [
      Validators.required,
      Validators.pattern(NOT_BLANK_PATTERN),
    ]);
  }
}
