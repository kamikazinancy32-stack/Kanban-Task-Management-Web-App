import { Board } from '../../data/models';
import {
  addTaskSuccess,
  loadBoardsFailure,
  loadBoardsSuccess,
  selectBoard,
  updateTaskSuccess,
} from './boards.actions';
import { boardsReducer } from './boards.reducer';
import { initialBoardsState } from './boards.state';
import { selectSelectedBoard, selectSelectedBoardTasks, selectTaskCount } from './boards.selectors';

describe('boardsReducer', () => {
  const board: Board = {
    id: 'board-1',
    name: 'Board',
    columns: [{ id: 'todo', name: 'Todo' }],
    tasks: [],
  };
  const task = {
    id: 'task-1',
    title: 'Task',
    description: '',
    status: 'todo',
    priority: 'medium' as const,
    subtasks: [],
  };

  it('adds and updates tasks without mutating the previous state', () => {
    const loaded = boardsReducer(initialBoardsState, loadBoardsSuccess({ boards: [board] }));
    const added = boardsReducer(loaded, addTaskSuccess({ boardId: board.id, task }));
    const updatedTask = { ...task, title: 'Updated task' };
    const updated = boardsReducer(
      added,
      updateTaskSuccess({ boardId: board.id, task: updatedTask }),
    );

    expect(loaded.boards[0].tasks).toEqual([]);
    expect(added.boards[0].tasks[0]).toEqual(task);
    expect(updated.boards[0].tasks[0]).toEqual(updatedTask);
    expect(updated).not.toBe(added);
    expect(updated.boards[0]).not.toBe(added.boards[0]);
  });

  it('derives the active board and task count through selectors', () => {
    const state = boardsReducer(
      initialBoardsState,
      loadBoardsSuccess({ boards: [{ ...board, tasks: [task] }] }),
    );
    const selected = boardsReducer(state, selectBoard({ boardId: board.id }));
    const root = { boards: selected };

    expect(selectSelectedBoard(root)?.id).toBe(board.id);
    expect(selectSelectedBoardTasks(root)).toEqual([task]);
    expect(selectTaskCount(root)).toBe(1);
  });

  it('clears loading and records the error after a failed load', () => {
    const loading = boardsReducer(initialBoardsState, {
      type: '[Boards] Load Boards',
    });
    const failed = boardsReducer(loading, loadBoardsFailure({ error: 'Offline' }));

    expect(loading.loading).toBe(true);
    expect(failed.loading).toBe(false);
    expect(failed.loaded).toBe(false);
    expect(failed.error).toBe('Offline');
  });
});
