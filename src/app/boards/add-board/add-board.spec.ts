import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { App } from '../../app';
import { routes } from '../../app.routes';
import { provideKanbanState } from '../../store/boards/boards.providers';
import { selectAllBoards, selectBoardById } from '../../store/boards/boards.selectors';
import { provideMockApi } from '../../../testing/mock-api.providers';
import { Store } from '@ngrx/store';

/**
 * The Add Board modal lives in the app shell's named "modal" outlet,
 * so these tests render the whole App (sidebar + both outlets).
 */
describe('AddBoard (named outlet modal)', () => {
  let fixture: ComponentFixture<App>;
  let router: Router;
  let store: Store;

  beforeEach(async () => {
    vi.spyOn(console, 'log').mockImplementation(() => {}); // hide navigation logs in test output

    await TestBed.configureTestingModule({
      imports: [App],
      providers: [...provideKanbanState(), ...provideMockApi(), provideRouter(routes)],
    }).compileComponents();

    fixture = TestBed.createComponent(App);
    router = TestBed.inject(Router);
    store = TestBed.inject(Store);

    await router.navigateByUrl('/boards/roadmap');
    await fixture.whenStable();
  });

  afterEach(() => vi.restoreAllMocks());

  function element(): HTMLElement {
    return fixture.nativeElement as HTMLElement;
  }

  function query<T extends Element>(selector: string): T {
    return element().querySelector(selector) as T;
  }

  async function click(selector: string): Promise<void> {
    query<HTMLElement>(selector).click();
    await fixture.whenStable();
  }

  async function setValue(selector: string, value: string): Promise<void> {
    const input = query<HTMLInputElement>(selector);
    input.value = value;
    input.dispatchEvent(new Event('input'));
    input.dispatchEvent(new Event('blur'));
    await fixture.whenStable();
  }

  async function openModal(): Promise<void> {
    await click('.nav-link-create');
  }

  async function submit(): Promise<void> {
    query<HTMLFormElement>('[aria-labelledby="add-board-heading"] form').dispatchEvent(
      new Event('submit'),
    );
    await fixture.whenStable();
  }

  it('opens from the sidebar in the "modal" outlet, keeping the board behind it', async () => {
    await openModal();

    expect(router.url).toBe('/boards/roadmap(modal:new-board)');
    expect(query('#add-board-heading').textContent).toContain('Add New Board');
    expect(query('.board-title').textContent).toContain('Roadmap');
    // A new board starts with two suggested columns.
    const columns = element().querySelectorAll<HTMLInputElement>('input[aria-label^="Column"]');
    expect(Array.from(columns, (input) => input.value)).toEqual(['Todo', 'Doing']);
  });

  it('shows "Can\'t be empty" and creates nothing when the name or a column is empty', async () => {
    await openModal();
    await click('[aria-label="Remove column 2"]');
    await setValue('[aria-label="Column 1"]', '   ');
    await submit();

    const errors = element().querySelectorAll('.inline-error');
    expect(Array.from(errors, (error) => error.textContent?.trim())).toEqual([
      "Can't be empty",
      "Can't be empty",
    ]);
    expect(store.selectSignal(selectAllBoards)().length).toBe(3);
    expect(router.url).toBe('/boards/roadmap(modal:new-board)');
  });

  it('creates the board, closes the modal and opens the new board', async () => {
    const confirmSpy = vi.spyOn(window, 'confirm');
    await openModal();

    await setValue('#board-name', '  Web Design ');
    await click('.form-field .button-secondary'); // + Add New Column
    await setValue('[aria-label="Column 3"]', 'Done');
    await submit();

    expect(confirmSpy).not.toHaveBeenCalled();
    expect(router.url).toBe('/boards/web-design');
    expect(query('[role="dialog"]')).toBeNull();
    expect(store.selectSignal(selectBoardById('web-design'))()).toEqual({
      id: 'web-design',
      name: 'Web Design',
      columns: [
        { id: 'todo', name: 'Todo' },
        { id: 'doing', name: 'Doing' },
        { id: 'done', name: 'Done' },
      ],
      tasks: [],
    });

    // The sidebar updates right away and highlights the new board.
    expect(query('.section-title').textContent).toContain('All boards (4)');
    expect(query('.nav-link.active').textContent).toContain('Web Design');
    expect(element().querySelectorAll('.column').length).toBe(3);
  });

  it('closes with the close button and returns to the same board', async () => {
    await openModal();

    await click('.modal-close');

    expect(router.url).toBe('/boards/roadmap');
    expect(query('[role="dialog"]')).toBeNull();
  });

  it('asks before closing when the form has unsaved changes', async () => {
    await openModal();
    await setValue('#board-name', 'Half-typed board');
    const confirmSpy = vi.spyOn(window, 'confirm').mockReturnValue(false);

    await click('.modal-close');

    expect(confirmSpy).toHaveBeenCalled();
    expect(router.url).toBe('/boards/roadmap(modal:new-board)');
  });
});
