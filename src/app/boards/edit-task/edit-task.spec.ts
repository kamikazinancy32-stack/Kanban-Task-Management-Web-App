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

describe('EditTask (reactive form)', () => {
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

  function button(label: string): HTMLButtonElement {
    const buttons =
      harness.routeNativeElement?.querySelectorAll<HTMLButtonElement>('.form-actions button') ?? [];
    return Array.from(buttons).find((b) => b.textContent?.trim() === label) as HTMLButtonElement;
  }

  it('loads the task identified by the :boardId and :taskId route parameters', async () => {
    await harness.navigateByUrl('/boards/roadmap/tasks/3/edit');

    expect(query<HTMLInputElement>('#edit-title').value).toBe('Prototype mobile app navigation');
    expect(query<HTMLTextAreaElement>('#edit-description').value).toContain(
      'Test two navigation layouts',
    );
    expect(query<HTMLSelectElement>('#edit-status').value).toBe('doing');
    expect(query<HTMLSelectElement>('#edit-priority').value).toBe('medium');
    expect(query<HTMLInputElement>('#edit-due-date').value).toBe('2027-02-01');
    expect(button('Discard changes').disabled).toBe(true);
  });

  it('opens from the "Edit task" link in the task details modal', async () => {
    await harness.navigateByUrl('/boards/roadmap/tasks/3');

    query<HTMLAnchorElement>('.edit-link').click();
    await harness.fixture.whenStable();

    expect(router.url).toBe('/boards/roadmap/tasks/3/edit');
  });

  it('redirects an unknown task id to the "Task not found" message (CanActivate)', async () => {
    await harness.navigateByUrl('/boards/roadmap/tasks/999/edit');

    expect(router.url).toBe('/boards/roadmap/tasks/999');
    expect(query('[role="dialog"]').textContent).toContain('Task not found');
  });

  it("allows the task's own title but rejects another task's title (custom validator)", async () => {
    await harness.navigateByUrl('/boards/roadmap/tasks/3/edit');

    await setValue('#edit-title', 'Publish the public roadmap page');
    expect(errorMessages()).toEqual(['A task with this title already exists on this board.']);

    await setValue('#edit-title', 'Prototype mobile app navigation');
    expect(errorMessages()).toEqual([]);
  });

  it('prevents saving an invalid form and leaves the task unchanged', async () => {
    await harness.navigateByUrl('/boards/roadmap/tasks/3/edit');

    await setValue('#edit-title', '');
    await submit();

    expect(errorMessages()).toEqual(["Can't be empty"]);
    expect(router.url).toBe('/boards/roadmap/tasks/3/edit');
    expect(store.selectSignal(selectTaskById('roadmap', '3'))()?.title).toBe(
      'Prototype mobile app navigation',
    );
  });

  it('updates the existing task without duplicating it, and shows it in its new column', async () => {
    const confirmSpy = vi.spyOn(window, 'confirm');
    await harness.navigateByUrl('/boards/roadmap/tasks/3/edit');

    await setValue('#edit-title', 'Prototype the mobile tab bar');
    await setValue('#edit-status', 'done');
    await submit();

    expect(confirmSpy).not.toHaveBeenCalled();
    expect(router.url).toBe('/boards/roadmap/tasks/3');
    expect(store.selectSignal(selectBoardById('roadmap'))()?.tasks.length).toBe(4);
    expect(store.selectSignal(selectTaskById('roadmap', '3'))()).toMatchObject({
      title: 'Prototype the mobile tab bar',
      status: 'done',
    });
    expect(query('[aria-label="Done column"]').textContent).toContain(
      'Prototype the mobile tab bar',
    );
    expect(query('[aria-label="Doing column"]').textContent).not.toContain('Prototype');
    expect(query('.notice').textContent).toContain('Changes saved.');
  });

  it('shows a friendly error and keeps the edits when the API request fails', async () => {
    vi.spyOn(TestBed.inject(TaskService), 'updateTask').mockReturnValue(
      throwError(() => new HttpErrorResponse({ status: 500 })),
    );
    await harness.navigateByUrl('/boards/roadmap/tasks/3/edit');

    await setValue('#edit-title', 'Prototype the mobile tab bar');
    await submit();

    expect(query('.form-alert').textContent).toContain('The API encountered a problem.');
    expect(router.url).toBe('/boards/roadmap/tasks/3/edit');
    expect(query<HTMLInputElement>('#edit-title').value).toBe('Prototype the mobile tab bar');
    expect(store.selectSignal(selectTaskById('roadmap', '3'))()?.title).toBe(
      'Prototype mobile app navigation',
    );
  });

  it('lets a task keep a due date that has passed, but not choose a new past date', async () => {
    // "Configure production hosting" already has a due date in the past.
    await harness.navigateByUrl('/boards/platform-launch/tasks/7/edit');

    await setValue('#edit-due-date', '2020-01-01');
    expect(errorMessages()).toEqual(["The due date can't be in the past."]);

    await setValue('#edit-due-date', '2026-10-30');
    await setValue('#edit-title', 'Configure production hosting and CDN');
    await submit();

    expect(router.url).toBe('/boards/platform-launch/tasks/7');
    expect(store.selectSignal(selectTaskById('platform-launch', '7'))()?.title).toBe(
      'Configure production hosting and CDN',
    );
  });

  function subtaskValues(): string[] {
    const inputs =
      harness.routeNativeElement?.querySelectorAll<HTMLInputElement>(
        'input[aria-label^="Subtask"]',
      ) ?? [];
    return Array.from(inputs, (input) => input.value);
  }

  async function clickButton(selector: string): Promise<void> {
    query<HTMLButtonElement>(selector).click();
    await harness.fixture.whenStable();
  }

  it('edits the subtask list (FormArray): rows can be added, removed and must not be empty', async () => {
    await harness.navigateByUrl('/boards/roadmap/tasks/3/edit');
    expect(subtaskValues()).toEqual([
      'Build the tab bar version',
      'Build the side menu version',
      'Test both with five users',
    ]);

    await clickButton('[aria-label="Remove subtask 2"]');
    await clickButton('.form-field .button-secondary'); // + Add New Subtask
    await submit();

    // The new row is empty, so nothing is saved yet.
    expect(query('.inline-error').textContent).toContain("Can't be empty");
    expect(router.url).toBe('/boards/roadmap/tasks/3/edit');

    await setValue('[aria-label="Subtask 3"]', 'Share the results');
    await submit();

    expect(router.url).toBe('/boards/roadmap/tasks/3');
    expect(store.selectSignal(selectTaskById('roadmap', '3'))()?.subtasks).toEqual([
      { title: 'Build the tab bar version', isCompleted: true },
      { title: 'Test both with five users', isCompleted: false },
      { title: 'Share the results', isCompleted: false },
    ]);
  });

  it('"Discard changes" brings back removed subtask rows', async () => {
    await harness.navigateByUrl('/boards/roadmap/tasks/3/edit');

    await clickButton('[aria-label="Remove subtask 1"]');
    button('Discard changes').click();
    await harness.fixture.whenStable();

    expect(subtaskValues().length).toBe(3);
    expect(button('Discard changes').disabled).toBe(true);
  });

  it('"Discard changes" puts back the saved values', async () => {
    await harness.navigateByUrl('/boards/roadmap/tasks/3/edit');
    await setValue('#edit-title', 'Something else');

    button('Discard changes').click();
    await harness.fixture.whenStable();

    expect(query<HTMLInputElement>('#edit-title').value).toBe('Prototype mobile app navigation');
    expect(button('Discard changes').disabled).toBe(true);
  });

  it('asks before leaving with unsaved changes, and leaves when the user confirms (CanDeactivate)', async () => {
    await harness.navigateByUrl('/boards/roadmap/tasks/3/edit');
    await setValue('#edit-title', 'Unsaved title');

    const confirmSpy = vi.spyOn(window, 'confirm').mockReturnValue(false);
    button('Cancel').click();
    await harness.fixture.whenStable();
    expect(router.url).toBe('/boards/roadmap/tasks/3/edit');

    confirmSpy.mockReturnValue(true);
    button('Cancel').click();
    await harness.fixture.whenStable();
    expect(router.url).toBe('/boards/roadmap');
    expect(store.selectSignal(selectTaskById('roadmap', '3'))()?.title).toBe(
      'Prototype mobile app navigation',
    );
  });
});
