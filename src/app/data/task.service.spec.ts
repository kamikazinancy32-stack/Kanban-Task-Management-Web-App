import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { apiMetadataInterceptor } from './api-metadata.interceptor';
import { API_ENDPOINTS } from './api-config';
import { TaskFormValue } from './models';
import { TaskRecord, TaskService } from './task.service';

describe('TaskService HTTP API', () => {
  let service: TaskService;
  let http: HttpTestingController;

  const formValue: TaskFormValue = {
    title: '  Write the API docs  ',
    description: 'Document every endpoint.',
    status: 'doing',
    priority: 'high',
    dueDate: '',
    subtasks: [' List endpoints '],
  };

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptors([apiMetadataInterceptor])),
        provideHttpClientTesting(),
      ],
    });
    service = TestBed.inject(TaskService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('loads tasks for a board and maps API task ids to the existing route ids', () => {
    let response: unknown;
    service.getTasks('roadmap').subscribe((tasks) => (response = tasks));

    const request = http.expectOne(
      (candidate) =>
        candidate.url === API_ENDPOINTS.tasks && candidate.params.get('boardId') === 'roadmap',
    );
    expect(request.request.method).toBe('GET');
    request.flush([record('roadmap', '3', 'Prototype app navigation')]);

    expect(response).toEqual([
      {
        id: '3',
        title: 'Prototype app navigation',
        description: '',
        status: 'doing',
        priority: 'medium',
        subtasks: [],
      },
    ]);
  });

  it('creates a task with the next board-scoped id using GET then POST', () => {
    let response: unknown;
    service.createTask('roadmap', formValue).subscribe((task) => (response = task));

    const lookup = http.expectOne(
      (candidate) =>
        candidate.url === API_ENDPOINTS.tasks && candidate.params.get('boardId') === 'roadmap',
    );
    lookup.flush([record('roadmap', '4', 'Existing task')]);

    const create = http.expectOne(API_ENDPOINTS.tasks);
    expect(create.request.method).toBe('POST');
    expect(create.request.body).toMatchObject({
      id: 'roadmap-5',
      taskId: '5',
      boardId: 'roadmap',
      title: 'Write the API docs',
      description: 'Document every endpoint.',
      dueDate: undefined,
      subtasks: [{ title: 'List endpoints', isCompleted: false }],
    });
    create.flush(create.request.body);

    expect(response).toMatchObject({ id: '5', title: 'Write the API docs' });
  });

  it('updates a task with PUT while preserving completed matching subtasks', () => {
    let response: unknown;
    service.updateTask('roadmap', '3', formValue).subscribe((task) => (response = task));

    const lookup = http.expectOne(
      (candidate) =>
        candidate.url === API_ENDPOINTS.tasks &&
        candidate.params.get('boardId') === 'roadmap' &&
        candidate.params.get('taskId') === '3',
    );
    lookup.flush([
      record('roadmap', '3', 'Old title', [
        { title: 'List endpoints', isCompleted: true },
        { title: 'Old subtask', isCompleted: false },
      ]),
    ]);

    const update = http.expectOne(API_ENDPOINTS.task('roadmap-3'));
    expect(update.request.method).toBe('PUT');
    expect(update.request.body.subtasks).toEqual([{ title: 'List endpoints', isCompleted: true }]);
    update.flush(update.request.body);

    expect(response).toMatchObject({ id: '3', title: 'Write the API docs' });
  });

  it('deletes a task after resolving its API resource id', () => {
    service.deleteTask('roadmap', '3').subscribe();

    const lookup = http.expectOne(
      (candidate) =>
        candidate.url === API_ENDPOINTS.tasks &&
        candidate.params.get('boardId') === 'roadmap' &&
        candidate.params.get('taskId') === '3',
    );
    lookup.flush([record('roadmap', '3', 'Task')]);

    const deletion = http.expectOne(API_ENDPOINTS.task('roadmap-3'));
    expect(deletion.request.method).toBe('DELETE');
    deletion.flush(null);
  });

  it('deletes every task belonging to a board', () => {
    service.deleteTasksForBoard('roadmap').subscribe();
    const lookup = http.expectOne(
      (candidate) =>
        candidate.url === API_ENDPOINTS.tasks && candidate.params.get('boardId') === 'roadmap',
    );
    lookup.flush([record('roadmap', '1', 'Task one'), record('roadmap', '2', 'Task two')]);

    const first = http.expectOne(API_ENDPOINTS.task('roadmap-1'));
    expect(first.request.method).toBe('DELETE');
    first.flush(null);

    const second = http.expectOne(API_ENDPOINTS.task('roadmap-2'));
    expect(second.request.method).toBe('DELETE');
    second.flush(null);
  });
});

function record(
  boardId: string,
  taskId: string,
  title: string,
  subtasks: TaskRecord['subtasks'] = [],
): TaskRecord {
  return {
    id: `${boardId}-${taskId}`,
    taskId,
    boardId,
    title,
    description: '',
    status: 'doing',
    priority: 'medium',
    subtasks,
  };
}
