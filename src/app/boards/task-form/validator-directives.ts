import { Directive, inject, input } from '@angular/core';
import { AbstractControl, NG_VALIDATORS, ValidationErrors, Validator } from '@angular/forms';
import { Store } from '@ngrx/store';
import { selectAllBoards } from '../../store/boards/boards.selectors';
import { notInPastValidator, uniqueTitleValidator } from './task-validators';

/*
 * Template-driven forms add validators through attributes in the template.
 * These directives make the custom validators usable that way, for example:
 *   <input name="title" ngModel [appUniqueTitle]="boardId" />
 * Providing NG_VALIDATORS tells Angular's ngModel to call validate() on every change.
 */

@Directive({
  selector: '[appUniqueTitle]',
  providers: [{ provide: NG_VALIDATORS, useExisting: UniqueTitleValidatorDirective, multi: true }],
})
export class UniqueTitleValidatorDirective implements Validator {
  private readonly boards = inject(Store).selectSignal(selectAllBoards);

  /** The board whose task titles must not be repeated. */
  readonly boardId = input.required<string>({ alias: 'appUniqueTitle' });

  private readonly validator = uniqueTitleValidator((title) =>
    (this.boards().find((board) => board.id === this.boardId())?.tasks ?? []).some(
      (task) => task.title.trim().toLowerCase() === title.trim().toLowerCase(),
    ),
  );

  validate(control: AbstractControl): ValidationErrors | null {
    return this.validator(control);
  }
}

@Directive({
  selector: '[appNotInPast]',
  providers: [{ provide: NG_VALIDATORS, useExisting: NotInPastValidatorDirective, multi: true }],
})
export class NotInPastValidatorDirective implements Validator {
  private readonly validator = notInPastValidator();

  validate(control: AbstractControl): ValidationErrors | null {
    return this.validator(control);
  }
}
