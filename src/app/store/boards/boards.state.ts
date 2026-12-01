import { Board } from '../../data/models';

export const BOARDS_FEATURE_KEY = 'boards';

export interface BoardsState {
  boards: Board[];
  selectedBoardId: string | null;
  loading: boolean;
  pendingRequests: number;
  loaded: boolean;
  loadedTaskBoardIds: string[];
  loadingTaskBoardIds: string[];
  error: string | null;
}

export const initialBoardsState: BoardsState = {
  boards: [],
  selectedBoardId: null,
  loading: false,
  pendingRequests: 0,
  loaded: false,
  loadedTaskBoardIds: [],
  loadingTaskBoardIds: [],
  error: null,
};
