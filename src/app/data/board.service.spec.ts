import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { apiMetadataInterceptor } from './api-metadata.interceptor';
import { API_ENDPOINTS } from './api-config';
import { BoardService, BoardRecord } from './board.service';

describe('BoardService HTTP API', () => {
  let service: BoardService;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptors([apiMetadataInterceptor])),
        provideHttpClientTesting(),
      ],
    });
    service = TestBed.inject(BoardService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('loads typed board records and sends the metadata header', () => {
    let response: BoardRecord[] | undefined;
    service.getBoards().subscribe((boards) => (response = boards));

    const request = http.expectOne(API_ENDPOINTS.boards);
    expect(request.request.method).toBe('GET');
    expect(request.request.headers.get('X-Client-Application')).toBe('kanban-task-management');
    request.flush([{ id: 'roadmap', name: 'Roadmap', columns: [] }]);

    expect(response).toEqual([{ id: 'roadmap', name: 'Roadmap', columns: [] }]);
  });

  it('creates a normalized board after checking for a unique board id', () => {
    let response: BoardRecord | undefined;
    service
      .createBoard({ name: ' Roadmap ', columns: ['Next Up', 'Next up!'] })
      .subscribe((board) => (response = board));

    http.expectOne(API_ENDPOINTS.boards).flush([
      { id: 'roadmap', name: 'Roadmap', columns: [] },
    ]);

    const request = http.expectOne(API_ENDPOINTS.boards);
    expect(request.request.method).toBe('POST');
    expect(request.request.body).toEqual({
      id: 'roadmap-2',
      name: 'Roadmap',
      columns: [
        { id: 'next-up', name: 'Next Up' },
        { id: 'next-up-2', name: 'Next up!' },
      ],
    });
    request.flush(request.request.body);

    expect(response?.id).toBe('roadmap-2');
  });

  it('updates and deletes a board using its resource URL', () => {
    const board: BoardRecord = {
      id: 'roadmap',
      name: 'Product Roadmap',
      columns: [{ id: 'todo', name: 'Todo' }],
    };
    service.updateBoard(board).subscribe();

    const update = http.expectOne(API_ENDPOINTS.board('roadmap'));
    expect(update.request.method).toBe('PUT');
    update.flush(board);

    service.deleteBoard('roadmap').subscribe();
    const deletion = http.expectOne(API_ENDPOINTS.board('roadmap'));
    expect(deletion.request.method).toBe('DELETE');
    deletion.flush(null);
  });
});
