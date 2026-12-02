import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { Subject } from 'rxjs';
import { App } from './app';
import { routes } from './app.routes';
import { provideKanbanState } from './store/boards/boards.providers';
import { provideMockApi } from '../testing/mock-api.providers';
import { BoardRecord, BoardService } from './data/board.service';
import { MOCK_BOARDS } from './data/mock-boards';

/** Tests for the app shell: the sidebar navigation and its active links. */
describe('App', () => {
  beforeEach(async () => {
    vi.spyOn(console, 'log').mockImplementation(() => {}); // hide navigation logs in test output

    await TestBed.configureTestingModule({
      imports: [App],
      providers: [...provideKanbanState(), ...provideMockApi(), provideRouter(routes)],
    }).compileComponents();
  });

  afterEach(() => vi.restoreAllMocks());

  async function renderAt(url: string): Promise<HTMLElement> {
    const fixture = TestBed.createComponent(App);
    await TestBed.inject(Router).navigateByUrl(url);
    await fixture.whenStable();
    return fixture.nativeElement as HTMLElement;
  }

  /** Text of the sidebar links that currently have the "active" class. */
  function activeLinks(element: HTMLElement): string[] {
    const links = element.querySelectorAll('.nav-link.active');
    return Array.from(links, (link) => link.textContent?.trim() ?? '');
  }

  it('highlights only the Overview link on /boards', async () => {
    const element = await renderAt('/boards');

    expect(activeLinks(element)).toEqual(['Overview']);
  });

  it('highlights the selected board, including when a task inside it is open', async () => {
    let element = await renderAt('/boards/roadmap');
    expect(activeLinks(element)).toEqual(['Roadmap']);

    element = await renderAt('/boards/roadmap/tasks/1');
    expect(activeLinks(element)).toEqual(['Roadmap']);
  });

  it('highlights the Settings link on /settings', async () => {
    const element = await renderAt('/settings');

    expect(activeLinks(element)).toEqual(['Settings']);
  });

  it('navigates with the router when a sidebar link is clicked', async () => {
    const fixture = TestBed.createComponent(App);
    const router = TestBed.inject(Router);
    await router.navigateByUrl('/boards');
    await fixture.whenStable();

    const links = (fixture.nativeElement as HTMLElement).querySelectorAll<HTMLAnchorElement>(
      '.nav-link',
    );
    const marketingLink = Array.from(links).find((link) =>
      link.textContent?.includes('Marketing Plan'),
    );
    marketingLink?.click();
    await fixture.whenStable();

    expect(router.url).toBe('/boards/marketing-plan');
    expect(activeLinks(fixture.nativeElement)).toEqual(['Marketing Plan']);
  });
});

/** Tests for the shell while the first API request is slow, e.g. a hosted API waking up. */
describe('App while the API is slow to respond', () => {
  let pendingBoards: Subject<BoardRecord[]>;

  beforeEach(async () => {
    pendingBoards = new Subject<BoardRecord[]>();
    vi.spyOn(console, 'log').mockImplementation(() => {});

    await TestBed.configureTestingModule({
      imports: [App],
      providers: [
        ...provideKanbanState(),
        ...provideMockApi(),
        // Holds the board request open until the test emits, like an API that is waking up.
        { provide: BoardService, useValue: { getBoards: () => pendingBoards.asObservable() } },
        provideRouter(routes),
      ],
    }).compileComponents();
  });

  afterEach(() => vi.restoreAllMocks());

  it('shows a loading message on a deep link until the boards arrive', async () => {
    const fixture = TestBed.createComponent(App);
    const router = TestBed.inject(Router);
    const navigation = router.navigateByUrl('/boards/roadmap');
    // whenStable() would wait for the blocked navigation, so let the router start and render.
    await new Promise((resolve) => setTimeout(resolve));
    fixture.detectChanges();

    const element = fixture.nativeElement as HTMLElement;
    expect(element.querySelector('.app-status')?.textContent).toContain('Loading boards...');

    pendingBoards.next(
      MOCK_BOARDS.map(({ id, name, columns }) => ({ id, name, columns: structuredClone(columns) })),
    );
    pendingBoards.complete();
    await navigation;
    await fixture.whenStable();

    expect(router.url).toBe('/boards/roadmap');
    expect(element.querySelector('.app-status')).toBeNull();
  });
});
