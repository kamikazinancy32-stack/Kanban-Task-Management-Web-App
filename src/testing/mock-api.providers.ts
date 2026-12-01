import { Provider } from '@angular/core';
import { Observable, of, throwError } from 'rxjs';
import { BoardService, BoardRecord } from '../app/data/board.service';
import { MOCK_BOARDS } from '../app/data/mock-boards';
import { Board, BoardFormValue, Task, TaskFormValue, toSlug } from '../app/data/models';
import { BoardTask, TaskRecord, TaskService } from '../app/data/task.service';

export function provideMockApi(): Provider[] {
  return [
    { provide: BoardService, useClass: MockBoardService },
    { provide: TaskService, useClass: MockTaskService },
  ];
}

class MockBoardService {
  private boards: BoardRecord[] = MOCK_BOARDS.map(({ id, name, columns }) => ({
    id,
    name,
    columns: structuredClone(columns),
  }));

  getBoards(): Observable<BoardRecord[]> {
    return of(structuredClone(this.boards));
  }

  createBoard(value: BoardFormValue): Observable<BoardRecord> {
    const name = value.name.trim();
    const board: BoardRecord = {
      id: uniqueId(
        name,
        this.boards.map(({ id }) => id),
      ),
      name,
      columns: value.columns.map((columnName, index) => ({
        id: uniqueId(columnName, value.columns.slice(0, index).map(toSlug)),
        name: columnName.trim(),
      })),
    };
    this.boards = [...this.boards, board];
    return of(structuredClone(board));
  }

  updateBoard(board: BoardRecord): Observable<BoardRecord> {
    this.boards = this.boards.map((current) => (current.id === board.id ? board : current));
    return of(structuredClone(board));
  }

  deleteBoard(boardId: string): Observable<void> {
    this.boards = this.boards.filter((board) => board.id !== boardId);
    return of(undefined);
  }
}

class MockTaskService {
  private records: TaskRecord[] = MOCK_BOARDS.flatMap((board) =>
    board.tasks.map((task) => ({
      ...structuredClone(task),
      id: `${board.id}-${task.id}`,
      taskId: task.id,
      boardId: board.id,
    })),
  );

  getTasks(boardId: string): Observable<Task[]> {
    return of(
      structuredClone(this.records.filter((record) => record.boardId === boardId).map(toTask)),
    );
  }

  getAllTasks(): Observable<BoardTask[]> {
    return of(
      this.records.map((record) => ({
        boardId: record.boardId,
        task: structuredClone(toTask(record)),
      })),
    );
  }

  createTask(boardId: string, value: TaskFormValue): Observable<Task> {
    const boardTasks = this.records.filter((record) => record.boardId === boardId);
    const taskId = String(Math.max(0, ...boardTasks.map((task) => Number(task.taskId))) + 1);
    const task: Task = {
      id: taskId,
      title: value.title.trim(),
      description: value.description.trim(),
      status: value.status,
      priority: value.priority,
      dueDate: value.dueDate || undefined,
      subtasks: value.subtasks.map((title) => ({ title: title.trim(), isCompleted: false })),
    };
    this.records = [...this.records, toRecord(boardId, task)];
    return of(structuredClone(task));
  }

  updateTask(boardId: string, taskId: string, value: TaskFormValue): Observable<Task> {
    const existing = this.records.find(
      (record) => record.boardId === boardId && record.taskId === taskId,
    );
    if (!existing) {
      return throwError(() => new Error('Task not found'));
    }

    const previousTask = toTask(existing);
    const task: Task = {
      ...previousTask,
      title: value.title.trim(),
      description: value.description.trim(),
      status: value.status,
      priority: value.priority,
      dueDate: value.dueDate || undefined,
      subtasks: value.subtasks.map((title) => {
        const normalizedTitle = title.trim();
        return {
          title: normalizedTitle,
          isCompleted:
            previousTask.subtasks.find((subtask) => subtask.title === normalizedTitle)
              ?.isCompleted ?? false,
        };
      }),
    };
    this.records = this.records.map((record) =>
      record === existing ? toRecord(boardId, task) : record,
    );
    return of(structuredClone(task));
  }

  deleteTask(boardId: string, taskId: string): Observable<void> {
    this.records = this.records.filter(
      (record) => record.boardId !== boardId || record.taskId !== taskId,
    );
    return of(undefined);
  }

  deleteTasksForBoard(boardId: string): Observable<void> {
    this.records = this.records.filter((record) => record.boardId !== boardId);
    return of(undefined);
  }
}

function toTask(record: TaskRecord): Task {
  const { taskId, boardId: _boardId, ...task } = record;
  return { ...task, id: taskId };
}

function toRecord(boardId: string, task: Task): TaskRecord {
  return {
    ...task,
    id: `${boardId}-${task.id}`,
    taskId: task.id,
    boardId,
  };
}

function uniqueId(name: string, taken: string[]): string {
  const baseId = toSlug(name) || 'untitled';
  let id = baseId;
  let suffix = 2;
  while (taken.includes(id)) {
    id = `${baseId}-${suffix++}`;
  }
  return id;
}
