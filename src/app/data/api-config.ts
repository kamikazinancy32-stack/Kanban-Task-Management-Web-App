import { environment } from '../../environments/environment';

const apiBaseUrl = environment.apiBaseUrl.replace(/\/$/, '');

export const API_ENDPOINTS = {
  boards: `${apiBaseUrl}/boards`,
  board: (boardId: string) => `${apiBaseUrl}/boards/${encodeURIComponent(boardId)}`,
  tasks: `${apiBaseUrl}/tasks`,
  task: (taskId: string) => `${apiBaseUrl}/tasks/${encodeURIComponent(taskId)}`,
};
