import { createReducer, on } from '@ngrx/store';
import {
  addTask,
  addTaskFailure,
  addTaskSuccess,
  createBoard,
  createBoardFailure,
  createBoardSuccess,
  deleteBoard,
  deleteBoardFailure,
  deleteBoardSuccess,
  deleteTask,
  deleteTaskFailure,
  deleteTaskSuccess,
  loadBoards,
  loadBoardsFailure,
  loadBoardsSuccess,
  loadTasks,
  loadTasksFailure,
  loadTasksSuccess,
  selectBoard,
  updateBoard,
  updateBoardFailure,
  updateBoardSuccess,
  updateTask,
  updateTaskFailure,
  updateTaskSuccess,
} from './boards.actions';
import { BoardsState, initialBoardsState } from './boards.state';

function requestStarted(state: BoardsState): BoardsState {
  const pendingRequests = state.pendingRequests + 1;
  return { ...state, pendingRequests, loading: pendingRequests > 0, error: null };
}

function requestFinished(state: BoardsState): Pick<BoardsState, 'pendingRequests' | 'loading'> {
  const pendingRequests = Math.max(0, state.pendingRequests - 1);
  return { pendingRequests, loading: pendingRequests > 0 };
}

export const boardsReducer = createReducer(
  initialBoardsState,
  on(
    loadBoards,
    createBoard,
    updateBoard,
    deleteBoard,
    addTask,
    updateTask,
    deleteTask,
    (state): BoardsState => requestStarted(state),
  ),
  on(loadTasks, (state, { boardId }): BoardsState => ({
    ...requestStarted(state),
    loadingTaskBoardIds: state.loadingTaskBoardIds.includes(boardId)
      ? state.loadingTaskBoardIds
      : [...state.loadingTaskBoardIds, boardId],
  })),
  on(loadBoardsSuccess, (state, { boards }): BoardsState => ({
    ...state,
    boards,
    ...requestFinished(state),
    loaded: true,
    loadedTaskBoardIds: boards.map((board) => board.id),
    loadingTaskBoardIds: [],
    error: null,
  })),
  on(loadBoardsFailure, (state, { error }): BoardsState => ({
    ...state,
    ...requestFinished(state),
    loaded: false,
    error,
  })),
  on(loadTasksSuccess, (state, { boardId, tasks }): BoardsState => ({
    ...state,
    boards: state.boards.map((board) => (board.id === boardId ? { ...board, tasks } : board)),
    ...requestFinished(state),
    loadedTaskBoardIds: state.loadedTaskBoardIds.includes(boardId)
      ? state.loadedTaskBoardIds
      : [...state.loadedTaskBoardIds, boardId],
    loadingTaskBoardIds: state.loadingTaskBoardIds.filter((id) => id !== boardId),
    error: null,
  })),
  on(loadTasksFailure, (state, { boardId, error }): BoardsState => ({
    ...state,
    ...requestFinished(state),
    loadingTaskBoardIds: state.loadingTaskBoardIds.filter((id) => id !== boardId),
    error,
  })),
  on(createBoardSuccess, (state, { board }): BoardsState => ({
    ...state,
    boards: state.boards.some((existing) => existing.id === board.id)
      ? state.boards.map((existing) =>
          existing.id === board.id ? { ...board, tasks: existing.tasks } : existing,
        )
      : [...state.boards, board],
    ...requestFinished(state),
    loadedTaskBoardIds: state.loadedTaskBoardIds.includes(board.id)
      ? state.loadedTaskBoardIds
      : [...state.loadedTaskBoardIds, board.id],
    error: null,
  })),
  on(updateBoardSuccess, (state, { board }): BoardsState => ({
    ...state,
    boards: state.boards.map((existing) =>
      existing.id === board.id ? { ...existing, ...board } : existing,
    ),
    ...requestFinished(state),
    error: null,
  })),
  on(deleteBoardSuccess, (state, { boardId }): BoardsState => ({
    ...state,
    boards: state.boards.filter((board) => board.id !== boardId),
    selectedBoardId: state.selectedBoardId === boardId ? null : state.selectedBoardId,
    loadedTaskBoardIds: state.loadedTaskBoardIds.filter((id) => id !== boardId),
    loadingTaskBoardIds: state.loadingTaskBoardIds.filter((id) => id !== boardId),
    ...requestFinished(state),
    error: null,
  })),
  on(addTaskSuccess, (state, { boardId, task }): BoardsState => ({
    ...state,
    boards: state.boards.map((board) =>
      board.id === boardId ? { ...board, tasks: [...board.tasks, task] } : board,
    ),
    ...requestFinished(state),
    error: null,
  })),
  on(updateTaskSuccess, (state, { boardId, task }): BoardsState => ({
    ...state,
    boards: state.boards.map((board) =>
      board.id === boardId
        ? {
            ...board,
            tasks: board.tasks.map((existing) => (existing.id === task.id ? task : existing)),
          }
        : board,
    ),
    ...requestFinished(state),
    error: null,
  })),
  on(deleteTaskSuccess, (state, { boardId, taskId }): BoardsState => ({
    ...state,
    boards: state.boards.map((board) =>
      board.id === boardId
        ? { ...board, tasks: board.tasks.filter((task) => task.id !== taskId) }
        : board,
    ),
    ...requestFinished(state),
    error: null,
  })),
  on(
    createBoardFailure,
    updateBoardFailure,
    deleteBoardFailure,
    addTaskFailure,
    updateTaskFailure,
    deleteTaskFailure,
    (state, { error }): BoardsState => ({
      ...state,
      ...requestFinished(state),
      error,
    }),
  ),
  on(selectBoard, (state, { boardId }): BoardsState => ({
    ...state,
    selectedBoardId: boardId,
  })),
);
