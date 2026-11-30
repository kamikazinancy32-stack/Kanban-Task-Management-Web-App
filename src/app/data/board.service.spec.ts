import { TestBed } from '@angular/core/testing';
import { BoardService } from './board.service';
import { MOCK_BOARDS } from './mock-boards';
import { TaskFormValue } from './models';

describe('BoardService', () => {
  let service: BoardService;

  const formValue: TaskFormValue = {
    title: '  Write the API docs  ',
    description: 'Document every endpoint.',
    status: 'doing',
    priority: 'high',
    dueDate: '',
    subtasks: [' List the endpoints ', 'Write examples'],
  };

  beforeEach(() => {
    service = TestBed.inject(BoardService);
  });

  it('adds a task with the next id, trimmed text and unchecked subtasks', () => {
    const task = service.addTask('roadmap', formValue);

    expect(task).toEqual({
      id: '5',
      title: 'Write the API docs',
      description: 'Document every endpoint.',
      status: 'doing',
      priority: 'high',
      dueDate: undefined,
      subtasks: [
        { title: 'List the endpoints', isCompleted: false },
        { title: 'Write examples', isCompleted: false },
      ],
    });
    expect(service.getBoard('roadmap')?.tasks.length).toBe(5);
  });

  it('updates only the edited task, keeping its id', () => {
    const before = service.getTask('roadmap', '3');

    service.updateTask('roadmap', '3', {
      ...formValue,
      dueDate: '2030-05-01',
      subtasks: before!.subtasks.map((subtask) => subtask.title),
    });

    const after = service.getTask('roadmap', '3');
    expect(after?.title).toBe('Write the API docs');
    expect(after?.dueDate).toBe('2030-05-01');
    expect(after?.subtasks).toEqual(before?.subtasks);
    expect(service.getBoard('roadmap')?.tasks.length).toBe(4);
    expect(service.getTask('roadmap', '1')?.title).toBe('Collect feature requests from support');
  });

  it('keeps the checked state of unchanged subtasks and adds new ones unchecked', () => {
    // Task 3 starts with "Build the tab bar version" checked and two unchecked subtasks.
    service.updateTask('roadmap', '3', {
      ...formValue,
      subtasks: ['Build the tab bar version', 'Write a test plan'],
    });

    expect(service.getTask('roadmap', '3')?.subtasks).toEqual([
      { title: 'Build the tab bar version', isCompleted: true },
      { title: 'Write a test plan', isCompleted: false },
    ]);
  });

  it('adds a board with URL-friendly ids that never clash', () => {
    const board = service.addBoard({
      name: ' Roadmap ',
      columns: ['Next Up', 'Next up!', ' Later '],
    });

    // "roadmap" is already used by an existing board.
    expect(board.id).toBe('roadmap-2');
    expect(board.name).toBe('Roadmap');
    expect(board.columns).toEqual([
      { id: 'next-up', name: 'Next Up' },
      { id: 'next-up-2', name: 'Next up!' },
      { id: 'later', name: 'Later' },
    ]);
    expect(board.tasks).toEqual([]);
    expect(service.getBoards().at(-1)).toBe(board);
  });

  it('returns undefined for an unknown board or task', () => {
    expect(service.addTask('unknown-board', formValue)).toBeUndefined();
    expect(service.updateTask('roadmap', '999', formValue)).toBeUndefined();
  });

  it('deletes only the requested task', () => {
    expect(service.deleteTask('roadmap', '3')).toBe(true);
    expect(service.getTask('roadmap', '3')).toBeUndefined();
    expect(service.getBoard('roadmap')?.tasks.length).toBe(3);
    expect(service.deleteTask('roadmap', '3')).toBe(false);
  });

  it('checks for duplicate titles on one board, optionally excluding a task', () => {
    expect(service.isTitleTaken('roadmap', ' publish THE public roadmap page ')).toBe(true);
    expect(service.isTitleTaken('roadmap', 'Publish the public roadmap page', '4')).toBe(false);
    expect(service.isTitleTaken('marketing-plan', 'Publish the public roadmap page')).toBe(false);
  });

  it('never changes the original mock data', () => {
    service.addTask('roadmap', formValue);

    expect(MOCK_BOARDS.find((board) => board.id === 'roadmap')?.tasks.length).toBe(4);
  });
});
