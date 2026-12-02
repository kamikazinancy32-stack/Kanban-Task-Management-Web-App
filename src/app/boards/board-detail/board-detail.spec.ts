import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { Store } from '@ngrx/store';
import { routes } from '../../app.routes';
import { BoardService } from '../../data/board.service';
import { TaskService } from '../../data/task.service';
import { provideKanbanState } from '../../store/boards/boards.providers';
import { selectAllBoards, selectBoardById } from '../../store/boards/boards.selectors';
import { provideMockApi } from '../../../testing/mock-api.providers';

describe('BoardDetail: deleting a board', () => {
  let harness: RouterTestingHarness;
  let router: Router;
  let store: Store;

  beforeEach(async () => {
    vi.spyOn(console, 'log').mockImplementation(() => {});
    TestBed.configureTestingModule({
      providers: [...provideKanbanState(), ...provideMockApi(), provideRouter(routes)],
    });
    harness = await RouterTestingHarness.create();
    router = TestBed.inject(Router);
    store = TestBed.inject(Store);
    await harness.navigateByUrl('/boards/roadmap');
  });

  afterEach(() => vi.restoreAllMocks());

  async function clickDelete(): Promise<void> {
    harness.routeNativeElement
      ?.querySelector<HTMLButtonElement>('.delete-board-button')
      ?.click();
    await harness.fixture.whenStable();
  }

  it('does nothing when the user cancels the confirmation', async () => {
    const confirm = vi.spyOn(window, 'confirm').mockReturnValue(false);
    const deleteBoard = vi.spyOn(TestBed.inject(BoardService), 'deleteBoard');

    await clickDelete();

    expect(confirm).toHaveBeenCalledWith(expect.stringContaining('"Roadmap"'));
    expect(deleteBoard).not.toHaveBeenCalled();
    expect(store.selectSignal(selectBoardById('roadmap'))()).toBeDefined();
    expect(router.url).toBe('/boards/roadmap');
  });

  it('deletes the board and its tasks after confirmation and returns to the board list', async () => {
    vi.spyOn(window, 'confirm').mockReturnValue(true);
    const deleteTasks = vi.spyOn(TestBed.inject(TaskService), 'deleteTasksForBoard');

    await clickDelete();

    expect(deleteTasks).toHaveBeenCalledWith('roadmap');
    expect(store.selectSignal(selectAllBoards)().map((board) => board.id)).not.toContain('roadmap');
    expect(router.url).toBe('/boards');
  });
});
