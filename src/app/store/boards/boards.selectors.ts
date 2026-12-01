import { createFeatureSelector, createSelector } from '@ngrx/store';
import { Board, getColumnColor } from '../../data/models';
import { BOARDS_FEATURE_KEY, BoardsState } from './boards.state';

export const selectBoardsState = createFeatureSelector<BoardsState>(BOARDS_FEATURE_KEY);

export const selectAllBoards = createSelector(selectBoardsState, (state) => state.boards);
export const selectAllTasks = createSelector(selectAllBoards, (boards) =>
  boards.flatMap((board) => board.tasks),
);
export const selectSelectedBoardId = createSelector(
  selectBoardsState,
  (state) => state.selectedBoardId,
);
export const selectSelectedBoard = createSelector(
  selectAllBoards,
  selectSelectedBoardId,
  (boards, selectedBoardId) => boards.find((board) => board.id === selectedBoardId),
);
export const selectSelectedBoardTasks = createSelector(
  selectSelectedBoard,
  (board) => board?.tasks ?? [],
);
export const selectBoardsLoading = createSelector(selectBoardsState, (state) => state.loading);
export const selectBoardsLoaded = createSelector(selectBoardsState, (state) => state.loaded);
export const selectBoardsError = createSelector(selectBoardsState, (state) => state.error);
export const selectLoadedTaskBoardIds = createSelector(
  selectBoardsState,
  (state) => state.loadedTaskBoardIds,
);
export const selectLoadingTaskBoardIds = createSelector(
  selectBoardsState,
  (state) => state.loadingTaskBoardIds,
);
export const selectTaskCount = createSelector(selectSelectedBoardTasks, (tasks) => tasks.length);
export const selectBoardTaskCount = (boardId: string) =>
  createSelector(selectBoardById(boardId), (board) => board?.tasks.length ?? 0);
export const selectBoardSummaries = createSelector(selectAllBoards, (boards) =>
  boards.map((board) => summarizeBoard(board)),
);

export function selectBoardById(boardId: string) {
  return createSelector(selectAllBoards, (boards) => boards.find((board) => board.id === boardId));
}

export function selectTaskById(boardId: string, taskId: string) {
  return createSelector(selectBoardById(boardId), (board) =>
    board?.tasks.find((task) => task.id === taskId),
  );
}

function summarizeBoard(board: Board) {
  const taskCount = board.tasks.length;
  const lastColumn = board.columns.at(-1);
  const doneCount = board.tasks.filter((task) => task.status === lastColumn?.id).length;

  return {
    id: board.id,
    name: board.name,
    taskCount,
    percentDone: taskCount === 0 ? 0 : Math.round((doneCount / taskCount) * 100),
    columnCounts: board.columns.map((column, index) => ({
      ...column,
      color: getColumnColor(index),
      count: board.tasks.filter((task) => task.status === column.id).length,
    })),
  };
}
