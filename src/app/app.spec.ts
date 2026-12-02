import { HttpErrorResponse } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { of, Subject } from 'rxjs';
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

/** When the first board load fails, a deep link shows the error instead of "Page not found". */
describe('App when the first board load fails', () => {
  let firstLoad: Subject<BoardRecord[]> | null;

  beforeEach(async () => {
    firstLoad = new Subject<BoardRecord[]>();
    vi.spyOn(console, 'log').mockImplementation(() => {});

    const boards: BoardRecord[] = MOCK_BOARDS.map(({ id, name, columns }) => ({
      id,
      name,
      columns: structuredClone(columns),
    }));

    await TestBed.configureTestingModule({
      imports: [App],
      providers: [
        ...provideKanbanState(),
        ...provideMockApi(),
        {
          provide: BoardService,
          useValue: {
            // The first request stays open until the test fails it; later requests succeed.
            getBoards: () => firstLoad?.asObservable() ?? of(structuredClone(boards)),
          },
        },
        provideRouter(routes),
      ],
    }).compileComponents();
  });

  afterEach(() => vi.restoreAllMocks());

  it('keeps the board URL, shows the error with Retry, and loads the board on Retry', async () => {
    const fixture = TestBed.createComponent(App);
    const router = TestBed.inject(Router);
    const navigation = router.navigateByUrl('/boards/roadmap');
    await new Promise((resolve) => setTimeout(resolve));

    // The API answers the in-flight request with an error, e.g. while it is waking up.
    const pending = firstLoad!;
    firstLoad = null;
    pending.error(new HttpErrorResponse({ status: 503 }));
    await navigation;
    await fixture.whenStable();

    const element = fixture.nativeElement as HTMLElement;
    expect(router.url).toBe('/boards/roadmap');
    expect(element.querySelector('[role="alert"]')?.textContent).toContain(
      'The API encountered a problem.',
    );

    const retry = Array.from(element.querySelectorAll('button')).find(
      (button) => button.textContent?.trim() === 'Retry',
    );
    retry?.click();
    await fixture.whenStable();

    expect(element.querySelector('[role="alert"]')).toBeNull();
    expect(element.querySelector('.board-title')?.textContent).toContain('Roadmap');
  });
});
