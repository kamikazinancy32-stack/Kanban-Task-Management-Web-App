import { HttpErrorResponse } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { Store } from '@ngrx/store';
import { throwError } from 'rxjs';
import { routes } from '../../app.routes';
import { TaskService } from '../../data/task.service';
import { provideKanbanState } from '../../store/boards/boards.providers';
import { selectBoardById, selectTaskById } from '../../store/boards/boards.selectors';
import { provideMockApi } from '../../../testing/mock-api.providers';

describe('AddTask (template-driven form)', () => {
  let harness: RouterTestingHarness;
  let router: Router;
  let store: Store;

  beforeEach(async () => {
    TestBed.configureTestingModule({
      providers: [...provideKanbanState(), ...provideMockApi(), provideRouter(routes)],
    });
    harness = await RouterTestingHarness.create();
    router = TestBed.inject(Router);
    store = TestBed.inject(Store);
    await harness.navigateByUrl('/boards/roadmap/tasks/new');
  });

  afterEach(() => vi.restoreAllMocks());

  function query<T extends Element>(selector: string): T {
    return harness.routeNativeElement?.querySelector(selector) as T;
  }

  /** Types a value into a field the way a user would: change it, then leave the field. */
  async function setValue(selector: string, value: string): Promise<void> {
    const field = query<HTMLInputElement | HTMLSelectElement>(selector);
    field.value = value;
    field.dispatchEvent(new Event(field instanceof HTMLSelectElement ? 'change' : 'input'));
    field.dispatchEvent(new Event('blur'));
    await harness.fixture.whenStable();
  }

  async function submit(): Promise<void> {
    query<HTMLFormElement>('form').dispatchEvent(new Event('submit'));
    await harness.fixture.whenStable();
  }

  function errorMessages(): string[] {
    const errors = harness.routeNativeElement?.querySelectorAll('.form-error') ?? [];
    return Array.from(errors, (error) => error.textContent?.trim() ?? '');
  }

  function roadmapTaskCount(): number {
    return store.selectSignal(selectBoardById('roadmap'))()?.tasks.length ?? 0;
  }

  function subtaskInputs(): HTMLInputElement[] {
    const inputs =
      harness.routeNativeElement?.querySelectorAll<HTMLInputElement>(
        'input[aria-label^="Subtask"]',
      ) ?? [];
    return Array.from(inputs);
  }

  /** The "Can't be empty" messages shown inside the subtask rows. */
  function inlineErrors(): string[] {
    const errors = harness.routeNativeElement?.querySelectorAll('.inline-error') ?? [];
    return Array.from(errors, (error) => error.textContent?.trim() ?? '');
  }

  async function clickButton(label: string): Promise<void> {
    query<HTMLButtonElement>(`button[aria-label="${label}"]`).click();
    await harness.fixture.whenStable();
  }

  it('opens an empty form for /tasks/new (not a task called "new")', () => {
    expect(query('#add-task-heading').textContent).toContain('Add new task');
    expect(query<HTMLInputElement>('#task-title').value).toBe('');
    expect(query<HTMLSelectElement>('#task-status').value).toBe('');
    expect(query<HTMLSelectElement>('#task-priority').value).toBe('medium');
    expect(subtaskInputs().map((input) => input.value)).toEqual(['', '']);
    expect(errorMessages()).toEqual([]);
  });

  it('shows required-field errors after a submit attempt and creates nothing', async () => {
    await submit();

    expect(errorMessages()).toEqual(["Can't be empty", "Can't be empty"]);
    expect(inlineErrors()).toEqual(["Can't be empty", "Can't be empty"]);
    expect(roadmapTaskCount()).toBe(4);
    expect(router.url).toBe('/boards/roadmap/tasks/new');
  });

  it('adds and removes subtask rows', async () => {
    query<HTMLButtonElement>('.form-field .button-secondary').click();
    await harness.fixture.whenStable();
    expect(subtaskInputs().length).toBe(3);

    await setValue('[aria-label="Subtask 2"]', 'Keep me');
    await clickButton('Remove subtask 1');

    expect(subtaskInputs().map((input) => input.value)).toEqual(['Keep me', '']);
  });

  it('shows an error after leaving the title field with a title that is too short', async () => {
    await setValue('#task-title', 'ab');

    expect(errorMessages()).toEqual(['Must be at least 3 characters.']);
  });

  it('rejects a title made only of spaces', async () => {
    await setValue('#task-title', '     ');

    expect(errorMessages()).toEqual(["Can't be empty"]);
  });

  it('rejects a title that already exists on this board (custom validator)', async () => {
    await setValue('#task-title', ' publish the PUBLIC roadmap page ');

    expect(errorMessages()).toEqual(['A task with this title already exists on this board.']);
  });

  it('rejects a due date in the past (custom validator)', async () => {
    await setValue('#task-due-date', '2020-01-01');

    expect(errorMessages()).toEqual(["The due date can't be in the past."]);
  });

  it('creates the task, adds it to the right column and shows it, without an unsaved-changes warning', async () => {
    const confirmSpy = vi.spyOn(window, 'confirm');

    await setValue('#task-title', 'Write the API docs');
    await setValue('#task-description', 'Document every endpoint.');
    await setValue('#task-status', 'doing');
    await setValue('#task-priority', 'high');
    await setValue('#task-due-date', '2999-01-01');
    await setValue('[aria-label="Subtask 1"]', 'List the endpoints');
    await clickButton('Remove subtask 2');
    await submit();

    expect(confirmSpy).not.toHaveBeenCalled();
    expect(router.url).toBe('/boards/roadmap/tasks/5');
    expect(store.selectSignal(selectTaskById('roadmap', '5'))()).toMatchObject({
      title: 'Write the API docs',
      status: 'doing',
      priority: 'high',
      dueDate: '2999-01-01',
      subtasks: [{ title: 'List the endpoints', isCompleted: false }],
    });
    expect(query('[aria-label="Doing column"]').textContent).toContain('Write the API docs');
    expect(query('.notice').textContent).toContain('Task created.');
  });

  it('shows a friendly error and stays on the form when the API request fails', async () => {
    vi.spyOn(TestBed.inject(TaskService), 'createTask').mockReturnValue(
      throwError(() => new HttpErrorResponse({ status: 0 })),
    );

    await setValue('#task-title', 'Write the API docs');
    await setValue('#task-status', 'todo');
    await setValue('[aria-label="Subtask 1"]', 'One');
    await setValue('[aria-label="Subtask 2"]', 'Two');
    await submit();

    expect(query('.form-alert').textContent).toContain('The API could not be reached.');
    expect(router.url).toBe('/boards/roadmap/tasks/new');
    expect(roadmapTaskCount()).toBe(4);
    expect(query<HTMLButtonElement>('button[type="submit"]').disabled).toBe(false);
  });

  it('cancel returns to the board without a warning when nothing changed', async () => {
    const confirmSpy = vi.spyOn(window, 'confirm');

    query<HTMLButtonElement>('.form-actions .button-secondary').click();
    await harness.fixture.whenStable();

    expect(confirmSpy).not.toHaveBeenCalled();
    expect(router.url).toBe('/boards/roadmap');
  });

  it('asks before leaving with unsaved changes (CanDeactivate)', async () => {
    await setValue('#task-title', 'Half-typed task');
    const confirmSpy = vi.spyOn(window, 'confirm').mockReturnValue(false);

    query<HTMLButtonElement>('.form-actions .button-secondary').click();
    await harness.fixture.whenStable();

    expect(confirmSpy).toHaveBeenCalled();
    expect(router.url).toBe('/boards/roadmap/tasks/new');
    expect(roadmapTaskCount()).toBe(4);
  });
});
