import { createReducer, on } from '@ngrx/store';
import {
  addTask,
  addTaskFailure,
  addTaskSuccess,
  createBoard,
  createBoardFailure,
  createBoardSuccess,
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
  updateTask,
  updateTaskFailure,
  updateTaskSuccess,
} from './boards.actions';
import { BoardsState, initialBoardsState } from './boards.state';

export const boardsReducer = createReducer(
  initialBoardsState,
  on(loadBoards, (state): BoardsState => ({ ...state, loading: true, error: null })),
  on(loadBoardsSuccess, (state, { boards }): BoardsState => ({
    ...state,
    boards,
    loading: false,
    loaded: true,
    error: null,
  })),
  on(loadBoardsFailure, (state, { error }): BoardsState => ({
    ...state,
    loading: false,
    loaded: true,
    error,
  })),
  on(createBoard, loadTasks, addTask, updateTask, deleteTask, (state): BoardsState => ({
    ...state,
    loading: true,
    error: null,
  })),
  on(loadTasksSuccess, (state, { boardId, tasks }): BoardsState => ({
    ...state,
    boards: state.boards.map((board) => (board.id === boardId ? { ...board, tasks } : board)),
    loading: false,
    error: null,
  })),
  on(createBoardSuccess, (state, { board }): BoardsState => ({
    ...state,
    boards: state.boards.some((existing) => existing.id === board.id)
      ? state.boards.map((existing) => (existing.id === board.id ? board : existing))
      : [...state.boards, board],
    loading: false,
    error: null,
  })),
  on(addTaskSuccess, (state, { boardId, task }): BoardsState => ({
    ...state,
    boards: state.boards.map((board) =>
      board.id === boardId ? { ...board, tasks: [...board.tasks, task] } : board,
    ),
    loading: false,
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
    loading: false,
    error: null,
  })),
  on(deleteTaskSuccess, (state, { boardId, taskId }): BoardsState => ({
    ...state,
    boards: state.boards.map((board) =>
      board.id === boardId
        ? { ...board, tasks: board.tasks.filter((task) => task.id !== taskId) }
        : board,
    ),
    loading: false,
    error: null,
  })),
  on(
    createBoardFailure,
    loadTasksFailure,
    addTaskFailure,
    updateTaskFailure,
    deleteTaskFailure,
    (state, { error }): BoardsState => ({
      ...state,
      loading: false,
      error,
    }),
  ),
  on(selectBoard, (state, { boardId }): BoardsState => ({
    ...state,
    selectedBoardId: boardId,
  })),
);
