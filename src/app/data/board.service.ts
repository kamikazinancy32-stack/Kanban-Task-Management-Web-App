import { Injectable, signal } from '@angular/core';
import { MOCK_BOARDS } from './mock-boards';
import { Board, BoardFormValue, Column, Task, TaskFormValue, toSlug } from './models';

/**
 * In-memory data adapter called by NgRx effects. It starts from local mock data
 * because this project has no backend; component rendering is driven by Store selectors.
 */
@Injectable({ providedIn: 'root' })
export class BoardService {
  private readonly boards = signal<Board[]>(MOCK_BOARDS);

  getBoards(): Board[] {
    return this.boards();
  }

  getBoard(boardId: string): Board | undefined {
    return this.boards().find((board) => board.id === boardId);
  }

  getTasks(boardId: string): Task[] | undefined {
    return this.getBoard(boardId)?.tasks;
  }

  getTask(boardId: string, taskId: string): Task | undefined {
    return this.getBoard(boardId)?.tasks.find((task) => task.id === taskId);
  }

  /** True if another task on the board already uses this title (ignoring case and spaces). */
  isTitleTaken(boardId: string, title: string, excludeTaskId?: string): boolean {
    const normalizedTitle = title.trim().toLowerCase();
    return (this.getBoard(boardId)?.tasks ?? []).some(
      (task) => task.id !== excludeTaskId && task.title.trim().toLowerCase() === normalizedTitle,
    );
  }

  /** Adds a new, empty board with the given columns. Returns the created board. */
  addBoard(value: BoardFormValue): Board {
    const name = value.name.trim();
    const existingBoardIds = this.boards().map((board) => board.id);

    const columns: Column[] = [];
    for (const columnName of value.columns) {
      const takenColumnIds = columns.map((column) => column.id);
      columns.push({ id: this.uniqueId(columnName, takenColumnIds), name: columnName.trim() });
    }

    const newBoard: Board = {
      id: this.uniqueId(name, existingBoardIds),
      name,
      columns,
      tasks: [],
    };

    this.boards.update((boards) => [...boards, newBoard]);
    return newBoard;
  }

  /** Adds a new task to a board. Returns the created task, or undefined if the board doesn't exist. */
  addTask(boardId: string, value: TaskFormValue): Task | undefined {
    const board = this.getBoard(boardId);
    if (!board) {
      return undefined;
    }

    const newTask: Task = {
      id: this.nextTaskId(board),
      ...this.toTaskFields(value),
      subtasks: value.subtasks.map((title) => ({ title: title.trim(), isCompleted: false })),
    };

    this.boards.update((boards) =>
      boards.map((b) => (b.id === boardId ? { ...b, tasks: [...b.tasks, newTask] } : b)),
    );
    return newTask;
  }

  /** Replaces the editable fields of one task. Returns the updated task, or undefined if it doesn't exist. */
  updateTask(boardId: string, taskId: string, value: TaskFormValue): Task | undefined {
    const existingTask = this.getTask(boardId, taskId);
    if (!existingTask) {
      return undefined;
    }

    // Keep the id; replace the fields that come from the form.
    const updatedTask: Task = {
      ...existingTask,
      ...this.toTaskFields(value),
      // A subtask whose title didn't change keeps its checked/unchecked state.
      // New or renamed subtasks start unchecked.
      subtasks: value.subtasks.map((subtaskTitle) => {
        const title = subtaskTitle.trim();
        const previous = existingTask.subtasks.find((subtask) => subtask.title === title);
        return { title, isCompleted: previous?.isCompleted ?? false };
      }),
    };

    this.boards.update((boards) =>
      boards.map((b) =>
        b.id === boardId
          ? { ...b, tasks: b.tasks.map((task) => (task.id === taskId ? updatedTask : task)) }
          : b,
      ),
    );
    return updatedTask;
  }

  /** Deletes a task from its board. Returns false if the board or task doesn't exist. */
  deleteTask(boardId: string, taskId: string): boolean {
    const board = this.getBoard(boardId);
    if (!board?.tasks.some((task) => task.id === taskId)) {
      return false;
    }

    this.boards.update((boards) =>
      boards.map((item) =>
        item.id === boardId
          ? { ...item, tasks: item.tasks.filter((task) => task.id !== taskId) }
          : item,
      ),
    );
    return true;
  }

  private toTaskFields(value: TaskFormValue) {
    return {
      title: value.title.trim(),
      description: value.description.trim(),
      status: value.status,
      priority: value.priority,
      dueDate: value.dueDate || undefined,
    };
  }

  /**
   * Makes a URL-friendly id from a name that isn't in `takenIds` yet,
   * for example "Roadmap" -> "roadmap", or "roadmap-2" if "roadmap" is taken.
   */
  private uniqueId(name: string, takenIds: string[]): string {
    const baseId = toSlug(name) || 'untitled'; // a name like "!!!" has no letters to use
    let id = baseId;
    let counter = 2;
    while (takenIds.includes(id)) {
      id = `${baseId}-${counter}`;
      counter++;
    }
    return id;
  }

  /** Task ids are numbers stored as strings, unique within a board. */
  private nextTaskId(board: Board): string {
    const highestId = Math.max(0, ...board.tasks.map((task) => Number(task.id)));
    return String(highestId + 1);
  }
}
