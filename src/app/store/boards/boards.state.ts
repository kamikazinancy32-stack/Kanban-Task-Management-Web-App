import { Board } from '../../data/models';

export const BOARDS_FEATURE_KEY = 'boards';

export interface BoardsState {
  boards: Board[];
  selectedBoardId: string | null;
  loading: boolean;
  loaded: boolean;
  error: string | null;
}

export const initialBoardsState: BoardsState = {
  boards: [],
  selectedBoardId: null,
  loading: false,
  loaded: false,
  error: null,
};
